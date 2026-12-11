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
[Route("api/students")]
[Authorize]
public class StudentsController(AppDbContext db, AccountService accounts, CurrentUser currentUser) : ControllerBase
{
    private const int MaxPageSize = 100;

    private static readonly Expression<Func<Student, StudentDto>> ToDto = s => new StudentDto(
        s.Id,
        s.User.FullName,
        s.User.Email!,
        s.DateOfBirth,
        s.Gender,
        s.Phone,
        s.GuardianName,
        s.GuardianPhone,
        s.Address,
        s.EnrollmentDate,
        s.ClassRoomId,
        s.ClassRoom == null ? null : s.ClassRoom.Name);

    [HttpGet]
    [Authorize(Roles = Roles.Staff)]
    public async Task<ActionResult<PagedResult<StudentDto>>> GetAll(
        string? search, int? classRoomId, int page = 1, int pageSize = 20, CancellationToken ct = default)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, MaxPageSize);

        var query = db.Students.AsQueryable();
        if (!currentUser.IsAdmin)
        {
            var classIds = currentUser.TeacherClassIds();
            query = query.Where(s => s.ClassRoomId != null && classIds.Contains(s.ClassRoomId.Value));
        }

        if (classRoomId is not null)
        {
            query = query.Where(s => s.ClassRoomId == classRoomId);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(s => s.User.FullName.Contains(term) || s.User.Email!.Contains(term));
        }

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderBy(s => s.User.FullName)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(ToDto)
            .ToListAsync(ct);

        return new PagedResult<StudentDto>(items, total, page, pageSize);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<StudentDto>> Get(int id, CancellationToken ct)
    {
        if (!await currentUser.CanViewStudentAsync(id, ct))
        {
            return Forbid();
        }

        var student = await db.Students.Where(s => s.Id == id).Select(ToDto).FirstOrDefaultAsync(ct);
        return student is null ? NotFound() : student;
    }

    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<StudentDto>> Create(CreateStudentRequest request, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        var user = await accounts.CreateAsync(request.FullName, request.Email, request.Password, Roles.Student);
        var student = new Student
        {
            UserId = user.Id,
            DateOfBirth = request.DateOfBirth!.Value,
            Gender = request.Gender!.Value,
            Phone = request.Phone,
            GuardianName = request.GuardianName,
            GuardianPhone = request.GuardianPhone,
            Address = request.Address,
            EnrollmentDate = request.EnrollmentDate!.Value,
            ClassRoomId = request.ClassRoomId
        };
        db.Students.Add(student);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);

        var dto = await db.Students.Where(s => s.Id == student.Id).Select(ToDto).FirstAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = student.Id }, dto);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<StudentDto>> Update(int id, UpdateStudentRequest request, CancellationToken ct)
    {
        var student = await db.Students.Include(s => s.User).FirstOrDefaultAsync(s => s.Id == id, ct);
        if (student is null)
        {
            return NotFound();
        }

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        student.DateOfBirth = request.DateOfBirth!.Value;
        student.Gender = request.Gender!.Value;
        student.Phone = request.Phone;
        student.GuardianName = request.GuardianName;
        student.GuardianPhone = request.GuardianPhone;
        student.Address = request.Address;
        student.EnrollmentDate = request.EnrollmentDate!.Value;
        student.ClassRoomId = request.ClassRoomId;
        await db.SaveChangesAsync(ct);

        await accounts.UpdateAsync(student.User, request.FullName, request.Email, request.NewPassword);
        await transaction.CommitAsync(ct);

        return await db.Students.Where(s => s.Id == id).Select(ToDto).FirstAsync(ct);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var student = await db.Students.Include(s => s.User).FirstOrDefaultAsync(s => s.Id == id, ct);
        if (student is null)
        {
            return NotFound();
        }

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        var user = student.User;
        db.Students.Remove(student);
        await db.SaveChangesAsync(ct);
        await accounts.DeleteAsync(user);
        await transaction.CommitAsync(ct);

        return NoContent();
    }
}
