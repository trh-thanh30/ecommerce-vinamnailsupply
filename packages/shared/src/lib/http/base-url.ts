type ResolveApiBaseUrlOptions = {
  isServer: boolean;
  publicBaseUrl?: string;
  serverBaseUrl?: string;
};

export function resolveApiBaseUrl({
  isServer,
  publicBaseUrl,
  serverBaseUrl,
}: ResolveApiBaseUrlOptions): string {
  if (isServer && serverBaseUrl) {
    return serverBaseUrl;
  }

  return publicBaseUrl ?? 'http://localhost:3000';
}
