using Librestack.Models;

namespace Librestack.Interfaces;

public interface IComicService
{
    Task<Book> ParseComicFile(string filePath, string userId);
}