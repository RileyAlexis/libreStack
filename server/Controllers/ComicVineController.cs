using System.Security.Claims;
using Librestack.Models;
using Librestack.Models.APIModels;
using Librestack.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Librestack.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ComicVineController : ControllerBase
{
    private readonly IComicVineService _iComicVineService;

    public ComicVineController(IComicVineService comicVineService)
    {
        _iComicVineService = comicVineService;
    }

    [HttpGet("queryComicVine")]
    [Authorize]
    public async Task<IActionResult> QueryComicVine(int bookId, string? query)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null)
            return Unauthorized();

        Console.WriteLine("***************** Query Comic Vine*******************");
        Console.WriteLine($"bookId {bookId} query - {query}");

        var result = await _iComicVineService.QueryComicVine(userId, bookId, query);
        if (result is null || !result.IsSuccess) return BadRequest(new { error = result?.Error });

        return Ok();
    }
}