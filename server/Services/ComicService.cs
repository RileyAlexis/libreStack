using Librestack.Models;
using Librestack.Database;
using Librestack.Interfaces;
using ComiX;
using Microsoft.EntityFrameworkCore;

namespace Librestack.Services;

public class ComicService : IComicService
{
    private readonly LibrestackDbContext _db;
    private readonly ILogger<ComicService> _logger;

    public ComicService(LibrestackDbContext db, ILogger<ComicService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<Result> ConvertToCbZ(string userId, int bookId)
    {
        var book = await _db.Books.FirstOrDefaultAsync(b => b.Id == bookId && b.UserId == userId);
        if (book is null) return Result.Failure("Book Id Not Found", ErrorType.NotFound);

        if (!book.IsImageBased) return Result.Failure("Not an image based book", ErrorType.BadRequest);
        if (book.Format == BookFormat.Cbz) return Result.Failure("Book is already in CBZ Format", ErrorType.BadRequest);
        var oldPath = book.EpubPath;
        var comic = await ComicBook.OpenAsync(book.EpubPath);
        var newExt = Path.ChangeExtension(book.EpubPath, ".cbz");
        await comic.ExportAsync(newExt, ComicExportFormat.Cbz);
        book.EpubPath = newExt;
        book.Format = BookFormat.Cbz;
        await _db.SaveChangesAsync();
        File.Delete(oldPath);
        return Result.Success();
    }

    public async Task<int> GetPageCount(Book book)
    {
        var comic = await ComicBook.OpenAsync(book.EpubPath);
        return comic.Pages.Count;

    }

    public async Task<Book> ParseComicFile(string filePath, string userId)
    {
        if (filePath is null) throw new Exception("File not found");

        var fileExt = Path.GetExtension(filePath).ToLowerInvariant();
        BookFormat format = BookFormat.Unknown;

        format = fileExt switch
        {
            ".cbz" => BookFormat.Cbz,
            ".cbr" => BookFormat.Cbr,
            ".cbt" => BookFormat.Cbt,
            ".cb7" => BookFormat.Cb7,
            _ => BookFormat.Unknown,
        };

        var comic = await ComicBook.OpenAsync(filePath);
        byte[]? coverImage = null;
        string? coverContentType = null;

        var writers = comic.Metadata.Credits.Where(credit => credit.Role == ComicCreditRole.Writer);

        var coverImageFile = comic.Pages[0];
        var firstPage = comic.Pages[0];
        using var ms = new MemoryStream();
        await firstPage.ExtractAsync(ms);
        coverImage = ms.ToArray();
        coverContentType = Path.GetExtension(firstPage.Name).ToLowerInvariant()
        switch
        {
            ".jpg" or ".jpeg" => "image/jpeg",
            ".png" => "image/png",
            ".webp" => "image/webp",
            ".gif" => "image/gif",
            ".bmp" => "image/bmp",
            ".tif" or ".tiff" => "image/tiff",
            ".avif" => "image/avif",
            _ => "application/octet-stream"
        };

        return new Book
        {
            UserId = userId,
            EpubPath = filePath,
            Title = comic.Metadata.Title ?? Path.GetFileNameWithoutExtension(filePath),
            Author = string.Join(", ", writers),
            CoverImage = coverImage,
            CoverContentType = coverContentType,
            AddedDate = DateTime.UtcNow,
            Format = format,
            IsImageBased = true,
            CharacterCount = comic.Pages.Count
        };

    }
}