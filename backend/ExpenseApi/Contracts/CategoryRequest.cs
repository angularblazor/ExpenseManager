using System.ComponentModel.DataAnnotations;

namespace ExpenseApi.Contracts;

public sealed record CategoryRequest([property: Required, StringLength(80, MinimumLength = 1)] string Name, [property: RegularExpression("^#[0-9a-fA-F]{6}$")] string Color = "#635bff");
public sealed record CategoryResponse(Guid Id, string Name, string Color, bool IsSystem);
