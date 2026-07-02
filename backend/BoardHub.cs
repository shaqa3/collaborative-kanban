using Microsoft.AspNetCore.SignalR;

namespace Kanban;

/// <summary>
/// Realtime board channel. Clients join a board group, then invoke mutation
/// methods; the server persists and broadcasts authoritative patches to the
/// whole group so every connected client converges — including the caller,
/// which reconciles its optimistic update against the echo.
/// </summary>
public class BoardHub : Hub
{
    private readonly BoardService _svc;

    public BoardHub(BoardService svc) => _svc = svc;

    public async Task JoinBoard(string boardId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, boardId);
        var board = await _svc.GetBoardAsync(boardId);
        if (board is not null)
            await Clients.Caller.SendAsync("boardState", board);
    }

    public async Task CreateCard(string boardId, string columnId, string title)
    {
        var column = await _svc.CreateCardAsync(columnId, title);
        if (column is not null)
            await Clients.Group(boardId).SendAsync("columnsPatched", new[] { column });
    }

    public async Task EditCard(string boardId, string cardId, string title, string description)
    {
        var card = await _svc.EditCardAsync(cardId, title, description);
        if (card is not null)
            await Clients.Group(boardId).SendAsync("cardPatched", card);
    }

    public async Task DeleteCard(string boardId, string cardId)
    {
        var columns = await _svc.DeleteCardAsync(cardId);
        if (columns.Count > 0)
            await Clients.Group(boardId).SendAsync("columnsPatched", columns);
    }

    public async Task MoveCard(string boardId, string cardId, string toColumnId, int toIndex)
    {
        var columns = await _svc.MoveCardAsync(cardId, toColumnId, toIndex);
        if (columns.Count > 0)
            await Clients.Group(boardId).SendAsync("columnsPatched", columns);
    }

    public async Task CreateColumn(string boardId, string title)
    {
        var column = await _svc.CreateColumnAsync(boardId, title);
        if (column is not null)
            await Clients.Group(boardId).SendAsync("columnsPatched", new[] { column });
    }
}
