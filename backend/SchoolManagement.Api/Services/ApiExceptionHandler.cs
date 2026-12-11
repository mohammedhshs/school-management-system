using Microsoft.AspNetCore.Diagnostics;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace SchoolManagement.Api.Services;

public class ApiExceptionHandler(IProblemDetailsService problemDetails, ILogger<ApiExceptionHandler> logger) : IExceptionHandler
{
    private const int UniqueIndexViolation = 2601;
    private const int UniqueConstraintViolation = 2627;
    private const int ForeignKeyOrCheckViolation = 547;

    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        var (status, title) = exception switch
        {
            AccountException e => (StatusCodes.Status400BadRequest, e.Message),
            DbUpdateException { InnerException: SqlException { Number: UniqueIndexViolation or UniqueConstraintViolation } } =>
                (StatusCodes.Status409Conflict, "A record with the same details already exists."),
            DbUpdateException { InnerException: SqlException { Number: ForeignKeyOrCheckViolation } } =>
                (StatusCodes.Status409Conflict, "This record is linked to other data, so it can't be changed or deleted."),
            _ => (StatusCodes.Status500InternalServerError, "Something went wrong.")
        };

        if (status == StatusCodes.Status500InternalServerError)
        {
            logger.LogError(exception, "Unhandled exception for {Path}", context.Request.Path);
        }

        context.Response.StatusCode = status;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            ProblemDetails = { Status = status, Title = title }
        });
    }
}
