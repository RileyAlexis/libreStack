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

    private static async Task RateLimit()
    {
        await _rateLimiter.WaitAsync();
        try
        {
            await Task.Delay(100);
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
        // client.BaseAddress = new Uri("https://comicvine.gamespot.com/api");
        return client;
    }


    public async Task<Result> QueryComicVine(string userId, int bookId, string? queryString)
    {
        var comicvineApiKey = configuration["COMIC_VINE_KEY"];
        if (string.IsNullOrEmpty(comicvineApiKey)) return Result.Failure("Comic Vine Api Key not configured", ErrorType.BadRequest);

        var existing = await db.Books.FirstOrDefaultAsync(b => b.Id == bookId && b.UserId == userId);
        if (existing is null) return Result.Failure("Book Not Found", ErrorType.NotFound);

        if (string.IsNullOrEmpty(queryString))
        {
            queryString = existing.Title.Trim();
        }

        var client = await CreateClient();
        JsonNode? response;
        await RateLimit();
        var url = $"https://comicvine.gamespot.com/api/search?api_key={comicvineApiKey}&query={Uri.EscapeDataString(queryString)}&format=json&limit=1";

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
        var title = results?["title"]?.GetValue<string>();
        var description = results?["description"]?.GetValue<string>();
        if (!string.IsNullOrEmpty(description))
        {
            description = Regex.Replace(description, "<.*?>", string.Empty);
            description = System.Net.WebUtility.HtmlDecode(description);
            description = Regex.Replace(description, @"\s+", " ").Trim();
        }

        var comicVineId = results?["id"]?.GetValue<int>();
        var apiDetailUrl = results?["api_data_url"]?.GetValue<string>();
        var siteDetailUrl = results?["site_detail_url"]?.GetValue<string>();
        var coverDate = results?["cover_date"]?.GetValue<string>();
        var resourceType = results?["resource_type"]?.GetValue<string>();
        var lastUpdated = results?["date_last_updated"]?.GetValue<string>();
        var volume = results?["volume"];
        var seriesName = volume?["name"]?.GetValue<string>();
        var issueNumberString = results?["issue_number"]?.GetValue<string>();
        var volumeApiUrl = volume?["api_detail_url"]?.GetValue<string>();

        var volumeSiteUrl = volume?["site_detail_url"]?.GetValue<string>();
        var volumId = volume?["id"]?.GetValue<int>();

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
            _logger.LogCritical(issueNumber.ToString());
            var seriesObject = await _seriesService.ResolveOrCreateSeriesAsync(seriesName, userId);
            existing.Series = seriesObject;
            existing.SeriesOrder = issueNumber;
            existing.Series.UserId = userId;
        }

        _logger.LogInformation($"Updating {existing.Title} from Comic Vine Id {comicVineId}");

        existing.Title = title ?? existing.Title;
        existing.Description = description ?? existing.Description;
        existing.PublishDate = coverDate ?? existing.PublishDate;
        existing.ComicVineLastUpdated = DateTime.UtcNow;
        existing.ComicVineId = comicVineId ?? existing.ComicVineId;
        existing.ComicVineVolumeId = volumId ?? existing.ComicVineVolumeId;
        existing.ComicVineSiteDetailUrl = siteDetailUrl ?? existing.ComicVineApiDetailUrl;
        existing.ComicVineApiDetailUrl = apiDetailUrl ?? existing.ComicVineApiDetailUrl;
        existing.ComicVineSiteVolumeUrl = volumeSiteUrl ?? existing.ComicVineSiteVolumeUrl;
        existing.ComicVineApiVolumeUrl = volumeApiUrl ?? existing.ComicVineApiVolumeUrl;
        existing.ComicVineResourceType = resourceType ?? existing.ComicVineResourceType;
        existing.ComicVineLastUpdated = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Result.Success();

    }


    public Task<Result> FetchCover(string userId, int bookId)
    {
        throw new NotImplementedException();
    }

    public Task<Result> GetIssueData(string userId, int bookId)
    {
        throw new NotImplementedException();
    }
}