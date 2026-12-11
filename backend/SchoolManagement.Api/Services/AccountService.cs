using Microsoft.AspNetCore.Identity;
using SchoolManagement.Api.Models;

namespace SchoolManagement.Api.Services;

public class AccountException(string message) : Exception(message);

public class AccountService(UserManager<ApplicationUser> users)
{
    public async Task<ApplicationUser> CreateAsync(string fullName, string email, string password, string role)
    {
        var user = new ApplicationUser { FullName = fullName, Email = email, UserName = email };
        Ensure(await users.CreateAsync(user, password));
        Ensure(await users.AddToRoleAsync(user, role));
        return user;
    }

    public async Task UpdateAsync(ApplicationUser user, string fullName, string email, string? newPassword)
    {
        user.FullName = fullName;
        user.Email = email;
        user.UserName = email;
        Ensure(await users.UpdateAsync(user));

        if (!string.IsNullOrEmpty(newPassword))
        {
            var token = await users.GeneratePasswordResetTokenAsync(user);
            Ensure(await users.ResetPasswordAsync(user, token, newPassword));
        }
    }

    public async Task DeleteAsync(ApplicationUser user) => Ensure(await users.DeleteAsync(user));

    public async Task ChangePasswordAsync(ApplicationUser user, string currentPassword, string newPassword) =>
        Ensure(await users.ChangePasswordAsync(user, currentPassword, newPassword));

    private static void Ensure(IdentityResult result)
    {
        if (!result.Succeeded)
        {
            throw new AccountException(string.Join(" ", result.Errors.Select(e => e.Description)));
        }
    }
}
