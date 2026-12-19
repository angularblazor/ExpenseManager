using System.Security.Claims;
using ExpenseApi.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ExpenseApi.Controllers;

[ApiController]
[Authorize]
[Route("api/analytics")]
public sealed class AnalyticsController(ExpenseDbContext db) : ControllerBase
{
    private string OwnerId => User.FindFirstValue("oid") ?? User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException("The access token has no user object identifier.");

    [HttpGet("monthly")]
    public async Task<ActionResult<MonthlyAnalyticsResponse>> Monthly([FromQuery] int year, [FromQuery] int month, CancellationToken cancellationToken)
    {
        if (year is < 2000 or > 9999 || month is < 1 or > 12) return BadRequest("Provide a valid year and month (1–12).");
        var start = new DateOnly(year, month, 1);
        var end = start.AddMonths(1);
        var expenses = await db.Expenses.AsNoTracking().Where(e => e.OwnerObjectId == OwnerId && e.ExpenseDate >= start && e.ExpenseDate < end)
            .Select(e => new { e.Amount, e.CategoryId, Category = e.Category!.Name, Color = e.Category.Color, e.ExpenseDate })
            .ToListAsync(cancellationToken);
        var breakdown = expenses.GroupBy(e => new { e.CategoryId, e.Category, e.Color })
            .Select(group => new CategoryTotal(group.Key.CategoryId, group.Key.Category, group.Key.Color, group.Sum(e => e.Amount), group.Count()))
            .OrderByDescending(item => item.Amount).ToList();
        return Ok(new MonthlyAnalyticsResponse(year, month, expenses.Sum(e => e.Amount), expenses.Count, breakdown,
            expenses.GroupBy(e => e.ExpenseDate.Day).OrderBy(g => g.Key).Select(g => new DailyTotal(g.Key, g.Sum(e => e.Amount))).ToList()));
    }
}

public sealed record MonthlyAnalyticsResponse(int Year, int Month, decimal Total, int TransactionCount, IReadOnlyList<CategoryTotal> Categories, IReadOnlyList<DailyTotal> DailyTotals);
public sealed record CategoryTotal(Guid CategoryId, string Name, string Color, decimal Amount, int Count);
public sealed record DailyTotal(int Day, decimal Amount);
