// Small building blocks shared by every Redux slice.

export type SaveStatus = 'idle' | 'saving' | 'succeeded' | 'failed';

/** State of a paged list that comes from the backend. */
export interface ListState<T> {
  items: T[];
  page: number; // starts at 0
  size: number;
  totalElements: number;
  totalPages: number;
  loading: boolean;
  error: string | null;
  loaded: boolean; // false until the first response (success or failure) arrives
}

export function emptyList<T>(size = 10): ListState<T> {
  return { items: [], page: 0, size, totalElements: 0, totalPages: 0, loading: false, error: null, loaded: false };
}

/** What a failed save carries: a general message plus (optional) per-field messages from the backend. */
export interface SaveFailure {
  message: string;
  fieldErrors: Record<string, string> | null;
}
