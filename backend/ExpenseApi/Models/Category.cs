namespace ExpenseApi.Models;

public sealed class Category
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string? OwnerObjectId { get; set; }
    public required string Name { get; set; }
    public string Color { get; set; } = "#635bff";
    public bool IsSystem { get; set; }
    public ICollection<Expense> Expenses { get; set; } = [];
}
