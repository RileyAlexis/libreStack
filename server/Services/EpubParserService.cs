using Librestack.Models;
using Librestack.Interfaces;

using VersOne.Epub;
using VersOne.Epub.Options;
using System.Text.RegularExpressions;
using Librestack.Database;
using Microsoft.EntityFrameworkCore;
using System.Diagnostics;
using System.Net;

namespace Librestack.Services;

public class EpubParserService : IEpubParseService
{
    private readonly ILogger<EpubParserService> _logger;
    private readonly IBookParsingService _bookParser;
    private readonly ISeriesService _seriesService;
    private readonly LibrestackDbContext _db;

    public EpubParserService(
        ILogger<EpubParserService> logger,
        IBookParsingService bookParser,
        ISeriesService seriesService,
        LibrestackDbContext db
        )
    {
        _logger = logger;
        _bookParser = bookParser;
        _seriesService = seriesService;
        _db = db;

    }



    private static async Task<string> RepairEpubZipAsync(string filePath)
    {
        var repairedPath = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid()}.epub");

        var psi = new ProcessStartInfo
        {
            FileName = "zip",
            ArgumentList = { "-FF", "-FF", filePath, "--out", repairedPath },
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
        };

        using var process = Process.Start(psi)
            ?? throw new InvalidOperationException("Failed to start zip repair process");

        // zip -FF sometimes asks "Is this a single-disk archive?" - answer yes
        await process.StandardInput.WriteLineAsync("y");
        process.StandardInput.Close();

        await process.WaitForExitAsync();

        if (!File.Exists(repairedPath) || new FileInfo(repairedPath).Length == 0)
        {
            var stderr = await process.StandardError.ReadToEndAsync();
            throw new InvalidOperationException($"zip -FF failed to repair {Path.GetFileName(filePath)}: {stderr}");
        }

