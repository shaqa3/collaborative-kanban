using System.Text.Json;
using Kanban;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<KanbanDbContext>(o => o.UseSqlite("Data Source=kanban.db"));
builder.Services.AddScoped<BoardService>();

builder.Services.AddSignalR()
    .AddJsonProtocol(o => o.PayloadSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase);
builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase);

const string CorsPolicy = "frontend";
builder.Services.AddCors(options =>
    options.AddPolicy(CorsPolicy, policy => policy
        .WithOrigins("http://localhost:5173", "http://localhost:4173")
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials()));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<KanbanDbContext>();
    db.Database.EnsureCreated();
    Seeder.Seed(db);
}

app.UseCors(CorsPolicy);

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));
app.MapGet("/api/boards", (BoardService svc) => svc.ListBoardsAsync());
app.MapGet("/api/boards/{id}", async (string id, BoardService svc) =>
    await svc.GetBoardAsync(id) is { } board ? Results.Ok(board) : Results.NotFound());
app.MapHub<BoardHub>("/hubs/board");

app.Run();
