using System.Text.Json.Serialization;

namespace Librestack.Models;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum BookFormat
{
    Epub,
    Cbz,
    Cbr,
    Cb7,
    Cbt,
    Pdf,
    Mobi,
    Unknown
}

public class Book
{
    public int Id { get; set; }
    public required string UserId { get; set; }
    [JsonIgnore]
    public ApplicationUserModel? User { get; set; }

    public string Title { get; set; } = "";
    public string? Author { get; set; } = "";
    public string? Publisher { get; set; } = "";
    public string? Description { get; set; }
    public string? PublishDate { get; set; }
    public byte[]? CoverImage { get; set; } = null;
    public string? CoverContentType { get; set; } = null;
    public double? SeriesOrder { get; set; }
    public string? ISBN { get; set; } = "";
    public string? ISBN13 { get; set; } = "";
    public string? LCCN { get; set; } = null;
    public string? OCLCWorldCat { get; set; } = null;
    public string? OpenLibraryWorkId { get; set; } = null;
    public string? OpenLibraryEditionId { get; set; } = null;
    public string? OpenLibraryAuthorId { get; set; } = null;
    public string? OpenLibraryCoverId { get; set; } = null;
    public string? WikidataId { get; set; } = null;
    public string? WikidataAuthorId { get; set; } = null;
    public string? WikiAuthorURL { get; set; } = null;
    public string? Language { get; set; } = null;
    public required string EpubPath { get; set; }
    public BookFormat Format { get; set; }
    public DateTime? OpenLibraryMetadataLastUpdated { get; set; }
    public DateTime? WikidataMetaLastUpdated { get; set; }
    public DateTime? ComicVineLastUpdated { get; set; }
    public DateTime? AddedDate { get; set; }
    public int? CharacterCount { get; set; }
    public bool IsImageBased { get; set; }
    public int? ComicVineId { get; set; }
    public int? ComicVineVolumeId { get; set; }
    public string? ComicVineSiteDetailUrl { get; set; }
    public string? ComicVineApiDetailUrl { get; set; }
    public string? ComicVineApiVolumeUrl { get; set; }
    public string? ComicVineSiteVolumeUrl { get; set; }
    public string? ComicVineResourceType { get; set; }
    public DateTime? ComicVineResourceLastUpdated { get; set; }
    public string? ComicVineCoverUrl { get; set; }



    [JsonIgnore]
    public ICollection<Library> Libraries { get; set; } = new List<Library>();
    public ICollection<BookTag> BookTags { get; set; } = new List<BookTag>();
    public ICollection<ReadingProgress> ReadingProgress { get; set; } = new List<ReadingProgress>();
    public ICollection<BookmarkModel> Bookmarks { get; set; } = new List<BookmarkModel>();
    public ICollection<Collections> Collections { get; set; } = new List<Collections>();
    public ICollection<BookShare> Shared { get; set; } = new List<BookShare>();

    public int? SeriesId { get; set; }
    public Series? Series { get; set; }
}
