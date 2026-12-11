namespace SchoolManagement.Api.Models;

public class Grade
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public Student Student { get; set; } = null!;
    public int ClassSubjectId { get; set; }
    public ClassSubject ClassSubject { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public decimal Score { get; set; }
    public decimal MaxScore { get; set; }
    public DateOnly Date { get; set; }
}
