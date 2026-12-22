using System.Text.Json.Nodes;
using Librestack.Models;

namespace Librestack.Interfaces;

public interface IComicVineService
{
    Task<Result> QueryComicVine(string userId, int bookId, string? query);
    Task<Result<List<ComicVineSearchModel>>> SearchComicVine(string userId, int bookId, string? queryString);
    Task<Result> FetchCover(string userId, int bookId);
    Task<Result> GetIssueData(string userId, int bookId);
    Task<Result<Boolean>> IsComicVineAvailable();
}