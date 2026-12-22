namespace Librestack.Models;

public class ComicVineSearchModel
{
    public int? BookId { get; set; }
    public int NumResults { get; set; }
    public string? Title { get; set; }
    public string? Description { get; set; }
    public string? SeriesName { get; set; }
    public string? SeriesOrder { get; set; }
    public string? PublishDate { get; set; }
    public int? ComicVineId { get; set; }
    public int? ComicVineVolumeId { get; set; }
    public string? ComicVineSiteDetailUrl { get; set; }
    public string? ComicVineApiDetailUrl { get; set; }
    public string? ComicVineApiVolumeUrl { get; set; }
    public string? ComicVineSiteVolumeUrl { get; set; }
    public string? ComicVineCoverThumbUrl { get; set; }
    public byte[]? CoverImage { get; set; }
}