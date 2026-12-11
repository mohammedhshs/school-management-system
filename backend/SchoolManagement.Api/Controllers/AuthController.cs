using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SchoolManagement.Api.Data;
using SchoolManagement.Api.Dtos;
using SchoolManagement.Api.Models;
using SchoolManagement.Api.Services;

namespace SchoolManagement.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(
    UserManager<ApplicationUser> users,
    SignInManager<ApplicationUser> signIn,
    TokenService tokens,
    AccountService accounts,
    AppDbContext db) : ControllerBase
{
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct)
    {
        var user = await users.FindByEmailAsync(request.Email);
        if (user is null)
        {
            return InvalidCredentials();
        }

        var result = await signIn.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);
        if (result.IsLockedOut)
        {
            return Problem(title: "Too many failed attempts. Try again in a few minutes.", statusCode: StatusCodes.Status429TooManyRequests);
        }

        if (!result.Succeeded)
        {
            return InvalidCredentials();
        }

        var dto = await ToDtoAsync(user, ct);
        var (token, expiresAt) = tokens.Create(user, dto.Role);
        return new AuthResponse(token, expiresAt, dto);
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<UserDto>> Me(CancellationToken ct)
    {
        var user = await users.FindByIdAsync(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
        return user is null ? Unauthorized() : await ToDtoAsync(user, ct);
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var user = await users.FindByIdAsync(User.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
        if (user is null)
        {
            return Unauthorized();
        }

        await accounts.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        return NoContent();
    }

    private ObjectResult InvalidCredentials() =>
        Problem(title: "Invalid email or password.", statusCode: StatusCodes.Status401Unauthorized);

    private async Task<UserDto> ToDtoAsync(ApplicationUser user, CancellationToken ct)
    {
        var role = (await users.GetRolesAsync(user)).First();
        int? profileId = role switch
        {
            Roles.Student => await db.Students.Where(s => s.UserId == user.Id).Select(s => (int?)s.Id).FirstOrDefaultAsync(ct),
            Roles.Teacher => await db.Teachers.Where(t => t.UserId == user.Id).Select(t => (int?)t.Id).FirstOrDefaultAsync(ct),
            _ => null
        };
        return new UserDto(user.Id, user.FullName, user.Email!, role, profileId);
    }
}
