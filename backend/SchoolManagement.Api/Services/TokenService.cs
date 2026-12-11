using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using SchoolManagement.Api.Models;

namespace SchoolManagement.Api.Services;

public class TokenService(JwtOptions options)
{
    public (string Token, DateTime ExpiresAt) Create(ApplicationUser user, string role)
    {
        var expiresAt = DateTime.UtcNow.AddHours(options.ExpiryHours);
        Claim[] claims =
        [
            new(JwtRegisteredClaimNames.Sub, user.Id),
            new(JwtRegisteredClaimNames.Name, user.FullName),
            new("role", role)
        ];
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(options.Key));
        var token = new JwtSecurityToken(
            options.Issuer,
            options.Audience,
            claims,
            expires: expiresAt,
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }
}
