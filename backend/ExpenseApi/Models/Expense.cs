namespace ExpenseApi.Models;

public sealed class Expense
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string OwnerObjectId { get; set; }
    public required string Title { get; set; }
    public decimal Amount { get; set; }
    public DateOnly ExpenseDate { get; set; }
    public string? Note { get; set; }
    public Guid CategoryId { get; set; }
    public Category? Category { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}
