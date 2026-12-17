using Librestack.Models;
using Librestack.Database;
using Librestack.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using System.Text.Json;

namespace Librestack.Services;

public class ComicVineService(
    LibrestackDbContext db,
    IHttpClientFactory httpClientFactory,
    ISeriesService seriesService,
    ILogger<ComicVineService> logger) : IComicVineService
{
    private readonly LibrestackDbContext _db = db;
    private readonly IHttpClientFactory _httpClientFactory = httpClientFactory;
    private readonly ISeriesService _seriesService = seriesService;
    private readonly ILogger<ComicVineService> _logger = logger;
    private static readonly SemaphoreSlim _rateLimiter = new(1, 1);

    public Task<Result> QueryComicVine(string userId, int bookId)
    {
        throw new NotImplementedException();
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