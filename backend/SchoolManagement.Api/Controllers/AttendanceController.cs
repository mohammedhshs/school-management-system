using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Data;
using SchoolManagement.Api.Dtos;
using SchoolManagement.Api.Models;
using SchoolManagement.Api.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/attendance")]
[Authorize]
public class AttendanceController(AppDbContext db, CurrentUser currentUser) : ControllerBase
{
    [HttpGet("sheet")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<ActionResult<AttendanceSheetDto>> GetSheet(int classRoomId, DateOnly date, CancellationToken ct)
    {
        if (!await currentUser.CanManageClassAsync(classRoomId, ct))
        {
            return Forbid();
        }

        var entries = await db.Students
            .Where(s => s.ClassRoomId == classRoomId)
            .OrderBy(s => s.User.FullName)
            .Select(s => new AttendanceEntryDto(
                s.Id,
                s.User.FullName,
                s.AttendanceRecords.Where(a => a.Date == date).Select(a => (AttendanceStatus?)a.Status).FirstOrDefault(),
                s.AttendanceRecords.Where(a => a.Date == date).Select(a => a.Note).FirstOrDefault()))
            .ToListAsync(ct);

        return new AttendanceSheetDto(classRoomId, date, entries);
    }

    [HttpPut("sheet")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> SaveSheet(SaveAttendanceRequest request, CancellationToken ct)
    {
        var classRoomId = request.ClassRoomId!.Value;
        var date = request.Date!.Value;

        if (!await currentUser.CanManageClassAsync(classRoomId, ct))
        {
            return Forbid();
        }

        if (date > DateOnly.FromDateTime(DateTime.Today))
        {
            return Problem(title: "Attendance can't be recorded for a future date.", statusCode: StatusCodes.Status400BadRequest);
        }

        var studentIds = request.Entries.Select(e => e.StudentId!.Value).ToList();
        if (studentIds.Distinct().Count() != studentIds.Count)
        {
            return Problem(title: "A student appears more than once.", statusCode: StatusCodes.Status400BadRequest);
        }

        var matching = await db.Students.CountAsync(s => s.ClassRoomId == classRoomId && studentIds.Contains(s.Id), ct);
        if (matching != studentIds.Count)
        {
            return Problem(title: "Every student must belong to this class.", statusCode: StatusCodes.Status400BadRequest);
        }

        var existing = await db.AttendanceRecords
            .Where(a => a.Date == date && studentIds.Contains(a.StudentId))
            .ToDictionaryAsync(a => a.StudentId, ct);

        foreach (var entry in request.Entries)
        {
            var studentId = entry.StudentId!.Value;
            if (!existing.TryGetValue(studentId, out var record))
            {
                record = new AttendanceRecord { StudentId = studentId, Date = date };
                db.AttendanceRecords.Add(record);
            }

            record.ClassRoomId = classRoomId;
            record.Status = entry.Status!.Value;
            record.Note = entry.Note;
        }

        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("student/{studentId:int}")]
    public async Task<ActionResult<StudentAttendanceDto>> GetForStudent(int studentId, DateOnly? from, DateOnly? to, CancellationToken ct)
    {
        if (!await currentUser.CanViewStudentAsync(studentId, ct))
        {
            return Forbid();
        }

        var query = db.AttendanceRecords.Where(a => a.StudentId == studentId);
        if (from is not null)
        {
            query = query.Where(a => a.Date >= from);
        }

        if (to is not null)
        {
            query = query.Where(a => a.Date <= to);
        }

        var counts = await query.ToCountsAsync(ct);
        var records = await query
            .OrderByDescending(a => a.Date)
            .Select(a => new AttendanceHistoryItemDto(a.Date, a.Status, a.Note))
            .ToListAsync(ct);

        return new StudentAttendanceDto(counts, records);
    }
}
