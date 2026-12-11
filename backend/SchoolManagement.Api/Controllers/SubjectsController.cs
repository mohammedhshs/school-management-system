using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Data;
using SchoolManagement.Api.Dtos;
using SchoolManagement.Api.Models;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/subjects")]
[Authorize]
public class SubjectsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<SubjectDto>>> GetAll(CancellationToken ct) =>
        await db.Subjects.OrderBy(s => s.Name).Select(s => new SubjectDto(s.Id, s.Name, s.Code)).ToListAsync(ct);

    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<SubjectDto>> Create(SaveSubjectRequest request, CancellationToken ct)
    {
        var subject = new Subject { Name = request.Name, Code = request.Code.ToUpperInvariant() };
        db.Subjects.Add(subject);
        await db.SaveChangesAsync(ct);
        return Created($"/api/subjects/{subject.Id}", new SubjectDto(subject.Id, subject.Name, subject.Code));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Update(int id, SaveSubjectRequest request, CancellationToken ct)
    {
        var subject = await db.Subjects.FindAsync([id], ct);
        if (subject is null)
        {
            return NotFound();
        }

        subject.Name = request.Name;
        subject.Code = request.Code.ToUpperInvariant();
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var subject = await db.Subjects.FindAsync([id], ct);
        if (subject is null)
        {
            return NotFound();
        }

        db.Subjects.Remove(subject);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
