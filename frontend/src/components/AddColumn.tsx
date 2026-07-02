import { useState } from 'react';

export function AddColumn({ onAdd }: { onAdd: (title: string) => void }) {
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
      <button type="button" className="add-column" onClick={() => setOpen(true)}>
        + Add column
      </button>
    );
  }

  return (
    <div className="add-column add-column--form">
      <input
        autoFocus
        className="modal__input"
        placeholder="Column title…"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') setOpen(false);
        }}
      />
      <div className="add-card__actions">
        <button type="button" className="btn btn--sm" onClick={commit}>Add</button>
        <button type="button" className="btn btn--sm btn--ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}
