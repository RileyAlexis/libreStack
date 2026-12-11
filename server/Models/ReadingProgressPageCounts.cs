using System.Text.Json.Serialization;

namespace Librestack.Models;

public class ReadingProgressPageCounts
{
    public int Id { get; set; }
    public required string UserId { get; set; }
    public string UserAgent { get; set; }
    public int CurrentPage { get; set; }
    public int TotalPages { get; set; }

}