        return repairedPath;
    }

    private static bool IsImageBased(EpubBook book, int characterCount)
    {
        var metaItems = book.Schema.Package.Metadata.MetaItems;

        // Check for standard "fixed-layout" or "pre-paginated" flags
        bool isFixedLayout = metaItems.Any(m =>
            (m.Property == "rendition:layout" && m.Content?.Trim().ToLowerInvariant() == "pre-paginated") ||
            (m.Name == "fixed-layout" && m.Content?.ToLowerInvariant() == "true"));

        if (isFixedLayout) return true;

        var items = book.ReadingOrder.Count;
        if (items > 0)
        {
            double avgCharsPerItem = (double)characterCount / items;
            if (avgCharsPerItem < 500) return true;
        }

        return false;
    }

    private static int CountTextCharacters(EpubBook book)
    {
        var total = 0;
        foreach (var file in book.ReadingOrder)
        {
            var html = file.Content;
            if (string.IsNullOrEmpty(html)) continue;

            html = Regex.Replace(html, @"<(head|script|style)\b[^>]*>.*?</\1>", string.Empty,
            RegexOptions.Singleline | RegexOptions.IgnoreCase);

            var text = WebUtility.HtmlDecode(Regex.Replace(html, "<[^>]*>", string.Empty));
            total += text.Count(c => !char.IsWhiteSpace(c));
        }
        return total;
    }

    public async Task<(int CharacterCount, bool ImageBased)> GetCharacterCount(string filePath)
    {
        _logger.LogInformation($"Get Character Count for {filePath}");

        var options = new EpubReaderOptions(EpubReaderOptionsPreset.RELAXED)
        {
            PackageReaderOptions = new PackageReaderOptions()
            {
                IgnoreMissingToc = true,
                SkipInvalidManifestItems = true,
            },
        };
        options.BookCoverReaderOptions.Epub2MetadataIgnoreMissingContentFile = true;

        string? tempRepairedPath = null;
        try
        {
            EpubBook? book;
            try
            {
                book = await EpubReader.ReadBookAsync(filePath, options);
            }
            catch (InvalidDataException)
            {
                tempRepairedPath = await RepairEpubZipAsync(filePath);
                book = await EpubReader.ReadBookAsync(tempRepairedPath, options);
            }

            var count = CountTextCharacters(book!);
            return (count, IsImageBased(book!, count));
        }
        finally
        {
            if (tempRepairedPath is not null && File.Exists(tempRepairedPath))
                File.Delete(tempRepairedPath);
        }
    }

    private static string? StripHtml(string? input) =>
        input == null ? null : Regex.Replace(input, "<.*?>", string.Empty).Trim();



    public async Task<Book> ParseMetadata(string filePath, string UserId)
    {
        var libreStackConfig = await _db.LibreStackConfig.FirstAsync();
        var options = new EpubReaderOptions(EpubReaderOptionsPreset.RELAXED)
        {
            PackageReaderOptions = new PackageReaderOptions()
            {
                IgnoreMissingToc = true,
                IgnoreMissingSpineNode = true,
                SkipInvalidManifestItems = true,
                IgnoreMissingManifestNode = true,
                SkipDuplicateManifestHrefs = true,
                SkipDuplicateManifestItemIds = true,

            },
        };
        options.BookCoverReaderOptions.Epub2MetadataIgnoreMissingContentFile = true;
        options.ContentReaderOptions.SkipItemsWithDuplicateFilePaths = true;
        options.ContentReaderOptions.SkipItemsWithDuplicateHrefs = true;
        options.ContentReaderOptions.SkipItemsWithDuplicateUrls = true;
        options.ContentReaderOptions.IgnoreRemoteEpub3NavigationFileError = true;
        options.ContentReaderOptions.IgnoreMissingFileError = true;
        options.SpineReaderOptions.IgnoreMissingManifestItems = true;
        options.SpineReaderOptions.IgnoreMissingManifestItems = true;

        EpubBook book;
        string? tempRepairedPath = null;

        try
        {
            try
            {
                book = await EpubReader.ReadBookAsync(filePath, options)
                    ?? throw new Exception("Failed to Parse Epub File");
            }
            catch (InvalidDataException ex)
            {
                _logger.LogWarning(ex, "Corrupt zip structure in {FilePath}, attempting repair", filePath);
                tempRepairedPath = await RepairEpubZipAsync(filePath);
                book = await EpubReader.ReadBookAsync(tempRepairedPath, options)
                    ?? throw new Exception("Failed to parse EPUB even after repair");
            }

            var cover = book.CoverImage;
            var description = book.Description;
            var metaData = book.Schema.Package.Metadata;
            string filename = Path.GetFileNameWithoutExtension(filePath);
            DateTime? extractedPublishDate = null;

            var CharacterCount = CountTextCharacters(book);

            foreach (var item in metaData.Dates)
            {
                if (DateTime.TryParse(item.Date, out var parsedDate))
                {
                    extractedPublishDate = parsedDate;
                }
                else
                {
                    _logger.LogWarning("Failed to parse date string: {Date}", item.Date);
                }
            }

            Series? series = null;
            if (libreStackConfig.AttemptSeriesParsing)
            {
                var parsedSeries = _bookParser.ParseSeries(filename, book.Title);
                _logger.LogInformation("Book Title: {Title}", book.Title);
                _logger.LogInformation("Parsed Title Data: {ParsedTitle}", parsedSeries);

                if (!string.IsNullOrWhiteSpace(parsedSeries.SeriesTitle))
                {
                    series = await _seriesService.ResolveOrCreateSeriesAsync(parsedSeries.SeriesTitle, UserId);
                }
            }

            return new Book
            {
                UserId = UserId,
                EpubPath = filePath,
                Title = book.Title ?? "Unknown Title",
                Author = book.Author ?? string.Empty,
                CoverImage = cover,
                Description = StripHtml(description),
                SeriesId = series?.Id,
                Publisher = metaData.Publishers.FirstOrDefault()?.Publisher ?? string.Empty,
                PublishDate = extractedPublishDate?.Year.ToString(),
                Format = BookFormat.Epub,
                OCLCWorldCat = metaData.Identifiers
                    .FirstOrDefault(i => i.Scheme?.ToUpper() == "OCLC")?.Identifier
                    ?? string.Empty,
                ISBN = metaData.Identifiers
                    .FirstOrDefault(i => i.Scheme?.ToUpper() == "ISBN")?.Identifier
                    ?? string.Empty,
                LCCN = metaData.Identifiers
                    .FirstOrDefault(i => i.Scheme?.ToUpper() == "LCCN")?.Identifier,
                AddedDate = DateTime.UtcNow,
                CharacterCount = CharacterCount
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to parse EPUB at {FilePath}", filePath);
            throw;
        }
        finally
        {
            if (tempRepairedPath is not null && File.Exists(tempRepairedPath))
                File.Delete(tempRepairedPath);
        }
    }
}
