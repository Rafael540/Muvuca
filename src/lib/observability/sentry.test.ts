import { describe, expect, it } from "vitest";

import {
  redactSensitiveText,
  sentryBeforeSend,
  scrubSensitiveValue,
} from "./sentry";

describe("redação para Sentry beforeSend", () => {
  it("redige URLs, tokens e cookies em texto livre", () => {
    const result = redactSensitiveText(
      "Falha em https://secret.example/private?token=abc com Authorization: Bearer eyJ123 e cookie=session123",
    );

    expect(result).not.toContain("secret.example");
    expect(result).not.toContain("eyJ123");
    expect(result).not.toContain("session123");
    expect(result).toContain("[redacted-url]");
  });

  it("remove chaves sensíveis e conteúdo de prompt recursivamente", () => {
    const result = scrubSensitiveValue({
      prompt: "Prompt privado",
      promptContent: "Outro prompt",
      nested: {
        url: "https://example.com/private",
        title: "Título seguro",
      },
    }) as Record<string, unknown>;

    expect(result.prompt).toBe("[redacted]");
    expect(result.promptContent).toBe("[redacted]");
    expect(result.nested).toEqual({
      url: "[redacted]",
      title: "Título seguro",
    });
  });

  it("sanitiza evento beforeSend preservando apenas dados operacionais", () => {
    const event = {
      message: "erro em https://secret.example/a",
      request: {
        url: "https://secret.example/a?token=1",
        query_string: "token=1",
        headers: { cookie: "session=abc", authorization: "Bearer xyz" },
        cookies: "session=abc",
        data: { prompt: "segredo" },
      },
      user: { id: "user-1", email: "a@example.com", ip_address: "1.2.3.4" },
      extra: { promptContent: "Prompt confidencial", url: "https://secret.example" },
      breadcrumbs: [
        {
          category: "fetch",
          message: "https://secret.example/x",
          data: { url: "https://secret.example/x", token: "abc" },
          timestamp: 1,
          level: "info",
        },
      ],
      exception: {
        values: [
          {
            type: "Error",
            value: "Falha ao acessar https://secret.example/prompt com Bearer aaa",
          },
        ],
      },
    };

    const result = sentryBeforeSend(event);
    const serialized = JSON.stringify(result);

    expect(serialized).not.toContain("secret.example");
    expect(serialized).not.toContain("Prompt confidencial");
    expect(serialized).not.toContain("a@example.com");
    expect(serialized).not.toContain("1.2.3.4");
    expect(serialized).not.toContain("session=abc");
    expect(serialized).not.toContain("Bearer");
    expect(result.request?.url).toBe("[redacted-url]");
    expect(result.request?.headers).toBe("[redacted]");
    expect(result.request?.cookies).toBe("[redacted]");
    expect(result.request?.data).toBe("[redacted]");
    expect(result.user).toEqual({ id: "user-1" });
    expect(result.extra?.promptContent).toBe("[redacted]");
    expect(result.breadcrumbs).toEqual([
      {
        category: "fetch",
        level: "info",
        timestamp: 1,
        message: "[redacted]",
        data: "[redacted]",
      },
    ]);
  });
});
