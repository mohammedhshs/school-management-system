using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Data;
using SchoolManagement.Api.Models;

namespace SchoolManagement.Api.Services;

// Answers "what may the signed-in user touch?" for the ownership rules roles alone can't express.
public class CurrentUser(IHttpContextAccessor accessor, AppDbContext db)
{
    private ClaimsPrincipal Principal => accessor.HttpContext!.User;

    public string Id => Principal.FindFirstValue(JwtRegisteredClaimNames.Sub)!;
    public bool IsAdmin => Principal.IsInRole(Roles.Admin);
    public bool IsTeacher => Principal.IsInRole(Roles.Teacher);
    public bool IsStudent => Principal.IsInRole(Roles.Student);

    public IQueryable<int> TeacherClassIds()
    {
        var userId = Id;
        return db.ClassSubjects.Where(cs => cs.Teacher.UserId == userId).Select(cs => cs.ClassRoomId)
            .Union(db.ClassRooms.Where(c => c.HomeroomTeacher!.UserId == userId).Select(c => c.Id));
    }

    public async Task<bool> CanManageClassAsync(int classRoomId, CancellationToken ct) =>
        IsAdmin || (IsTeacher && await TeacherClassIds().ContainsAsync(classRoomId, ct));

    public async Task<bool> CanManageClassSubjectAsync(int classSubjectId, CancellationToken ct)
    {
        var userId = Id;
        return IsAdmin || (IsTeacher && await db.ClassSubjects.AnyAsync(cs => cs.Id == classSubjectId && cs.Teacher.UserId == userId, ct));
    }

    public async Task<bool> CanViewStudentAsync(int studentId, CancellationToken ct)
    {
        if (IsAdmin)
        {
            return true;
        }

        var userId = Id;
        if (IsStudent)
        {
            return await db.Students.AnyAsync(s => s.Id == studentId && s.UserId == userId, ct);
        }

        var classIds = TeacherClassIds();
        return await db.Students.AnyAsync(
            s => s.Id == studentId && s.ClassRoomId != null && classIds.Contains(s.ClassRoomId.Value), ct);
    }
}
