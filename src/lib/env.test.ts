import { afterEach, describe, expect, it } from "vitest";

import { getPublicEnv } from "./env";
import { getServerEnv } from "./env.server";

const PUBLIC_KEYS = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
] as const;

const SERVER_KEYS = ["SUPABASE_SERVICE_ROLE_KEY", "SENTRY_DSN"] as const;

const originalEnv = { ...process.env };

function resetEnv(): void {
  for (const key of [...PUBLIC_KEYS, ...SERVER_KEYS]) {
    delete process.env[key];
  }
}

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("public env", () => {
  it("fails when required variables are missing", () => {
    resetEnv();
    expect(() => getPublicEnv()).toThrow();
  });

  it("accepts valid values and rejects trailing slash on site URL", () => {
    resetEnv();
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000/";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "public-key";
    expect(() => getPublicEnv()).toThrow();

    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    expect(getPublicEnv()).toMatchObject({
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    });
  });
});

describe("server env", () => {
  it("treats service role and Sentry as optional", () => {
    resetEnv();
    expect(getServerEnv()).toEqual({});
  });

  it("rejects an invalid Sentry DSN", () => {
    resetEnv();
    process.env.SENTRY_DSN = "not-a-url";
    expect(() => getServerEnv()).toThrow();
  });
});
