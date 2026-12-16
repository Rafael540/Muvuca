import "server-only";

const ALLOWED_FIELDS = [
  "requestId",
  "action",
  "userIdHash",
  "outcome",
  "errorCode",
  "sessionId",
  "counts",
] as const;

type AllowedField = (typeof ALLOWED_FIELDS)[number];

type LogPayload = Partial<Record<AllowedField, unknown>>;

const SENSITIVE_FIELD_NAMES = [
  "url",
  "prompt",
  "promptContent",
  "cookie",
  "token",
  "authorization",
  "payload",
  "password",
  "secret",
  "dsn",
  "body",
];

function isSensitiveKey(key: string): boolean {
  const normalized = key.toLowerCase();
  return SENSITIVE_FIELD_NAMES.some((name) => normalized.includes(name));
}

function sanitizeValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value.slice(0, 120).replace(/[\r\n]+/g, " ");
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (Array.isArray(value)) {
    return `[array:${value.length}]`;
  }
  if (value !== null && typeof value === "object") {
    return "[object]";
  }
  return undefined;
}

export function redactLogPayload(input: Record<string, unknown>): LogPayload {
  const result: LogPayload = {};
  for (const field of ALLOWED_FIELDS) {
    const value = input[field];
    if (value === undefined || isSensitiveKey(field)) continue;
    const clean = sanitizeValue(value);
    if (clean !== undefined) result[field] = clean;
  }
  return result;
}

export function logEvent(input: Record<string, unknown>): void {
  const payload = redactLogPayload(input);
  const line = JSON.stringify({
    timestamp: new Date().toISOString(),
    ...payload,
  });
  if (payload.outcome === "error" || payload.outcome === "failure") {
    console.error(line);
    return;
  }
  console.info(line);
}
