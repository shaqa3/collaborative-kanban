import { useState } from 'react';
import type { Card } from '../types';

interface CardEditorProps {
  card: Card;
  onSave: (title: string, description: string) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function CardEditor({ card, onSave, onDelete, onClose }: CardEditorProps) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);

  const save = () => {
    if (!title.trim()) return;
    onSave(title, description);
    onClose();
  };

  return (
    <div className="modal__backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <label className="modal__label">Title</label>
        <input
          autoFocus
          className="modal__input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()}
        />

        <label className="modal__label">Description</label>
        <textarea
          className="modal__textarea"
          rows={5}
          placeholder="Add more detail…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div className="modal__actions">
          <button type="button" className="btn" onClick={save}>
            Save
          </button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn--danger" onClick={() => { onDelete(); onClose(); }}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
