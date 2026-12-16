import { describe, expect, it } from "vitest";

import { logEvent, redactLogPayload } from "./logger";

describe("logger", () => {
  it("keeps only allowlisted fields", () => {
    const result = redactLogPayload({
      requestId: "abc",
      action: "import.preview",
      outcome: "success",
      errorCode: "none",
      userIdHash: "opaque-hash",
      sessionId: "session-1",
      counts: { imported: 3 },
      url: "https://example.com/private/path",
      promptContent: "segredo",
      cookie: "session=secret",
      token: "jwt",
    });

    expect(result).toEqual({
      requestId: "abc",
      action: "import.preview",
      outcome: "success",
      errorCode: "none",
      userIdHash: "opaque-hash",
      sessionId: "session-1",
      counts: "[object]",
    });
  });

  it("emits sanitized JSON without sensitive values", () => {
    const lines: string[] = [];
    const originalInfo = console.info;
    console.info = (line: string) => lines.push(line);

    try {
      logEvent({
        requestId: "req-1",
        action: "item.create",
        outcome: "success",
        url: "https://secret.example/item",
        authorization: "Bearer token",
      });
    } finally {
      console.info = originalInfo;
    }

    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain("secret.example");
    expect(lines[0]).not.toContain("Bearer");
    expect(lines[0]).toContain('"requestId":"req-1"');
  });
});
