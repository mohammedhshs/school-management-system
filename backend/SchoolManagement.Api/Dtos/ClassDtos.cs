using System.ComponentModel.DataAnnotations;

namespace SchoolManagement.Api.Dtos;

public record ClassRoomDto(
    int Id,
    string Name,
    int GradeLevel,
    string AcademicYear,
    int? HomeroomTeacherId,
    string? HomeroomTeacherName,
    int StudentCount);

public record SaveClassRoomRequest(
    [Required, StringLength(50)] string Name,
    [Range(1, 12)] int GradeLevel,
    [Required, RegularExpression(@"^\d{4}/\d{4}$", ErrorMessage = "Use the format 2026/2027.")] string AcademicYear,
    int? HomeroomTeacherId);

public record SubjectDto(int Id, string Name, string Code);

public record SaveSubjectRequest([Required, StringLength(100)] string Name, [Required, StringLength(20)] string Code);

public record ClassSubjectDto(
    int Id,
    int ClassRoomId,
    string ClassRoomName,
    int SubjectId,
    string SubjectName,
    int TeacherId,
    string TeacherName);

public record SaveClassSubjectRequest(
    [Required] int? ClassRoomId,
    [Required] int? SubjectId,
    [Required] int? TeacherId);
