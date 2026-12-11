using System.ComponentModel.DataAnnotations;

namespace SchoolManagement.Api.Dtos;

public record LoginRequest([Required, EmailAddress] string Email, [Required] string Password);

public record ChangePasswordRequest([Required] string CurrentPassword, [Required] string NewPassword);

public record UserDto(string Id, string FullName, string Email, string Role, int? ProfileId);

public record AuthResponse(string Token, DateTime ExpiresAt, UserDto User);
