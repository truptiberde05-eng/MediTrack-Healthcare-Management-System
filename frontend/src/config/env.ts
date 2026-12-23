/** Backend base URL. Change it in frontend/.env (VITE_API_URL) if your backend runs elsewhere. */
export const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') || 'http://localhost:8080/api';
