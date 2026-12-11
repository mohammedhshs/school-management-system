using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Data;
using SchoolManagement.Api.Dtos;
using SchoolManagement.Api.Models;
using SchoolManagement.Api.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/class-subjects")]
[Authorize]
public class ClassSubjectsController(AppDbContext db, CurrentUser currentUser) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<ClassSubjectDto>>> GetAll(int? classRoomId, CancellationToken ct)
    {
        var query = db.ClassSubjects.AsQueryable();
        var userId = currentUser.Id;
        if (currentUser.IsTeacher)
        {
            query = query.Where(cs => cs.Teacher.UserId == userId);
        }
        else if (currentUser.IsStudent)
        {
            query = query.Where(cs => cs.ClassRoom.Students.Any(s => s.UserId == userId));
        }

        if (classRoomId is not null)
        {
            query = query.Where(cs => cs.ClassRoomId == classRoomId);
        }

        return await query
            .OrderBy(cs => cs.ClassRoom.Name)
            .ThenBy(cs => cs.Subject.Name)
            .Select(cs => new ClassSubjectDto(
                cs.Id,
                cs.ClassRoomId,
                cs.ClassRoom.Name,
                cs.SubjectId,
                cs.Subject.Name,
                cs.TeacherId,
                cs.Teacher.User.FullName))
            .ToListAsync(ct);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Create(SaveClassSubjectRequest request, CancellationToken ct)
    {
        var classSubject = new ClassSubject
        {
            ClassRoomId = request.ClassRoomId!.Value,
            SubjectId = request.SubjectId!.Value,
            TeacherId = request.TeacherId!.Value
        };
        db.ClassSubjects.Add(classSubject);
        await db.SaveChangesAsync(ct);
        return Created($"/api/class-subjects/{classSubject.Id}", new { classSubject.Id });
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Update(int id, SaveClassSubjectRequest request, CancellationToken ct)
    {
        var classSubject = await db.ClassSubjects.FindAsync([id], ct);
        if (classSubject is null)
        {
            return NotFound();
        }

        classSubject.ClassRoomId = request.ClassRoomId!.Value;
        classSubject.SubjectId = request.SubjectId!.Value;
        classSubject.TeacherId = request.TeacherId!.Value;
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var classSubject = await db.ClassSubjects.FindAsync([id], ct);
        if (classSubject is null)
        {
            return NotFound();
        }

        db.ClassSubjects.Remove(classSubject);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
