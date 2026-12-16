export const MAX_IMPORT_URL_LENGTH = 2048;

export type ImportUrlValidation =
  | {
      ok: true;
      url: string;
      normalizedUrl: string;
      domain: string;
    }
  | {
      ok: false;
      reason: "missing_url" | "unsafe_url" | "invalid_url";
    };

export function extractImportDomain(inputUrl: string): string | null {
  if (!/^https?:\/\//i.test(inputUrl)) return null;
  const afterScheme = inputUrl.split("://")[1] ?? "";
  const withoutPath = afterScheme.split("/")[0] ?? "";
  const withoutQuery = withoutPath.split("?")[0] ?? "";
  const domain = withoutQuery.split("#")[0]?.toLowerCase() ?? "";
  return domain.length > 0 ? domain : null;
}

export function normalizeImportUrl(inputUrl: string): string {
  const schemeMatch = /^([A-Za-z]+):\/\//.exec(inputUrl);
  if (!schemeMatch) return inputUrl;

  const scheme = (schemeMatch[1] ?? "").toLowerCase();
  const authority = /^[A-Za-z]+:\/\/([^/?#]*)/.exec(inputUrl)?.[1] ?? "";
  const hostPort = authority.split("@").at(-1) ?? authority;
  const host = (hostPort.split(":")[0] ?? "").toLowerCase();
  let port = hostPort.includes(":") ? (hostPort.split(":")[1] ?? "") : "";

  if ((scheme === "http" && port === "80") || (scheme === "https" && port === "443")) {
    port = "";
  }

  let path = /^[A-Za-z]+:\/\/[^/?#]*([^?#]*)/.exec(inputUrl)?.[1] ?? "";
  if (path === "") path = "/";
  if (path.length > 1 && path.endsWith("/")) {
    path = path.replace(/\/+$/, "");
  }

  const query = /\?([^#]*)/.exec(inputUrl)?.[1] ?? "";
  const pairs = query === ""
    ? []
    : query
        .split("&")
        .filter((pair) => {
          const key = pair.split("=")[0] ?? "";
          return !/^(utm_|fbclid$|gclid$)/i.test(key);
        })
        .sort();

  const base = `${scheme}://${host}${port !== "" ? `:${port}` : ""}${path}`;
  return pairs.length > 0 ? `${base}?${pairs.join("&")}` : base;
}

export function validateImportUrl(raw: string): ImportUrlValidation {
  const trimmed = raw.trim();
  if (trimmed === "") return { ok: false, reason: "missing_url" };

  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return { ok: false, reason: "unsafe_url" };
  }

  if (/^(javascript|data|vbscript|file|blob|about):/i.test(trimmed)) {
    return { ok: false, reason: "unsafe_url" };
  }

  if (trimmed.length > MAX_IMPORT_URL_LENGTH || /\s/.test(trimmed)) {
    return { ok: false, reason: "invalid_url" };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: "invalid_url" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      reason: /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? "unsafe_url" : "invalid_url",
    };
  }

  if (parsed.hostname === "") {
    return { ok: false, reason: "invalid_url" };
  }

  const normalizedUrl = normalizeImportUrl(trimmed);
  const domain = extractImportDomain(trimmed);
  if (!normalizedUrl || !domain || normalizedUrl.length > MAX_IMPORT_URL_LENGTH) {
    return { ok: false, reason: "invalid_url" };
  }

  return { ok: true, url: trimmed, normalizedUrl, domain };
}
