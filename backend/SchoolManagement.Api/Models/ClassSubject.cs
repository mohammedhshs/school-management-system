namespace SchoolManagement.Api.Models;

// A subject taught to a class by a specific teacher.
public class ClassSubject
{
    public int Id { get; set; }
    public int ClassRoomId { get; set; }
    public ClassRoom ClassRoom { get; set; } = null!;
    public int SubjectId { get; set; }
    public Subject Subject { get; set; } = null!;
    public int TeacherId { get; set; }
    public Teacher Teacher { get; set; } = null!;
    public ICollection<Grade> Grades { get; set; } = [];
}
