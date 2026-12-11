using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Dtos;
using SchoolManagement.Api.Models;

namespace SchoolManagement.Api.Data;

public static class StudentQueries
{
    public static async Task<List<StudentGradeDto>> GetStudentGradesAsync(this AppDbContext db, int studentId, CancellationToken ct)
    {
        var grades = await db.Grades
            .Where(g => g.StudentId == studentId)
            .OrderByDescending(g => g.Date)
            .ThenBy(g => g.ClassSubject.Subject.Name)
            .Select(g => new { Subject = g.ClassSubject.Subject.Name, g.Title, g.Score, g.MaxScore, g.Date })
            .ToListAsync(ct);

        return grades
            .Select(g => new StudentGradeDto(g.Subject, g.Title, g.Score, g.MaxScore, Math.Round((double)(g.Score / g.MaxScore * 100), 1), g.Date))
            .ToList();
    }

    public static async Task<AttendanceCountsDto> ToCountsAsync(this IQueryable<AttendanceRecord> records, CancellationToken ct)
    {
        var counts = await records
            .GroupBy(a => a.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Status, x => x.Count, ct);

        return new AttendanceCountsDto(
            counts.GetValueOrDefault(AttendanceStatus.Present),
            counts.GetValueOrDefault(AttendanceStatus.Absent),
            counts.GetValueOrDefault(AttendanceStatus.Late),
            counts.GetValueOrDefault(AttendanceStatus.Excused));
    }
}
