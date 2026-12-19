export function getBasePath(): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const raw = env?.BASE_URL || '/';
  const withLeading = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export function appPath(rel = ''): string {
  const cleaned = rel.replace(/^\/+/, '');
  return `${getBasePath()}${cleaned}`;
}
