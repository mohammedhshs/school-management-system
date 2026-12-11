using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Data;
using SchoolManagement.Api.Dtos;
using SchoolManagement.Api.Models;
using SchoolManagement.Api.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/dashboard")]
public class DashboardController(AppDbContext db, CurrentUser currentUser) : ControllerBase
{
    private const int RecentGradeCount = 5;
    private const int RecentAttendanceDays = 7;

    [HttpGet("admin")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<AdminDashboardDto>> Admin(CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.Today);

        var days = await db.AttendanceRecords
            .GroupBy(a => a.Date)
            .OrderByDescending(g => g.Key)
            .Take(RecentAttendanceDays)
            .Select(g => new
            {
                Date = g.Key,
                Total = g.Count(),
                Attended = g.Count(a => a.Status == AttendanceStatus.Present || a.Status == AttendanceStatus.Late)
            })
            .ToListAsync(ct);

        var classSizes = await db.ClassRooms
            .OrderBy(c => c.GradeLevel)
            .ThenBy(c => c.Name)
            .Select(c => new ClassSizeDto(c.Name, c.Students.Count))
            .ToListAsync(ct);

        return new AdminDashboardDto(
            await db.Students.CountAsync(ct),
            await db.Teachers.CountAsync(ct),
            await db.ClassRooms.CountAsync(ct),
            await db.Subjects.CountAsync(ct),
            await db.AttendanceRecords.Where(a => a.Date == today).ToCountsAsync(ct),
            days.OrderBy(d => d.Date)
                .Select(d => new DailyAttendanceDto(d.Date, Math.Round(d.Attended * 100d / d.Total, 1)))
                .ToList(),
            classSizes);
    }

    [HttpGet("teacher")]
    [Authorize(Roles = Roles.Teacher)]
    public async Task<ActionResult<TeacherDashboardDto>> Teacher(CancellationToken ct)
    {
        var userId = currentUser.Id;
        var classIds = currentUser.TeacherClassIds();

        var assignments = await db.ClassSubjects
            .Where(cs => cs.Teacher.UserId == userId)
            .OrderBy(cs => cs.ClassRoom.Name)
            .ThenBy(cs => cs.Subject.Name)
            .Select(cs => new TeacherAssignmentDto(cs.Id, cs.ClassRoomId, cs.ClassRoom.Name, cs.Subject.Name, cs.ClassRoom.Students.Count))
            .ToListAsync(ct);

        return new TeacherDashboardDto(
            await classIds.CountAsync(ct),
            await db.Students.CountAsync(s => s.ClassRoomId != null && classIds.Contains(s.ClassRoomId.Value), ct),
            assignments);
    }

    [HttpGet("student")]
    [Authorize(Roles = Roles.Student)]
    public async Task<ActionResult<StudentDashboardDto>> Student(CancellationToken ct)
    {
        var userId = currentUser.Id;
        var student = await db.Students
            .Where(s => s.UserId == userId)
            .Select(s => new { s.Id, ClassName = s.ClassRoom == null ? null : s.ClassRoom.Name })
            .FirstOrDefaultAsync(ct);
        if (student is null)
        {
            return NotFound();
        }

        var grades = await db.GetStudentGradesAsync(student.Id, ct);

        return new StudentDashboardDto(
            student.ClassName,
            await db.AttendanceRecords.Where(a => a.StudentId == student.Id).ToCountsAsync(ct),
            grades.Count == 0 ? null : Math.Round(grades.Average(g => g.Percentage), 1),
            grades.Take(RecentGradeCount).ToList());
    }
}
