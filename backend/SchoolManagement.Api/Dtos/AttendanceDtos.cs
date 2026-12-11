using System.ComponentModel.DataAnnotations;
using SchoolManagement.Api.Models;

namespace SchoolManagement.Api.Dtos;

public record AttendanceEntryDto(int StudentId, string StudentName, AttendanceStatus? Status, string? Note);

public record AttendanceSheetDto(int ClassRoomId, DateOnly Date, IReadOnlyList<AttendanceEntryDto> Entries);

public record AttendanceEntryRequest(
    [Required] int? StudentId,
    [Required] AttendanceStatus? Status,
    [StringLength(250)] string? Note);

public record SaveAttendanceRequest(
    [Required] int? ClassRoomId,
    [Required] DateOnly? Date,
    [Required] IReadOnlyList<AttendanceEntryRequest> Entries);

public record AttendanceCountsDto(int Present, int Absent, int Late, int Excused)
{
    public int Total => Present + Absent + Late + Excused;
    public double? Rate => Total == 0 ? null : Math.Round((Present + Late) * 100d / Total, 1);
}

public record AttendanceHistoryItemDto(DateOnly Date, AttendanceStatus Status, string? Note);

public record StudentAttendanceDto(AttendanceCountsDto Counts, IReadOnlyList<AttendanceHistoryItemDto> Records);
