using System.ComponentModel.DataAnnotations;

namespace SchoolManagement.Api.Dtos;

public record AssessmentDto(string Title, decimal MaxScore, DateOnly Date);

public record GradeEntryDto(int StudentId, string StudentName, decimal? Score);

public record GradeSheetDto(int ClassSubjectId, string Title, decimal? MaxScore, DateOnly? Date, IReadOnlyList<GradeEntryDto> Entries);

public record GradeEntryRequest([Required] int? StudentId, decimal? Score);

public record SaveGradeSheetRequest(
    [Required] int? ClassSubjectId,
    [Required, StringLength(100)] string Title,
    [Required, Range(typeof(decimal), "1", "1000")] decimal? MaxScore,
    [Required] DateOnly? Date,
    [Required] IReadOnlyList<GradeEntryRequest> Entries);

public record StudentGradeDto(string SubjectName, string Title, decimal Score, decimal MaxScore, double Percentage, DateOnly Date);
