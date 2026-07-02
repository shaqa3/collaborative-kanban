export interface Card {
  id: string;
  columnId: string;
  title: string;
  description: string;
  position: number;
}

export interface Column {
  id: string;
  title: string;
  position: number;
  cards: Card[];
}

export interface Board {
  id: string;
  name: string;
  columns: Column[];
}

export type ConnectionState =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';
