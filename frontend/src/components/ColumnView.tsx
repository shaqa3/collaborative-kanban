import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Card, Column } from '../types';
import { CardView } from './CardView';
import { AddCard } from './AddCard';

interface ColumnViewProps {
  column: Column;
  onAddCard: (columnId: string, title: string) => void;
  onEditCard: (card: Card) => void;
}

export function ColumnView({ column, onAddCard, onEditCard }: ColumnViewProps) {
  // Makes the whole column (incl. empty space) a drop target for cross-column moves.
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  return (
    <section className="column">
      <header className="column__head">
        <h2 className="column__title">{column.title}</h2>
        <span className="column__count">{column.cards.length}</span>
      </header>

      <SortableContext
        items={column.cards.map((c) => c.id)}
        strategy={verticalListSortingStrategy}
      >
        <div ref={setNodeRef} className={`column__cards ${isOver ? 'is-over' : ''}`}>
          {column.cards.map((card) => (
            <CardView key={card.id} card={card} onEdit={onEditCard} />
          ))}
          {column.cards.length === 0 && <div className="column__empty">Drop cards here</div>}
        </div>
      </SortableContext>

      <AddCard onAdd={(title) => onAddCard(column.id, title)} />
    </section>
  );
}
