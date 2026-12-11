namespace SchoolManagement.Api.Models;

public class ClassRoom
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int GradeLevel { get; set; }
    public string AcademicYear { get; set; } = string.Empty;
    public int? HomeroomTeacherId { get; set; }
    public Teacher? HomeroomTeacher { get; set; }
    public ICollection<Student> Students { get; set; } = [];
    public ICollection<ClassSubject> ClassSubjects { get; set; } = [];
}
