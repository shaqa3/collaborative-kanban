import { useState, type Dispatch, type SetStateAction } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import type { Card, Column } from '../types';
import type { BoardActions } from '../hooks/useBoard';
import { ColumnView } from './ColumnView';
import { CardView } from './CardView';
import { AddColumn } from './AddColumn';

interface BoardProps {
  columns: Column[];
  setColumns: Dispatch<SetStateAction<Column[]>>;
  actions: BoardActions;
  onEditCard: (card: Card) => void;
}

export function Board({ columns, setColumns, actions, onEditCard }: BoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const columnIdOf = (id: string): string | undefined => {
    if (columns.some((c) => c.id === id)) return id;
    return columns.find((c) => c.cards.some((k) => k.id === id))?.id;
  };
  const findCard = (id: string): Card | undefined =>
    columns.flatMap((c) => c.cards).find((k) => k.id === id);

  const onDragStart = (e: DragStartEvent) => setActiveId(String(e.active.id));

  // Cross-column: relocate the card into the hovered column for live feedback.
  const onDragOver = (e: DragOverEvent) => {
    const activeIdStr = String(e.active.id);
    const overId = e.over ? String(e.over.id) : null;
    if (!overId) return;

    const from = columnIdOf(activeIdStr);
    const to = columnIdOf(overId);
    if (!from || !to || from === to) return;

    setColumns((prev) => {
      const fromCol = prev.find((c) => c.id === from);
      const toCol = prev.find((c) => c.id === to);
      const card = fromCol?.cards.find((k) => k.id === activeIdStr);
      if (!fromCol || !toCol || !card) return prev;

      const overIndex = toCol.cards.findIndex((k) => k.id === overId);
      const insertAt = overIndex >= 0 ? overIndex : toCol.cards.length;

      return prev.map((c) => {
        if (c.id === from) return { ...c, cards: c.cards.filter((k) => k.id !== activeIdStr) };
        if (c.id === to)
          return {
            ...c,
            cards: [
              ...c.cards.slice(0, insertAt),
              { ...card, columnId: to },
              ...c.cards.slice(insertAt),
            ],
          };
        return c;
      });
    });
  };

  // Finalize order within the destination column, then tell the server.
  const onDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const activeIdStr = String(e.active.id);
    const overId = e.over ? String(e.over.id) : null;
    const to = overId ? columnIdOf(overId) : columnIdOf(activeIdStr);
    if (!to) return;

    let committed: Column[] = columns;
    setColumns((prev) => {
      const col = prev.find((c) => c.id === to);
      if (!col) return prev;
      const oldIndex = col.cards.findIndex((k) => k.id === activeIdStr);
      let newIndex = overId ? col.cards.findIndex((k) => k.id === overId) : -1;
      if (newIndex === -1) newIndex = col.cards.length - 1;

      const next =
        oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex
          ? prev.map((c) =>
              c.id === to ? { ...c, cards: arrayMove(c.cards, oldIndex, newIndex) } : c,
            )
          : prev;
      committed = next;
      return next;
    });

    const finalIndex = committed
      .find((c) => c.id === to)
      ?.cards.findIndex((k) => k.id === activeIdStr);
    if (finalIndex !== undefined && finalIndex >= 0) {
      actions.moveCard(activeIdStr, to, finalIndex);
    }
  };

  const activeCard = activeId ? findCard(activeId) : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
    >
      <div className="board">
        {columns.map((column) => (
          <ColumnView
            key={column.id}
            column={column}
            onAddCard={actions.createCard}
            onEditCard={onEditCard}
          />
        ))}
        <AddColumn onAdd={actions.createColumn} />
      </div>

      <DragOverlay>
        {activeCard ? <CardView card={activeCard} onEdit={() => {}} overlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
