import { useState } from 'react';
import './App.css';
import type { Card } from './types';
import { useBoard } from './hooks/useBoard';
import { Board } from './components/Board';
import { CardEditor } from './components/CardEditor';
import { ConnectionBadge } from './components/ConnectionBadge';

export default function App() {
  const { name, columns, connection, setColumns, actions } = useBoard();
  const [editing, setEditing] = useState<Card | null>(null);

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__title">
          <h1>{name || 'Collaborative Kanban'}</h1>
          <p>Realtime board · .NET 10 SignalR + React + SQLite · open in two tabs to see sync</p>
        </div>
        <ConnectionBadge state={connection} />
      </header>

      <Board
        columns={columns}
        setColumns={setColumns}
        actions={actions}
        onEditCard={setEditing}
      />

      {editing && (
        <CardEditor
          card={editing}
          onSave={(title, description) => actions.editCard(editing.id, title, description)}
          onDelete={() => actions.deleteCard(editing.id)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
