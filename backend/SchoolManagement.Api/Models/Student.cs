namespace SchoolManagement.Api.Models;

public class Student
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public ApplicationUser User { get; set; } = null!;
    public DateOnly DateOfBirth { get; set; }
    public Gender Gender { get; set; }
    public string? Phone { get; set; }
    public string? GuardianName { get; set; }
    public string? GuardianPhone { get; set; }
    public string? Address { get; set; }
    public DateOnly EnrollmentDate { get; set; }
    public int? ClassRoomId { get; set; }
    public ClassRoom? ClassRoom { get; set; }
    public ICollection<AttendanceRecord> AttendanceRecords { get; set; } = [];
    public ICollection<Grade> Grades { get; set; } = [];
}
