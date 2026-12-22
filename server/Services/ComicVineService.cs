using Librestack.Models;
using Librestack.Database;
using Librestack.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using System.Globalization;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;


namespace Librestack.Services;

public class ComicVineService(
    LibrestackDbContext db,
    IHttpClientFactory httpClientFactory,
    ISeriesService seriesService,
    IConfiguration configuration,
    UserManager<ApplicationUserModel> userManager,
    ILogger<ComicVineService> logger) : IComicVineService
{
    private readonly LibrestackDbContext _db = db;
    private readonly IHttpClientFactory _httpClientFactory = httpClientFactory;
    private readonly ISeriesService _seriesService = seriesService;
    private readonly ILogger<ComicVineService> _logger = logger;
    private readonly IConfiguration configuration = configuration;
    private readonly UserManager<ApplicationUserModel> _userManager = userManager;
    private static readonly SemaphoreSlim _rateLimiter = new(1, 1);

    private const int MaxRequestsPerHour = 200;
    private static readonly Dictionary<string, Queue<DateTime>> _hourlyRequests = new();

    private static async Task<bool> RateLimit(string endpoint)
    {
        await _rateLimiter.WaitAsync();
        try
        {
            var now = DateTime.UtcNow;

            if (!_hourlyRequests.TryGetValue(endpoint, out var window))
            {
                window = new Queue<DateTime>();
                _hourlyRequests[endpoint] = window;
            }

            // Drop requests that have aged out of the rolling hour
            while (window.Count > 0 && now - window.Peek() >= TimeSpan.FromHours(1))
                window.Dequeue();

            if (window.Count >= MaxRequestsPerHour) return false;

            window.Enqueue(now);
            await Task.Delay(350);
            return true;
        }
        finally
        {
            _rateLimiter.Release();
        }
    }

    private async Task<HttpClient> CreateClient()
    {
        var adminUser = await _userManager.GetUsersInRoleAsync("Admin");
        var adminEmail = adminUser.FirstOrDefault()?.Email ?? "librestack";
        var client = _httpClientFactory.CreateClient();
        client.DefaultRequestHeaders.UserAgent.ParseAdd($"Librestack ({adminEmail})");
        return client;
    }

    // ! Searching automatically has unreliable results from Comic Vine and should not be used
    public async Task<Result> QueryComicVine(string userId, int bookId, string? query)
    {
        var comicvineApiKey = configuration["COMIC_VINE_KEY"];
        if (string.IsNullOrEmpty(comicvineApiKey)) return Result.Failure("Comic Vine Api Key not configured", ErrorType.BadRequest);

        var existing = await _db.Books.FirstOrDefaultAsync(b => b.Id == bookId && b.UserId == userId);
        if (existing is null) return Result.Failure("Book Not Found", ErrorType.NotFound);

        if (string.IsNullOrEmpty(query))
        {
            query = existing.Title.Trim();
        }

        var client = await CreateClient();
        JsonNode? response;

        var url = $"https://comicvine.gamespot.com/api/search?api_key={comicvineApiKey}&query={Uri.EscapeDataString(query)}&format=json&limit=1&resource_type=issue";


        if (!await RateLimit("search")) return Result.Failure("Comic Vine Hourly Rate Limit Reached", ErrorType.BadRequest);

        try
        {
            response = await client.GetFromJsonAsync<JsonNode>(url);
        }
        catch (HttpRequestException error)
        {
            return Result.Failure($"Comic Vine Request Failed {error.StatusCode} - {error.Message}", ErrorType.BadRequest);
        }

        var results = response?["results"]?[0];
        if (results is null) return Result.Failure("No Results Found", ErrorType.NotFound);
        var title = results?["name"]?.GetValue<string>();
        var description = results?["description"]?.GetValue<string>();
        if (!string.IsNullOrEmpty(description))
        {
            description = Regex.Replace(description, "<.*?>", string.Empty);
            description = System.Net.WebUtility.HtmlDecode(description);
            description = Regex.Replace(description, @"\s+", " ").Trim();
        }

        var comicVineId = results?["id"]?.GetValue<int>();
        var apiDetailUrl = results?["api_detail_url"]?.GetValue<string>();
        var siteDetailUrl = results?["site_detail_url"]?.GetValue<string>();
        var coverDate = results?["cover_date"]?.GetValue<string>();
        var resourceType = results?["resource_type"]?.GetValue<string>();
        var lastUpdated = results?["date_last_updated"]?.GetValue<string>();
        var volume = results?["volume"];
        var seriesName = volume?["name"]?.GetValue<string>();
        var issueNumberString = results?["issue_number"]?.GetValue<string>();
        var volumeApiUrl = volume?["api_detail_url"]?.GetValue<string>();
        var coverImageUrl = results?["image"]?["original_url"]?.GetValue<string>();
        var volumeSiteUrl = volume?["site_detail_url"]?.GetValue<string>();
        var volumeId = volume?["id"]?.GetValue<int>();


        if (!string.IsNullOrEmpty(lastUpdated))
        {
            string format = "yyyy-MM-dd HH:mm:ss";
            if (DateTime.TryParseExact(lastUpdated, format, CultureInfo.InvariantCulture, DateTimeStyles.None, out DateTime parsedDate))
            {
                existing.ComicVineResourceLastUpdated = DateTime.SpecifyKind(parsedDate, DateTimeKind.Utc);
            }
        }

        if (seriesName != null)
        {
            double issueNumber = !string.IsNullOrEmpty(issueNumberString) && double.TryParse(issueNumberString, out var parsedValue) ? parsedValue : 0;
            var seriesObject = await _seriesService.ResolveOrCreateSeriesAsync(seriesName, userId);
            existing.Series = seriesObject;
            existing.SeriesOrder = issueNumber;
        }


        if (!string.IsNullOrEmpty(volumeApiUrl) && await RateLimit("volume"))
        {
            JsonNode? volumeResponse;
            try
            {
                var volumeUrl = $"{volumeApiUrl}?api_key={comicvineApiKey}&format=json";

                volumeResponse = await client.GetFromJsonAsync<JsonNode>(volumeUrl);
                var volumeData = volumeResponse?["results"];
                var publisher = volumeData?["publisher"]?["name"]?.GetValue<string>();
                var totalIssues = volumeData?["count_of_issues"]?.GetValue<int>();

                existing.Publisher = publisher ?? existing.Publisher;
                existing?.Series?.SeriesTotal = totalIssues ?? 0;
            }
            catch (HttpRequestException error)
            {
                _logger.LogInformation($"Comic Vine Detail Request Failed {error.StatusCode} - {error.Message}");
            }
            ;
        }
        _logger.LogInformation($"Updating {existing?.Title} from Comic Vine Id {comicVineId}");

        existing?.Title = title ?? existing.Title;
        existing?.Description = description ?? existing.Description;
        existing?.PublishDate = coverDate ?? existing.PublishDate;
        existing?.ComicVineLastUpdated = DateTime.UtcNow;
        existing?.ComicVineId = comicVineId ?? existing.ComicVineId;
        existing?.ComicVineVolumeId = volumeId ?? existing.ComicVineVolumeId;
        existing?.ComicVineSiteDetailUrl = siteDetailUrl ?? existing.ComicVineSiteDetailUrl;
        existing?.ComicVineApiDetailUrl = apiDetailUrl ?? existing.ComicVineApiDetailUrl;
        existing?.ComicVineSiteVolumeUrl = volumeSiteUrl ?? existing.ComicVineSiteVolumeUrl;
        existing?.ComicVineApiVolumeUrl = volumeApiUrl ?? existing.ComicVineApiVolumeUrl;
        existing?.ComicVineResourceType = resourceType ?? existing.ComicVineResourceType;
        existing?.ComicVineCoverUrl = coverImageUrl ?? existing.ComicVineCoverUrl;

        await _db.SaveChangesAsync();
        return Result.Success();

    }


    public Task<Result> FetchCover(string userId, int bookId)
    {
        throw new NotImplementedException();
    }

    public async Task<Result> GetIssueData(string userId, int bookId)
    {
        var comicvineApiKey = configuration["COMIC_VINE_KEY"];
        if (string.IsNullOrEmpty(comicvineApiKey)) return Result.Failure("Comic Vine Api Key not configured", ErrorType.BadRequest);

        var existing = await _db.Books.FirstOrDefaultAsync(b => b.Id == bookId && b.UserId == userId);
        if (existing is null) return Result.Failure("Book Not Found", ErrorType.NotFound);

        var issueUrl = $"{existing.ComicVineApiDetailUrl}?api_key={comicvineApiKey}";

        throw new NotImplementedException();
    }

    public async Task<Result<List<ComicVineSearchModel>>> SearchComicVine(string userId, int bookId, string? queryString)
    {
        var comicvineApiKey = configuration["COMIC_VINE_KEY"];
        if (string.IsNullOrEmpty(comicvineApiKey)) return Result<List<ComicVineSearchModel>>.Failure("Comic Vine Api Key not configured", ErrorType.BadRequest);

        var existing = await _db.Books.FirstOrDefaultAsync(b => b.Id == bookId && b.UserId == userId);
        if (existing is null) return Result<List<ComicVineSearchModel>>.Failure("Book Not Found", ErrorType.NotFound);

        if (string.IsNullOrEmpty(queryString))
        {
            queryString = existing.Title.Trim();
        }

        var client = await CreateClient();
        JsonNode? response;

        var url = $"https://comicvine.gamespot.com/api/search?api_key={comicvineApiKey}&query={Uri.EscapeDataString(queryString)}&format=json&limit=10";

        if (!await RateLimit("search")) return Result<List<ComicVineSearchModel>>.Failure("Comic Vine Hourly Rate Limit Reached", ErrorType.BadRequest);

        try
        {
            response = await client.GetFromJsonAsync<JsonNode>(url);
        }
        catch (HttpRequestException error)
        {
            return Result<List<ComicVineSearchModel>>.Failure($"Comic Vine Request Failed {error.StatusCode} - {error.Message}", ErrorType.BadRequest);
        }

        var results = response?["results"];
        var list = new List<ComicVineSearchModel>();
        foreach (var line in results?.AsArray() ?? [])
        {
            var title = line?["name"]?.GetValue<string>();
            var description = line?["description"]?.GetValue<string>();
            if (!string.IsNullOrEmpty(description))
            {
                description = Regex.Replace(description, "<.*?>", string.Empty);
                description = System.Net.WebUtility.HtmlDecode(description);
                description = Regex.Replace(description, @"\s+", " ").Trim();
            }

            var comicVineId = line?["id"]?.GetValue<int>();
            var apiDetailUrl = line?["api_detail_url"]?.GetValue<string>();
            var siteDetailUrl = line?["site_detail_url"]?.GetValue<string>();
            var coverDate = line?["cover_date"]?.GetValue<string>();
            var lastUpdated = line?["date_last_updated"]?.GetValue<string>();
            var volume = line?["volume"];
            var seriesName = volume?["name"]?.GetValue<string>();
            var issueNumberString = line?["issue_number"]?.GetValue<string>();
            var volumeApiUrl = volume?["api_detail_url"]?.GetValue<string>();
            var volumeSiteUrl = volume?["site_detail_url"]?.GetValue<string>();
            var volumeId = volume?["id"]?.GetValue<int>();
            var images = line?["image"];
            var coverImageUrl = images?["small_url"]?.GetValue<string>();
            byte[]? coverImage = null;

            if (coverImageUrl is not null)
            {
                await RateLimit("coverImage");
                var coverResponse = await client.GetAsync(coverImageUrl);
                coverImage = await coverResponse.Content.ReadAsByteArrayAsync();

            }

            list.Add(new ComicVineSearchModel
            {
                BookId = existing.Id,
                NumResults = results?.AsArray().Count ?? 0,
                Title = title,
                Description = description,
                SeriesName = seriesName,
                SeriesOrder = issueNumberString,
                PublishDate = coverDate,
                CoverImage = coverImage,
                ComicVineId = comicVineId,
                ComicVineVolumeId = volumeId,
                ComicVineSiteDetailUrl = siteDetailUrl,
                ComicVineApiDetailUrl = apiDetailUrl,
                ComicVineSiteVolumeUrl = volumeSiteUrl,
                ComicVineApiVolumeUrl = volumeApiUrl,
                ComicVineCoverThumbUrl = coverImageUrl
            });
        }

        return Result<List<ComicVineSearchModel>>.Success(list);
    }

    public async Task<Result<bool>> IsComicVineAvailable()
    {
        var comicvineApiKey = configuration["COMIC_VINE_KEY"];
        if (string.IsNullOrEmpty(comicvineApiKey)) return Result<Boolean>.Success(false);
        else
            return Result<Boolean>.Success(true);
    }
}