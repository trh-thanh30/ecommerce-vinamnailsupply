export const SITE_ORIGIN =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://vinamnailsupply.co.uk';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'https://api.vinamnailsupply.co.uk/api/v1';

export const API_ORIGIN = new URL(API_BASE_URL).origin;

export const jsonResponse = (
  body: unknown,
  contentType = 'application/json; charset=utf-8',
  init?: Omit<ResponseInit, 'headers'> & { headers?: HeadersInit },
) =>
  Response.json(body, {
    ...init,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
      'Content-Type': contentType,
      ...init?.headers,
    },
  });
