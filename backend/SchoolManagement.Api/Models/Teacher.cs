namespace SchoolManagement.Api.Models;

public class Teacher
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public ApplicationUser User { get; set; } = null!;
    public string? Phone { get; set; }
    public string? Specialization { get; set; }
    public DateOnly HireDate { get; set; }
    public ICollection<ClassSubject> ClassSubjects { get; set; } = [];
}
