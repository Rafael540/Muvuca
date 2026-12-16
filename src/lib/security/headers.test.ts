import { describe, expect, it } from "vitest";

import { buildCsp, buildSecurityHeaders } from "./headers";

describe("security headers", () => {
  it("builds production CSP without unsafe-inline/eval, with nonce and data images", () => {
    const csp = buildCsp("abc123", true);
    expect(csp).toContain("'nonce-abc123'");
    expect(csp).toContain("img-src 'self' data:");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("keeps dev CSP strict as well", () => {
    const csp = buildCsp("dev-nonce", false);
    expect(csp).toContain("'nonce-dev-nonce'");
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("adds HSTS only in production", () => {
    const devHeaders = buildSecurityHeaders({ isProduction: false });
    const prodHeaders = buildSecurityHeaders({ isProduction: true });
    expect(devHeaders["Strict-Transport-Security"]).toBeUndefined();
    expect(prodHeaders["Strict-Transport-Security"]).toContain("max-age=");
  });

  it("inclui cabeçalhos de isolamento e permite imagens locais/data na CSP", () => {
    const headers = buildSecurityHeaders({ isProduction: true });
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Cross-Origin-Opener-Policy"]).toBe("same-origin");
    expect(headers["Cross-Origin-Resource-Policy"]).toBe("same-origin");
    expect(headers["X-DNS-Prefetch-Control"]).toBe("off");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    const csp = buildCsp("n1", true);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("upgrade-insecure-requests");
  });
});
