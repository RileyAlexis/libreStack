using Librestack.Models;

namespace Librestack.Interfaces;

public interface IlibraryScanService
{
    Task<Result> ScanLibraryFiles(string userId, int libraryId);
    Task<Result> ScanForMissingBookFormats(int libraryId);
    Task<Result<List<ParseErrorModel>>> GetEpubParseErrors(string userId);
}

