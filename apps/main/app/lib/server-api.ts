import 'server-only';

const DEFAULT_SERVER_API_TIMEOUT_MS = 10_000;

type ServerApiOptions = {
  timeoutMs?: number;
};

type ServerApiEnvelope<T> = {
  data?: T;
  error?: string | { message?: string };
  message?: string;
};

export class ServerApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ServerApiError';
  }
}

function getBaseUrl(): string {
  const publicBaseUrl = process.env.NEXT_PUBLIC_API_URL;
  const serverBaseUrl = process.env.SERVER_API_URL;
  const baseUrl = serverBaseUrl ?? publicBaseUrl;

  if (!baseUrl) {
    throw new Error('SERVER_API_URL or NEXT_PUBLIC_API_URL is required');
  }

  return baseUrl.replace(/\/$/, '');
}

function getErrorMessage<T>(payload: ServerApiEnvelope<T>, fallback: string): string {
  if (typeof payload.error === 'string') {
    return payload.error;
  }

  return payload.error?.message ?? payload.message ?? fallback;
}

async function get<T>(path: string, options: ServerApiOptions = {}): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${getBaseUrl()}${normalizedPath}`, {
    method: 'GET',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_SERVER_API_TIMEOUT_MS),
  });

  let payload: ServerApiEnvelope<T>;

  try {
    payload = (await response.json()) as ServerApiEnvelope<T>;
  } catch {
    throw new ServerApiError(
      response.status,
      `Server API returned invalid JSON (${response.status})`,
    );
  }

  if (!response.ok) {
    throw new ServerApiError(
      response.status,
      getErrorMessage(payload, `Server API request failed (${response.status})`),
    );
  }

  if (payload.data === undefined) {
    throw new ServerApiError(
      response.status,
      getErrorMessage(payload, 'Server API response did not contain data'),
    );
  }

  return payload.data;
}

export const serverApi = { get };
