using System.ComponentModel.DataAnnotations;

namespace SchoolManagement.Api.Dtos;

public record TeacherDto(int Id, string FullName, string Email, string? Phone, string? Specialization, DateOnly HireDate);

public record CreateTeacherRequest(
    [Required, StringLength(100)] string FullName,
    [Required, EmailAddress] string Email,
    [Required] string Password,
    [StringLength(30)] string? Phone,
    [StringLength(100)] string? Specialization,
    [Required] DateOnly? HireDate);

public record UpdateTeacherRequest(
    [Required, StringLength(100)] string FullName,
    [Required, EmailAddress] string Email,
    string? NewPassword,
    [StringLength(30)] string? Phone,
    [StringLength(100)] string? Specialization,
    [Required] DateOnly? HireDate);
