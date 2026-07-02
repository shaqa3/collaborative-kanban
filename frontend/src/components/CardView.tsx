import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Card } from '../types';

interface CardViewProps {
  card: Card;
  onEdit: (card: Card) => void;
  overlay?: boolean;
}

export function CardView({ card, onEdit, overlay = false }: CardViewProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: card.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`card ${overlay ? 'card--overlay' : ''}`}
      {...attributes}
      {...listeners}
      onClick={() => onEdit(card)}
      role="button"
      tabIndex={0}
    >
      <span className="card__title">{card.title}</span>
      {card.description && (
        <span className="card__desc" aria-label="has description">
          {card.description}
        </span>
      )}
    </div>
  );
}
