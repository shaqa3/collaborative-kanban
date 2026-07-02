namespace Kanban;

// ---- Entities (persisted via EF Core) ----

public class Board
{
    public string Id { get; set; } = default!;
    public string Name { get; set; } = default!;
    public List<BoardColumn> Columns { get; set; } = new();
}

public class BoardColumn
{
    public string Id { get; set; } = default!;
    public string BoardId { get; set; } = default!;
    public string Title { get; set; } = default!;
    public int Position { get; set; }
    public List<Card> Cards { get; set; } = new();
}

public class Card
{
    public string Id { get; set; } = default!;
    public string ColumnId { get; set; } = default!;
    public string Title { get; set; } = default!;
    public string Description { get; set; } = "";
    public int Position { get; set; }
}

// ---- DTOs (wire format) ----

public record CardDto(string Id, string ColumnId, string Title, string Description, int Position);
public record ColumnDto(string Id, string Title, int Position, IReadOnlyList<CardDto> Cards);
public record BoardDto(string Id, string Name, IReadOnlyList<ColumnDto> Columns);
public record BoardSummaryDto(string Id, string Name);

public static class Mapping
{
    public static CardDto ToDto(this Card c) =>
        new(c.Id, c.ColumnId, c.Title, c.Description, c.Position);

    public static ColumnDto ToDto(this BoardColumn col) =>
        new(col.Id, col.Title, col.Position,
            col.Cards.OrderBy(c => c.Position).Select(c => c.ToDto()).ToList());

    public static BoardDto ToDto(this Board b) =>
        new(b.Id, b.Name,
            b.Columns.OrderBy(c => c.Position).Select(c => c.ToDto()).ToList());
}
