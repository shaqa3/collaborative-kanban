export const API_BASE =
  (import.meta.env.VITE_API_BASE as string | undefined) ?? 'http://localhost:5199';

export const HUB_URL = `${API_BASE}/hubs/board`;

/** The board this client opens. Single-board demo; easy to make routable later. */
export const BOARD_ID = 'demo';
