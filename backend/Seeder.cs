namespace Kanban;

/// <summary>Seeds a demo board on first run so the app has something to show.</summary>
public static class Seeder
{
    public const string DemoBoardId = "demo";

    public static void Seed(KanbanDbContext db)
    {
        if (db.Boards.Any()) return;

        var board = new Board { Id = DemoBoardId, Name = "Product Roadmap" };

        var columns = new[]
        {
            ("Backlog", new[]
            {
                "Draft Q3 objectives",
                "Research competitor pricing",
                "Collect user interview notes",
            }),
            ("In Progress", new[]
            {
                "Realtime sync spike",
                "Design board UI",
            }),
            ("Review", new[]
            {
                "SignalR reconnection handling",
            }),
            ("Done", new[]
            {
                "Project scaffolding",
                "Choose tech stack",
            }),
        };

        for (var ci = 0; ci < columns.Length; ci++)
        {
            var (title, cards) = columns[ci];
            var column = new BoardColumn
            {
                Id = Guid.NewGuid().ToString("n"),
                BoardId = board.Id,
                Title = title,
                Position = ci,
            };
            for (var i = 0; i < cards.Length; i++)
            {
                column.Cards.Add(new Card
                {
                    Id = Guid.NewGuid().ToString("n"),
                    ColumnId = column.Id,
                    Title = cards[i],
                    Description = "",
                    Position = i,
                });
            }
            board.Columns.Add(column);
        }

        db.Boards.Add(board);
        db.SaveChanges();
    }
}
