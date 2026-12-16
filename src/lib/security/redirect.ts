const DEFAULT_FALLBACK = "/";

function decodeRepeated(value: string): string {
  let decoded = value;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      break;
    }
  }
  return decoded;
}

function isRejectedCandidate(value: string): boolean {
  if (!value.startsWith("/")) return true;
  if (value.startsWith("//") || value.startsWith("/\\")) return true;
  if (value.includes("\\")) return true;
  if (/[\u0000-\u001f\u007f]/.test(value)) return true;
  return /^[a-z][a-z0-9+.-]*:/i.test(value);
}

export function safeRedirect(
  input: string | null | undefined,
  fallback: string = DEFAULT_FALLBACK,
): string {
  if (typeof input !== "string" || input.length === 0) return fallback;

  const decoded = decodeRepeated(input);
  if (isRejectedCandidate(input) || isRejectedCandidate(decoded)) {
    return fallback;
  }

  try {
    const url = new URL(input, "http://muvuca.internal");
    if (url.origin !== "http://muvuca.internal") return fallback;
    if (!url.pathname.startsWith("/") || url.pathname.startsWith("//")) {
      return fallback;
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
