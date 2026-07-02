import { useCallback, useEffect, useRef, useState } from 'react';
import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
} from '@microsoft/signalr';
import { BOARD_ID, HUB_URL } from '../config';
import type { Card, Column, ConnectionState } from '../types';

const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position;

const sortColumn = (c: Column): Column => ({
  ...c,
  cards: [...c.cards].sort(byPosition),
});

/** Replace patched columns by id (adding any new ones), keep board order. */
function mergeColumns(prev: Column[], patched: Column[]): Column[] {
  const map = new Map(prev.map((c) => [c.id, c]));
  for (const col of patched) map.set(col.id, sortColumn(col));
  return [...map.values()].sort(byPosition);
}

export interface BoardActions {
  moveCard: (cardId: string, toColumnId: string, toIndex: number) => void;
  createCard: (columnId: string, title: string) => void;
  editCard: (cardId: string, title: string, description: string) => void;
  deleteCard: (cardId: string) => void;
  createColumn: (title: string) => void;
}

export function useBoard() {
  const [name, setName] = useState('');
  const [columns, setColumns] = useState<Column[]>([]);
  const [connection, setConnection] = useState<ConnectionState>('connecting');
  const connRef = useRef<HubConnection | null>(null);

  useEffect(() => {
    const conn = new HubConnectionBuilder()
      .withUrl(HUB_URL)
      .withAutomaticReconnect([0, 1000, 2000, 5000, 10000])
      .configureLogging(LogLevel.Warning)
      .build();
    connRef.current = conn;

    conn.on('boardState', (board: { id: string; name: string; columns: Column[] }) => {
      setName(board.name);
      setColumns(board.columns.map(sortColumn).sort(byPosition));
    });

    conn.on('columnsPatched', (patched: Column[]) => {
      setColumns((prev) => mergeColumns(prev, patched));
    });

    conn.on('cardPatched', (card: Card) => {
      setColumns((prev) =>
        prev.map((c) => ({
          ...c,
          cards: c.cards.map((k) =>
            k.id === card.id
              ? { ...k, title: card.title, description: card.description }
              : k,
          ),
        })),
      );
    });

    const join = () => void conn.invoke('JoinBoard', BOARD_ID).catch(() => {});
    conn.onreconnecting(() => setConnection('reconnecting'));
    conn.onreconnected(() => {
      setConnection('connected');
      join(); // group membership is lost across reconnects — rejoin + resync
    });
    conn.onclose(() => setConnection('disconnected'));

    let cancelled = false;
    conn
      .start()
      .then(() => {
        if (cancelled) return;
        setConnection('connected');
        join();
      })
      .catch(() => !cancelled && setConnection('disconnected'));

    return () => {
      cancelled = true;
      conn.off('boardState');
      conn.off('columnsPatched');
      conn.off('cardPatched');
      if (conn.state !== HubConnectionState.Disconnected) void conn.stop();
    };
  }, []);

  const invoke = useCallback((method: string, ...args: unknown[]) => {
    const conn = connRef.current;
    if (conn?.state === HubConnectionState.Connected) {
      void conn.invoke(method, ...args).catch(() => {});
    }
  }, []);

  // The drag handlers reorder `columns` locally for instant feedback; this just
  // tells the server, whose authoritative echo reconciles positions.
  const moveCard = useCallback(
    (cardId: string, toColumnId: string, toIndex: number) =>
      invoke('MoveCard', BOARD_ID, cardId, toColumnId, toIndex),
    [invoke],
  );

  const createCard = useCallback(
    (columnId: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      // Optimistic temp card; the column echo replaces it wholesale.
      setColumns((prev) =>
        prev.map((c) =>
          c.id === columnId
            ? {
                ...c,
                cards: [
                  ...c.cards,
                  {
                    id: `temp-${c.cards.length}-${clean}`,
                    columnId,
                    title: clean,
                    description: '',
                    position: c.cards.length,
                  },
                ],
              }
            : c,
        ),
      );
      invoke('CreateCard', BOARD_ID, columnId, clean);
    },
    [invoke],
  );

  const editCard = useCallback(
    (cardId: string, title: string, description: string) => {
      setColumns((prev) =>
        prev.map((c) => ({
          ...c,
          cards: c.cards.map((k) =>
            k.id === cardId ? { ...k, title: title.trim(), description: description.trim() } : k,
          ),
        })),
      );
      invoke('EditCard', BOARD_ID, cardId, title, description);
    },
    [invoke],
  );

  const deleteCard = useCallback(
    (cardId: string) => {
      setColumns((prev) =>
        prev.map((c) => ({ ...c, cards: c.cards.filter((k) => k.id !== cardId) })),
      );
      invoke('DeleteCard', BOARD_ID, cardId);
    },
    [invoke],
  );

  const createColumn = useCallback(
    (title: string) => {
      const clean = title.trim();
      if (clean) invoke('CreateColumn', BOARD_ID, clean);
    },
    [invoke],
  );

  const actions: BoardActions = { moveCard, createCard, editCard, deleteCard, createColumn };
  return { name, columns, setColumns, connection, actions };
}
