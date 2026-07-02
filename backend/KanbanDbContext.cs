using Microsoft.EntityFrameworkCore;

namespace Kanban;

public class KanbanDbContext : DbContext
{
    public KanbanDbContext(DbContextOptions<KanbanDbContext> options) : base(options) { }

    public DbSet<Board> Boards => Set<Board>();
    public DbSet<BoardColumn> Columns => Set<BoardColumn>();
    public DbSet<Card> Cards => Set<Card>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Board>().HasKey(x => x.Id);

        b.Entity<BoardColumn>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.BoardId, x.Position });
            e.HasOne<Board>()
                .WithMany(x => x.Columns)
                .HasForeignKey(x => x.BoardId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Card>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.ColumnId, x.Position });
            e.HasOne<BoardColumn>()
                .WithMany(x => x.Cards)
                .HasForeignKey(x => x.ColumnId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
