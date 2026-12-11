using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Data;
using SchoolManagement.Api.Dtos;
using SchoolManagement.Api.Models;
using SchoolManagement.Api.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/classrooms")]
[Authorize]
public class ClassRoomsController(AppDbContext db, CurrentUser currentUser) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<ClassRoomDto>>> GetAll(CancellationToken ct)
    {
        var query = db.ClassRooms.AsQueryable();
        if (currentUser.IsTeacher)
        {
            var classIds = currentUser.TeacherClassIds();
            query = query.Where(c => classIds.Contains(c.Id));
        }
        else if (currentUser.IsStudent)
        {
            var userId = currentUser.Id;
            query = query.Where(c => c.Students.Any(s => s.UserId == userId));
        }

        return await query
            .OrderBy(c => c.GradeLevel)
            .ThenBy(c => c.Name)
            .Select(c => new ClassRoomDto(
                c.Id,
                c.Name,
                c.GradeLevel,
                c.AcademicYear,
                c.HomeroomTeacherId,
                c.HomeroomTeacher == null ? null : c.HomeroomTeacher.User.FullName,
                c.Students.Count))
            .ToListAsync(ct);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Create(SaveClassRoomRequest request, CancellationToken ct)
    {
        var classRoom = new ClassRoom();
        Apply(classRoom, request);
        db.ClassRooms.Add(classRoom);
        await db.SaveChangesAsync(ct);
        return Created($"/api/classrooms/{classRoom.Id}", new { classRoom.Id });
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Update(int id, SaveClassRoomRequest request, CancellationToken ct)
    {
        var classRoom = await db.ClassRooms.FindAsync([id], ct);
        if (classRoom is null)
        {
            return NotFound();
        }

        Apply(classRoom, request);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var classRoom = await db.ClassRooms.FindAsync([id], ct);
        if (classRoom is null)
        {
            return NotFound();
        }

        db.ClassRooms.Remove(classRoom);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static void Apply(ClassRoom classRoom, SaveClassRoomRequest request)
    {
        classRoom.Name = request.Name;
        classRoom.GradeLevel = request.GradeLevel;
        classRoom.AcademicYear = request.AcademicYear;
        classRoom.HomeroomTeacherId = request.HomeroomTeacherId;
    }
}
