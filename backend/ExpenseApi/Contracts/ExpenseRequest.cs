using System.ComponentModel.DataAnnotations;

namespace ExpenseApi.Contracts;

public sealed record ExpenseRequest(
    [property: Required, StringLength(160, MinimumLength = 1)] string Title,
    [property: Range(typeof(decimal), "0.01", "9999999999.99")] decimal Amount,
    DateOnly ExpenseDate,
    Guid CategoryId,
    [property: StringLength(500)] string? Note);

public sealed record ExpenseResponse(Guid Id, string Title, decimal Amount, DateOnly ExpenseDate, string? Note, Guid CategoryId, string CategoryName, string CategoryColor);
