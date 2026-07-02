import { useState } from 'react';

export function AddCard({ onAdd }: { onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');

  const commit = () => {
    const clean = title.trim();
    if (clean) onAdd(clean);
    setTitle('');
    setOpen(false);
  };

  if (!open) {
    return (
      <button type="button" className="add-card" onClick={() => setOpen(true)}>
        + Add card
      </button>
    );
  }

  return (
    <div className="add-card__form">
      <textarea
        autoFocus
        className="add-card__input"
        placeholder="Card title…"
        value={title}
        rows={2}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            commit();
          }
          if (e.key === 'Escape') setOpen(false);
        }}
      />
      <div className="add-card__actions">
        <button type="button" className="btn btn--sm" onClick={commit}>
          Add
        </button>
        <button type="button" className="btn btn--sm btn--ghost" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}
