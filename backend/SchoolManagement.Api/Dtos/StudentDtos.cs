using System.ComponentModel.DataAnnotations;
using SchoolManagement.Api.Models;

namespace SchoolManagement.Api.Dtos;

public record StudentDto(
    int Id,
    string FullName,
    string Email,
    DateOnly DateOfBirth,
    Gender Gender,
    string? Phone,
    string? GuardianName,
    string? GuardianPhone,
    string? Address,
    DateOnly EnrollmentDate,
    int? ClassRoomId,
    string? ClassRoomName);

public record CreateStudentRequest(
    [Required, StringLength(100)] string FullName,
    [Required, EmailAddress] string Email,
    [Required] string Password,
    [Required] DateOnly? DateOfBirth,
    [Required] Gender? Gender,
    [StringLength(30)] string? Phone,
    [StringLength(100)] string? GuardianName,
    [StringLength(30)] string? GuardianPhone,
    [StringLength(250)] string? Address,
    [Required] DateOnly? EnrollmentDate,
    int? ClassRoomId);

public record UpdateStudentRequest(
    [Required, StringLength(100)] string FullName,
    [Required, EmailAddress] string Email,
    string? NewPassword,
    [Required] DateOnly? DateOfBirth,
    [Required] Gender? Gender,
    [StringLength(30)] string? Phone,
    [StringLength(100)] string? GuardianName,
    [StringLength(30)] string? GuardianPhone,
    [StringLength(250)] string? Address,
    [Required] DateOnly? EnrollmentDate,
    int? ClassRoomId);
