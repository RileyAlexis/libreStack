using Librestack.Models;
using Librestack.Database;
using Librestack.Interfaces;
using ComiX;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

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

    public async Task<Book> ParseComicFile(string filePath, string userId)
    {
        if (filePath is null) throw new Exception("File not found");

        var fileExt = Path.GetExtension(filePath).ToLowerInvariant();
        BookFormat format = BookFormat.Unknown;

        switch (fileExt)
        {
            case ".cbz":
                format = BookFormat.Cbz;
                break;
            case ".cbr":
                format = BookFormat.Cbr;
                break;
            case ".cbt":
                format = BookFormat.Cbt;
                break;
            case ".cb7":
                format = BookFormat.Cb7;
                break;
            default:
                format = BookFormat.Unknown;
                break;
        }

        var comic = await ComicBook.OpenAsync(filePath);
        byte[]? coverImage = null;
        string? coverContentType = null;

        var writers = comic.Metadata.Credits.Where(credit => credit.Role == ComicCreditRole.Writer);
        _logger.LogCritical(writers.ToString());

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
            Title = comic.Metadata.Title ?? Path.GetFileName(filePath),
            Author = string.Join(", ", writers),
            CoverImage = coverImage,
            CoverContentType = coverContentType,
            AddedDate = DateTime.UtcNow,
            Format = format
        };

    }
}