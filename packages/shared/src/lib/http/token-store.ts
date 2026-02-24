/**
 * In-memory access token store.
 *
 * The access token is kept in memory (not localStorage / cookies)
 * to guard against XSS attacks. The refresh token is stored as an
 * httpOnly cookie by the server and is sent automatically on refresh calls.
 */

let accessToken: string | null = null;

export const tokenStore = {
  get: (): string | null => accessToken,
  set: (token: string): void => {
    accessToken = token;
  },
  clear: (): void => {
    accessToken = null;
  },
};
