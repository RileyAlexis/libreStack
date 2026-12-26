using Microsoft.EntityFrameworkCore;

using Librestack.Database;
using Librestack.Models.APIModels;
using Librestack.Interfaces;
using Librestack.Models;

namespace Librestack.Services;

public class ReadingProgressService : IReadingProgressService
{
    private readonly LibrestackDbContext _db;

    public ReadingProgressService(LibrestackDbContext db)
    {
        _db = db;
    }

    private const string CurrentlyReading = "Currently Reading";

    private async Task AddToCurrentlyReading(int bookId, string userId)
    {
        var alreadyAdded = await _db.Books.AnyAsync(b => b.Id == bookId &&
            b.Collections.Any(c => c.UserId == userId && c.CollectionTitle == CurrentlyReading));
        if (alreadyAdded) return;

        var book = await _db.Books.FirstOrDefaultAsync(b => b.Id == bookId &&
            (b.UserId == userId || b.Shared.Any(s => s.UserIdTo == userId)));
        if (book is null) return;

        var collection = await _db.Collections.FirstOrDefaultAsync(
                c => c.UserId == userId && c.CollectionTitle == CurrentlyReading)
            ?? new Collections { UserId = userId, CollectionTitle = CurrentlyReading };

        book.Collections.Add(collection);
        await RemoveFromToReadOnStart(bookId, userId);
    }

    private async Task RemoveFromToReadOnStart(int bookId, string userId)
    {
        var toRead = await _db.Collections.FirstOrDefaultAsync(
            c => c.UserId == userId && c.CollectionTitle == "To Read");
        if (toRead is null) return;

        var join = _db.Set<Dictionary<string, object>>("applied_collections");
        var rows = await join
            .Where(r => EF.Property<int>(r, "collection_id") == toRead.Id)
            .ToListAsync();

        var row = rows.FirstOrDefault(r => (int)r["book_id"] == bookId);
        if (row is null) return;

        join.Remove(row);

        // Close the gap in the ranking
        var removedRank = (int?)row["rank"];
        foreach (var other in rows)
        {
            if ((int?)other["rank"] > removedRank)
                other["rank"] = (int?)other["rank"] - 1;
        }
    }

    private async Task RemoveFromCurrentlyReading(int bookId, string userId)
    {
        var book = await _db.Books.Include(b => b.Collections.Where(c => c.UserId == userId && c.CollectionTitle == CurrentlyReading)).FirstOrDefaultAsync(b => b.Id == bookId);
        var collection = book?.Collections.FirstOrDefault(c => c.UserId == userId && c.CollectionTitle == CurrentlyReading);

        if (collection is not null)
        {
            book!.Collections.Remove(collection);
        }
    }

    public async Task<Result<ReadingProgress>> GetReadingProgress(int bookId, string userId)
    {
        var progress = await _db.ReadingProgress.FirstOrDefaultAsync(l => l.BookId == bookId && l.UserId == userId);
        if (progress is null)
            return Result<ReadingProgress>.Failure("Book not found", ErrorType.NotFound);

        return Result<ReadingProgress>.Success(progress);
    }

    public async Task<Result> MarkComplete(int bookId, string userId)
    {
        var entry = await _db.ReadingProgress.FirstOrDefaultAsync(l => l.BookId == bookId && l.UserId == userId);

        if (entry is null)
        {
            entry = new ReadingProgress
            {
                BookId = bookId,
                UserId = userId,
                IsComplete = true,
            };
            _db.ReadingProgress.Add(entry);
        }
        else
        {
            entry.IsComplete = true;
        }
        await RemoveFromCurrentlyReading(bookId, userId);
        await _db.SaveChangesAsync();
        return Result.Success();
    }

    public async Task<Result> MarkInComplete(int bookId, string userId)
    {
        var entry = await _db.ReadingProgress.FirstOrDefaultAsync(l => l.BookId == bookId && l.UserId == userId);

        if (entry is null)
        {
            entry = new ReadingProgress
            {
                BookId = bookId,
                UserId = userId,
                IsComplete = false,
            };
            _db.ReadingProgress.Add(entry);
        }
        else
        {
            entry.IsComplete = false;
        }

        await _db.SaveChangesAsync();
        return Result.Success();
    }

    public async Task<Result> ResetProgress(int bookId, string userId)
    {
        var entry = await _db.ReadingProgress.FirstOrDefaultAsync(l => l.BookId == bookId && l.UserId == userId);
        if (entry is null)
            return Result.Failure("Book not found", ErrorType.NotFound);
        await RemoveFromCurrentlyReading(bookId, userId);
        _db.ReadingProgress.Remove(entry);
        await _db.SaveChangesAsync();
        return Result.Success();
    }

    public async Task<Result> UpdateProgress(string userId, APIReadingProgress readingProgress)
    {
        var existing = await _db.ReadingProgress
            .FirstOrDefaultAsync(p => p.BookId == readingProgress.BookId && p.UserId == userId);

        if (readingProgress.CfiLocation is null)
            return Result.Failure("Cfi Location string is rqeuired", ErrorType.BadRequest);

        var location = readingProgress.CfiLocation.ToString();

        if (existing is null)
        {
            var newProgress = new ReadingProgress
            {
                UserId = userId,
                BookId = readingProgress.BookId,
                CfiLocation = location,
                LastRead = DateTime.UtcNow,
                PercentComplete = readingProgress.PercentComplete
            };
            await AddToCurrentlyReading(readingProgress.BookId, userId);
            await _db.ReadingProgress.AddAsync(newProgress);
            await _db.SaveChangesAsync();
            return Result.Success();
        }
        else
        {
            existing.CfiLocation = location;
            existing.LastRead = DateTime.UtcNow;
            existing.PercentComplete = readingProgress.PercentComplete;
            _db.Update(existing);
            if (!existing.IsComplete) await AddToCurrentlyReading(readingProgress.BookId, userId);
            await _db.SaveChangesAsync();
            return Result.Success();
        }
    }
}