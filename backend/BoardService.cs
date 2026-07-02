using Microsoft.EntityFrameworkCore;

namespace Kanban;

/// <summary>
/// All board mutations funnel through here. Every method persists to SQLite and
/// returns the authoritative post-change DTOs, which the hub broadcasts so all
/// clients (including the optimistic originator) converge on server truth.
/// </summary>
public class BoardService
{
    private readonly KanbanDbContext _db;

    public BoardService(KanbanDbContext db) => _db = db;

    private static string NewId() => Guid.NewGuid().ToString("n");

    public async Task<BoardDto?> GetBoardAsync(string boardId)
    {
        var board = await _db.Boards
            .Include(b => b.Columns).ThenInclude(c => c.Cards)
            .FirstOrDefaultAsync(b => b.Id == boardId);
        return board?.ToDto();
    }

    public async Task<IReadOnlyList<BoardSummaryDto>> ListBoardsAsync() =>
        await _db.Boards
            .OrderBy(b => b.Name)
            .Select(b => new BoardSummaryDto(b.Id, b.Name))
            .ToListAsync();

    public async Task<ColumnDto?> CreateCardAsync(string columnId, string title)
    {
        var column = await _db.Columns.FirstOrDefaultAsync(c => c.Id == columnId);
        if (column is null) return null;

        var count = await _db.Cards.CountAsync(c => c.ColumnId == columnId);
        _db.Cards.Add(new Card
        {
            Id = NewId(),
            ColumnId = columnId,
            Title = title.Trim(),
            Description = "",
            Position = count,
        });
        await _db.SaveChangesAsync();
        return await LoadColumnAsync(columnId);
    }

    public async Task<CardDto?> EditCardAsync(string cardId, string title, string description)
    {
        var card = await _db.Cards.FirstOrDefaultAsync(c => c.Id == cardId);
        if (card is null) return null;

        card.Title = title.Trim();
        card.Description = description.Trim();
        await _db.SaveChangesAsync();
        return card.ToDto();
    }

    /// <summary>Returns the affected column(s) after removing the card.</summary>
    public async Task<IReadOnlyList<ColumnDto>> DeleteCardAsync(string cardId)
    {
        var card = await _db.Cards.FirstOrDefaultAsync(c => c.Id == cardId);
        if (card is null) return Array.Empty<ColumnDto>();

        var columnId = card.ColumnId;
        _db.Cards.Remove(card);
        await _db.SaveChangesAsync();
        await ReindexAsync(columnId);
        await _db.SaveChangesAsync();

        var dto = await LoadColumnAsync(columnId);
        return dto is null ? Array.Empty<ColumnDto>() : new[] { dto };
    }

    /// <summary>
    /// Moves a card to <paramref name="toColumnId"/> at <paramref name="toIndex"/>,
    /// reindexing both source and destination. Returns the affected columns.
    /// </summary>
    public async Task<IReadOnlyList<ColumnDto>> MoveCardAsync(
        string cardId, string toColumnId, int toIndex)
    {
        var card = await _db.Cards.FirstOrDefaultAsync(c => c.Id == cardId);
        if (card is null) return Array.Empty<ColumnDto>();
        if (!await _db.Columns.AnyAsync(c => c.Id == toColumnId)) return Array.Empty<ColumnDto>();

        var fromColumnId = card.ColumnId;

        // Destination order, excluding the moving card, then insert at target slot.
        var target = await _db.Cards
            .Where(c => c.ColumnId == toColumnId && c.Id != cardId)
            .OrderBy(c => c.Position)
            .ToListAsync();

        var idx = Math.Clamp(toIndex, 0, target.Count);
        target.Insert(idx, card);
        card.ColumnId = toColumnId;
        for (var i = 0; i < target.Count; i++) target[i].Position = i;

        // Persist the move first so the source-column reindex query below no
        // longer sees the card in its old column (EF would otherwise return the
        // still-tracked card and hand it a slot, breaking contiguity).
        await _db.SaveChangesAsync();

        if (fromColumnId != toColumnId)
        {
            await ReindexAsync(fromColumnId);
            await _db.SaveChangesAsync();
        }

        var affected = new List<ColumnDto>();
        var toDto = await LoadColumnAsync(toColumnId);
        if (toDto is not null) affected.Add(toDto);
        if (fromColumnId != toColumnId)
        {
            var fromDto = await LoadColumnAsync(fromColumnId);
            if (fromDto is not null) affected.Add(fromDto);
        }
        return affected;
    }

    public async Task<ColumnDto?> CreateColumnAsync(string boardId, string title)
    {
        if (!await _db.Boards.AnyAsync(b => b.Id == boardId)) return null;

        var count = await _db.Columns.CountAsync(c => c.BoardId == boardId);
        var column = new BoardColumn
        {
            Id = NewId(),
            BoardId = boardId,
            Title = title.Trim(),
            Position = count,
        };
        _db.Columns.Add(column);
        await _db.SaveChangesAsync();
        return column.ToDto();
    }

    // Reassign contiguous positions 0..n-1 by current order.
    private async Task ReindexAsync(string columnId)
    {
        var cards = await _db.Cards
            .Where(c => c.ColumnId == columnId)
            .OrderBy(c => c.Position)
            .ToListAsync();
        for (var i = 0; i < cards.Count; i++) cards[i].Position = i;
    }

    private async Task<ColumnDto?> LoadColumnAsync(string columnId)
    {
        var column = await _db.Columns
            .Include(c => c.Cards)
            .FirstOrDefaultAsync(c => c.Id == columnId);
        return column?.ToDto();
    }
}
