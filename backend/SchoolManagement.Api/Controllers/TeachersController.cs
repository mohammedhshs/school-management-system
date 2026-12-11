using System.Linq.Expressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Data;
using SchoolManagement.Api.Dtos;
using SchoolManagement.Api.Models;
using SchoolManagement.Api.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/teachers")]
[Authorize(Roles = Roles.Admin)]
public class TeachersController(AppDbContext db, AccountService accounts) : ControllerBase
{
    private static readonly Expression<Func<Teacher, TeacherDto>> ToDto = t => new TeacherDto(
        t.Id,
        t.User.FullName,
        t.User.Email!,
        t.Phone,
        t.Specialization,
        t.HireDate);

    [HttpGet]
    public async Task<ActionResult<List<TeacherDto>>> GetAll(CancellationToken ct) =>
        await db.Teachers.OrderBy(t => t.User.FullName).Select(ToDto).ToListAsync(ct);

    [HttpPost]
    public async Task<ActionResult<TeacherDto>> Create(CreateTeacherRequest request, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        var user = await accounts.CreateAsync(request.FullName, request.Email, request.Password, Roles.Teacher);
        var teacher = new Teacher
        {
            UserId = user.Id,
            Phone = request.Phone,
            Specialization = request.Specialization,
            HireDate = request.HireDate!.Value
        };
        db.Teachers.Add(teacher);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);

        var dto = await db.Teachers.Where(t => t.Id == teacher.Id).Select(ToDto).FirstAsync(ct);
        return Created($"/api/teachers/{teacher.Id}", dto);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<TeacherDto>> Update(int id, UpdateTeacherRequest request, CancellationToken ct)
    {
        var teacher = await db.Teachers.Include(t => t.User).FirstOrDefaultAsync(t => t.Id == id, ct);
        if (teacher is null)
        {
            return NotFound();
        }

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        teacher.Phone = request.Phone;
        teacher.Specialization = request.Specialization;
        teacher.HireDate = request.HireDate!.Value;
        await db.SaveChangesAsync(ct);

        await accounts.UpdateAsync(teacher.User, request.FullName, request.Email, request.NewPassword);
        await transaction.CommitAsync(ct);

        return await db.Teachers.Where(t => t.Id == id).Select(ToDto).FirstAsync(ct);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var teacher = await db.Teachers.Include(t => t.User).FirstOrDefaultAsync(t => t.Id == id, ct);
        if (teacher is null)
        {
            return NotFound();
        }

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        var user = teacher.User;
        db.Teachers.Remove(teacher);
        await db.SaveChangesAsync(ct);
        await accounts.DeleteAsync(user);
        await transaction.CommitAsync(ct);

        return NoContent();
    }
}
