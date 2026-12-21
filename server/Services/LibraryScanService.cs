using Librestack.Models;
using Librestack.Database;
using Librestack.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace Librestack.Services;

public class LibraryScanService : IlibraryScanService
{
    private readonly LibrestackDbContext _db;
    private readonly IEpubParseService _epubParser;
    private readonly IBookService _bookService;
    private readonly IComicService _comicService;
    private readonly ILogger<LibraryScanService> _logger;

    public LibraryScanService(
        LibrestackDbContext db,
        IEpubParseService epubParser,
        IBookService bookService,
        IComicService comicService,
        ILogger<LibraryScanService> logger)
    {
        _db = db;
        _epubParser = epubParser;
        _bookService = bookService;
        _comicService = comicService;
        _logger = logger;
    }

    public async Task<Result<List<ParseErrorModel>>> GetEpubParseErrors(string userId)
    {
        var result = await _db.ParseErrors.Where(pe => pe.UserId == userId).ToListAsync();
        if (result is null)
            return Result<List<ParseErrorModel>>.Failure("No Parsing Errors Found", ErrorType.NotFound);

        return Result<List<ParseErrorModel>>.Success(result);
    }

    public async Task<Result> ScanForMissingBookFormats(int libraryId)
    {
        // _logger.LogInformation($"ScannForMissingBookFormats called for library Id {libraryId}");

        var library = await _db.Libraries.Include(l => l.Books).Where(b => b.Id == libraryId).FirstOrDefaultAsync();
        if (library is null) return Result.Failure("Library Not Found", ErrorType.NotFound);

        foreach (var book in library.Books)
        {
            {
                string ext = Path.GetExtension(book.EpubPath);

                // _logger.LogInformation($"Checking path {book.EpubPath} - extention {ext}");

                book.Format = ext switch
                {
                    ".epub" => BookFormat.Epub,
                    ".cbz" => BookFormat.Cbz,
                    ".pdf" => BookFormat.Pdf,
                    ".mobi" => BookFormat.Mobi,
                    _ => BookFormat.Unknown,
                };
            }
        }
        await _db.SaveChangesAsync();
        return Result.Success();
    }

    public async Task<Result> ScanLibraryFiles(string userId, int libraryId)
    {
        var library = await _db.Libraries
            .Include(l => l.Books)
            .FirstOrDefaultAsync(l => l.Id == libraryId);

        if (library is null) return Result.Failure("Library not found", ErrorType.NotFound);
        if (library.UserId != userId) return Result.Failure("Library not owned by user", ErrorType.Forbidden);
        var libraryPath = library.LibraryPath;
        if (!Directory.Exists(libraryPath))
            return Result.Failure("Library Path not found on disk", ErrorType.NotFound);

        await _db.ParseErrors.Where(pe => pe.LibraryId == libraryId && pe.UserId == userId).ExecuteDeleteAsync();

        var missingBooks = library.Books
            .Where(b => !File.Exists(b.EpubPath))
            .ToList();

        // Fills in character Count for books that were added to db before update
        var booksToBackfill = library.Books
            .Where(b => b.CharacterCount is null
                && b.Format == BookFormat.Epub
                && File.Exists(b.EpubPath))
            .ToList();

        var comicsToBackFill = library.Books.Where(b => b.CharacterCount is null && b.IsImageBased && File.Exists(b.EpubPath)).ToList();

        foreach (var comic in comicsToBackFill)
        {
            try
            {
                comic.CharacterCount = await _comicService.GetPageCount(comic);
            }
            catch
            {
                continue;
            }
        }

        foreach (var book in booksToBackfill)
        {
            try
            {
                (book.CharacterCount, book.IsImageBased) = await _epubParser.GetCharacterCount(book.EpubPath);

                _logger.LogInformation($"Backfilling {book.Title} - Count: {book.CharacterCount}");
            }
            catch
            {
                continue;
            }
        }
        await _db.SaveChangesAsync();

        var supportedExtensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { ".epub", ".cbz", ".cbr", ".cb7", ".cbt" };
        var bookFiles = Directory.EnumerateFiles(libraryPath, "*", SearchOption.AllDirectories)
            .Where(f => supportedExtensions.Contains(Path.GetExtension(f)));

        var existingPaths = library.Books
            .Select(b => b.EpubPath)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var existingTitles = library.Books
            .Select(b => b.Title.Trim().ToLowerInvariant())
            .ToHashSet();

        var existingISBNs = library.Books
            .Where(b => !string.IsNullOrWhiteSpace(b.ISBN))
            .Select(b => b.ISBN!.Trim())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var errors = new List<string>();

        if (missingBooks.Count > 0)
        {
            _db.Books.RemoveRange(missingBooks);
            await _db.SaveChangesAsync();

            // Keep the dedup sets in sync
            foreach (var b in missingBooks)
            {
                existingPaths.Remove(b.EpubPath);
                existingTitles.Remove(b.Title.Trim().ToLowerInvariant());
                if (!string.IsNullOrWhiteSpace(b.ISBN))
                    existingISBNs.Remove(b.ISBN.Trim());
            }
        }

        var comicExtensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { ".cbz", ".cbr", ".cb7", ".cbt" };

        foreach (var filePath in bookFiles)
        {
            if (existingPaths.Contains(filePath))
                continue;

            var ext = Path.GetExtension(filePath).ToLowerInvariant();

            Book? parsed;
            try
            {
                if (ext == ".epub")
                {
                    parsed = await _epubParser.ParseMetadata(filePath, library.UserId);
                }
                else if (comicExtensions.Contains(ext))
                {
                    parsed = await _comicService.ParseComicFile(filePath, library.UserId);
                }
                else
                {
                    parsed = null;
                }
            }
            catch (Exception ex)
            {
                errors.Add($"{Path.GetFileName(filePath)}: failed to parse — {ex.Message}");

                _db.ParseErrors.Add(new ParseErrorModel
                {
                    UserId = library.UserId,
                    LibraryId = library.Id,
                    EpubPath = filePath,
                    ParseError = ex.Message
                });
                await _db.SaveChangesAsync();
                continue;
            }

            bool isbnMatch = !string.IsNullOrWhiteSpace(parsed?.ISBN) && existingISBNs.Contains(parsed.ISBN.Trim());
            bool titleMatch = existingTitles.Contains(parsed!.Title.Trim().ToLowerInvariant());

            if (isbnMatch || titleMatch)
                continue;

            var result = await _bookService.AddBookEntryFromPath(filePath, library.UserId, libraryId);
            if (!result.IsSuccess)
            {
                errors.Add($"{Path.GetFileName(filePath)}: {result.Error}");

                _db.ParseErrors.Add(new ParseErrorModel
                {
                    UserId = library.UserId,
                    LibraryId = library.Id,
                    EpubPath = filePath,
                    ParseError = result.Error
                });
                await _db.SaveChangesAsync();
                continue;
            }

            await _db.SaveChangesAsync();

            existingPaths.Add(filePath);
            existingTitles.Add(parsed.Title.Trim().ToLowerInvariant());
            if (!string.IsNullOrWhiteSpace(parsed.ISBN))
                existingISBNs.Add(parsed.ISBN.Trim());
        }

        return errors.Count == 0
            ? Result.Success()
            : Result.Failure($"Scan completed with errors: {string.Join("; ", errors)}", ErrorType.Unexpected);
    }
}