using Librestack.Models;

namespace Librestack.Interfaces;

public interface IComicService
{
    Task<Book> ParseComicFile(string filePath, string userId);
    Task<Result> ConvertToCbZ(string userId, int bookId);
    Task<int> GetPageCount(Book book);
}