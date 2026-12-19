using ExpenseApi.Models;

namespace ExpenseApi.Data;

public static class CommonCategories
{
    private static readonly (string Name, string Color)[] Values =
    [
        ("Housing", "#635bff"), ("Utilities", "#25b7a5"), ("Groceries", "#ff9d55"),
        ("Transportation", "#ed6a8a"), ("Healthcare", "#4b9cf5"), ("Dining", "#a786e8"),
        ("Entertainment", "#f4c44e"), ("Shopping", "#79bd75"), ("Education", "#8c9aaa"),
        ("Travel", "#e77da8"), ("Insurance", "#63a8b7"), ("Personal Care", "#b58860"),
        ("Subscriptions", "#7275bd"), ("Other", "#9ba0ad")
    ];

    public static Category[] All { get; } = Values.Select((item, index) => new Category
    {
        Id = Guid.Parse($"00000000-0000-0000-0000-{index + 1:000000000000}"),
        Name = item.Name,
        Color = item.Color,
        IsSystem = true,
        OwnerObjectId = null
    }).ToArray();
}
