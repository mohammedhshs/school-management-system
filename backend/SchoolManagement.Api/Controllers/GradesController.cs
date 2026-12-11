using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Data;
using SchoolManagement.Api.Dtos;
using SchoolManagement.Api.Models;
using SchoolManagement.Api.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/grades")]
[Authorize]
public class GradesController(AppDbContext db, CurrentUser currentUser) : ControllerBase
{
    [HttpGet("assessments")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<ActionResult<List<AssessmentDto>>> GetAssessments(int classSubjectId, CancellationToken ct)
    {
        if (!await currentUser.CanManageClassSubjectAsync(classSubjectId, ct))
        {
            return Forbid();
        }

        return await db.Grades
            .Where(g => g.ClassSubjectId == classSubjectId)
            .GroupBy(g => g.Title)
            .Select(g => new { Title = g.Key, MaxScore = g.Max(x => x.MaxScore), Date = g.Max(x => x.Date) })
            .OrderByDescending(a => a.Date)
            .Select(a => new AssessmentDto(a.Title, a.MaxScore, a.Date))
            .ToListAsync(ct);
    }

    [HttpGet("sheet")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<ActionResult<GradeSheetDto>> GetSheet(int classSubjectId, string title, CancellationToken ct)
    {
        if (!await currentUser.CanManageClassSubjectAsync(classSubjectId, ct))
        {
            return Forbid();
        }

        var classRoomId = await db.ClassSubjects
            .Where(cs => cs.Id == classSubjectId)
            .Select(cs => (int?)cs.ClassRoomId)
            .FirstOrDefaultAsync(ct);
        if (classRoomId is null)
        {
            return NotFound();
        }

        var entries = await db.Students
            .Where(s => s.ClassRoomId == classRoomId)
            .OrderBy(s => s.User.FullName)
            .Select(s => new GradeEntryDto(
                s.Id,
                s.User.FullName,
                s.Grades.Where(g => g.ClassSubjectId == classSubjectId && g.Title == title).Select(g => (decimal?)g.Score).FirstOrDefault()))
            .ToListAsync(ct);

        var assessment = await db.Grades
            .Where(g => g.ClassSubjectId == classSubjectId && g.Title == title)
            .GroupBy(g => g.Title)
            .Select(g => new { MaxScore = g.Max(x => x.MaxScore), Date = g.Max(x => x.Date) })
            .FirstOrDefaultAsync(ct);

        return new GradeSheetDto(classSubjectId, title, assessment?.MaxScore, assessment?.Date, entries);
    }

    // A null score clears that student's mark for the assessment.
    [HttpPut("sheet")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> SaveSheet(SaveGradeSheetRequest request, CancellationToken ct)
    {
        var classSubjectId = request.ClassSubjectId!.Value;
        var maxScore = request.MaxScore!.Value;
        var date = request.Date!.Value;
        var title = request.Title.Trim();

        if (!await currentUser.CanManageClassSubjectAsync(classSubjectId, ct))
        {
            return Forbid();
        }

        var classRoomId = await db.ClassSubjects
            .Where(cs => cs.Id == classSubjectId)
            .Select(cs => (int?)cs.ClassRoomId)
            .FirstOrDefaultAsync(ct);
        if (classRoomId is null)
        {
            return NotFound();
        }

        if (request.Entries.Any(e => e.Score is { } score && (score < 0 || score > maxScore)))
        {
            return Problem(title: $"Scores must be between 0 and {maxScore}.", statusCode: StatusCodes.Status400BadRequest);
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

        var existing = await db.Grades
            .Where(g => g.ClassSubjectId == classSubjectId && g.Title == title && studentIds.Contains(g.StudentId))
            .ToDictionaryAsync(g => g.StudentId, ct);

        foreach (var entry in request.Entries)
        {
            var studentId = entry.StudentId!.Value;
            existing.TryGetValue(studentId, out var grade);

            if (entry.Score is null)
            {
                if (grade is not null)
                {
                    db.Grades.Remove(grade);
                }

                continue;
            }

            if (grade is null)
            {
                grade = new Grade { StudentId = studentId, ClassSubjectId = classSubjectId, Title = title };
                db.Grades.Add(grade);
            }

            grade.Score = entry.Score.Value;
            grade.MaxScore = maxScore;
            grade.Date = date;
        }

        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("student/{studentId:int}")]
    public async Task<ActionResult<List<StudentGradeDto>>> GetForStudent(int studentId, CancellationToken ct)
    {
        if (!await currentUser.CanViewStudentAsync(studentId, ct))
        {
            return Forbid();
        }

        return await db.GetStudentGradesAsync(studentId, ct);
    }
}
