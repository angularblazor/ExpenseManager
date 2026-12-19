using System.Security.Claims;
using ExpenseApi.Contracts;
using ExpenseApi.Data;
using ExpenseApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ExpenseApi.Controllers;

[ApiController]
[Authorize]
[Route("api/expenses")]
public sealed class ExpensesController(ExpenseDbContext db) : ControllerBase
{
    private string OwnerId => User.FindFirstValue("oid") ?? User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException("The access token has no user object identifier.");

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ExpenseResponse>>> List([FromQuery] int? year, [FromQuery] int? month, CancellationToken cancellationToken)
    {
        var query = db.Expenses.AsNoTracking().Where(e => e.OwnerObjectId == OwnerId);
        if (year.HasValue) query = query.Where(e => e.ExpenseDate.Year == year.Value);
        if (month.HasValue) query = query.Where(e => e.ExpenseDate.Month == month.Value);
        var rows = await query.Include(e => e.Category).OrderByDescending(e => e.ExpenseDate).ThenByDescending(e => e.CreatedAtUtc).ToListAsync(cancellationToken);
        return Ok(rows.Select(ToResponse).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ExpenseResponse>> Get(Guid id, CancellationToken cancellationToken)
    {
        var expense = await db.Expenses.AsNoTracking().Include(e => e.Category).FirstOrDefaultAsync(e => e.Id == id && e.OwnerObjectId == OwnerId, cancellationToken);
        return expense is null ? NotFound() : Ok(ToResponse(expense));
    }

    [HttpPost]
    public async Task<ActionResult<ExpenseResponse>> Create(ExpenseRequest request, CancellationToken cancellationToken)
    {
        var category = await FindCategory(request.CategoryId, cancellationToken);
        if (category is null) return BadRequest(new ProblemDetails { Title = "Invalid category", Detail = "Choose one of your categories or a built-in category." });
        var expense = new Expense { OwnerObjectId = OwnerId, Title = request.Title.Trim(), Amount = request.Amount, ExpenseDate = request.ExpenseDate, Note = request.Note?.Trim(), CategoryId = category.Id, Category = category };
        db.Expenses.Add(expense);
        await db.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = expense.Id }, ToResponse(expense));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ExpenseResponse>> Update(Guid id, ExpenseRequest request, CancellationToken cancellationToken)
    {
        var expense = await db.Expenses.FirstOrDefaultAsync(e => e.Id == id && e.OwnerObjectId == OwnerId, cancellationToken);
        if (expense is null) return NotFound();
        var category = await FindCategory(request.CategoryId, cancellationToken);
        if (category is null) return BadRequest(new ProblemDetails { Title = "Invalid category" });
        expense.Title = request.Title.Trim();
        expense.Amount = request.Amount;
        expense.ExpenseDate = request.ExpenseDate;
        expense.Note = request.Note?.Trim();
        expense.CategoryId = category.Id;
        expense.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        expense.Category = category;
        return Ok(ToResponse(expense));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        var expense = await db.Expenses.FirstOrDefaultAsync(e => e.Id == id && e.OwnerObjectId == OwnerId, cancellationToken);
        if (expense is null) return NotFound();
        db.Expenses.Remove(expense);
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private Task<Category?> FindCategory(Guid id, CancellationToken cancellationToken) => db.Categories.FirstOrDefaultAsync(c => c.Id == id && (c.IsSystem || c.OwnerObjectId == OwnerId), cancellationToken);
    private static ExpenseResponse ToResponse(Expense e) => new(e.Id, e.Title, e.Amount, e.ExpenseDate, e.Note, e.CategoryId, e.Category?.Name ?? "Unknown", e.Category?.Color ?? "#9ba0ad");
}
