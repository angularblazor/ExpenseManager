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
[Route("api/categories")]
public sealed class CategoriesController(ExpenseDbContext db) : ControllerBase
{
    private string OwnerId => User.FindFirstValue("oid") ?? User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException("The access token has no user object identifier.");

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CategoryResponse>>> List(CancellationToken cancellationToken)
    {
        var categories = await db.Categories.AsNoTracking().Where(c => c.IsSystem || c.OwnerObjectId == OwnerId).OrderBy(c => c.Name).ToListAsync(cancellationToken);
        return Ok(categories.Select(ToResponse).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<CategoryResponse>> Create(CategoryRequest request, CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        if (await db.Categories.AnyAsync(c => c.OwnerObjectId == OwnerId && c.Name.ToLower() == name.ToLower(), cancellationToken))
            return Conflict(new ProblemDetails { Title = "Category already exists" });
        var category = new Category { OwnerObjectId = OwnerId, Name = name, Color = request.Color };
        db.Categories.Add(category);
        await db.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(List), ToResponse(category));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<CategoryResponse>> Update(Guid id, CategoryRequest request, CancellationToken cancellationToken)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Id == id && !c.IsSystem && c.OwnerObjectId == OwnerId, cancellationToken);
        if (category is null) return NotFound();
        category.Name = request.Name.Trim();
        category.Color = request.Color;
        await db.SaveChangesAsync(cancellationToken);
        return Ok(ToResponse(category));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Id == id && !c.IsSystem && c.OwnerObjectId == OwnerId, cancellationToken);
        if (category is null) return NotFound();
        if (await db.Expenses.AnyAsync(e => e.OwnerObjectId == OwnerId && e.CategoryId == id, cancellationToken))
            return Conflict(new ProblemDetails { Title = "Category is in use", Detail = "Reassign or remove its expenses before deleting this category." });
        db.Categories.Remove(category);
        await db.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private static CategoryResponse ToResponse(Category category) => new(category.Id, category.Name, category.Color, category.IsSystem);
}
