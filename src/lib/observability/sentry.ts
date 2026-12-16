import "server-only";

const SENSITIVE_KEY_PATTERN =
  /url|uri|href|prompt|content|body|payload|cookie|token|authorization|secret|password|dsn|query|headers|data/i;

const URL_PATTERN = /\bhttps?:\/\/[^\s"'<>]+/gi;
const BEARER_PATTERN = /\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi;
const COOKIE_PATTERN = /\b(?:cookie|set-cookie|token|access_token|refresh_token|code)\s*[:=]\s*[^;\s]+/gi;

export function redactSensitiveText(value: string): string {
  return value
    .replace(URL_PATTERN, "[redacted-url]")
    .replace(BEARER_PATTERN, "[redacted-token]")
    .replace(COOKIE_PATTERN, "[redacted-cookie]")
    .slice(0, 200);
}

function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEY_PATTERN.test(key);
}

export function scrubSensitiveValue(
  value: unknown,
  depth = 0,
): unknown {
  if (depth > 6) return "[redacted-depth]";
  if (typeof value === "string") return redactSensitiveText(value);
  if (typeof value === "number" || typeof value === "boolean" || value === null) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((entry) => scrubSensitiveValue(entry, depth + 1));
  }
  if (typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (isSensitiveKey(key)) {
        result[key] = "[redacted]";
        continue;
      }
      result[key] = scrubSensitiveValue(entry, depth + 1);
    }
    return result;
  }
  return undefined;
}

export type SentryBeforeSendEvent = {
  message?: string;
  request?: {
    url?: unknown;
    query_string?: unknown;
    headers?: unknown;
    cookies?: unknown;
    data?: unknown;
    [key: string]: unknown;
  };
  user?: Record<string, unknown>;
  extra?: Record<string, unknown>;
  contexts?: Record<string, unknown>;
  tags?: Record<string, unknown>;
  breadcrumbs?: Array<Record<string, unknown>>;
  exception?: { values?: Array<Record<string, unknown>> };
  [key: string]: unknown;
};

/**
 * Hook `beforeSend` para Sentry (quando SENTRY_DSN estiver habilitado).
 * Redige URLs completas, tokens, cookies e conteúdo de prompts antes do envio.
 */
export function sentryBeforeSend<T extends SentryBeforeSendEvent>(event: T): T {
  const scrubbed = scrubSensitiveValue(event) as T;

  if (scrubbed.request) {
    scrubbed.request = {
      ...scrubbed.request,
      url: "[redacted-url]",
      query_string: "[redacted]",
      headers: "[redacted]",
      cookies: "[redacted]",
      data: "[redacted]",
    };
  }
  if (scrubbed.user) {
    const { id } = scrubbed.user;
    scrubbed.user = { id };
  }
  if (scrubbed.breadcrumbs) {
    scrubbed.breadcrumbs = scrubbed.breadcrumbs.map((crumb) => ({
      category: typeof crumb.category === "string" ? crumb.category.slice(0, 80) : undefined,
      level: crumb.level,
      timestamp: crumb.timestamp,
      message: "[redacted]",
      data: "[redacted]",
    }));
  }
  return scrubbed;
}
