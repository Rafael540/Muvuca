import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const previewFixture = {
  sessionId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  expiresAt: "2026-12-16T12:15:00.000Z",
  tree: {
    version: "1",
    folders: [{ key: "f1", name: "Pasta", parentKey: null, depth: 0 }],
    links: [
      {
        title: "Titulo Secreto",
        url: "https://secret.example/private",
        folderKey: "f1",
        normalizedUrl: "https://secret.example/private",
        domain: "secret.example",
      },
    ],
    rejected: [],
  },
  duplicates: [],
  stats: {
    folders: 1,
    links: 1,
    uniqueLinks: 1,
    duplicates: 0,
    rejected: 0,
    flattenedFolders: 0,
  },
  warnings: [],
};

const confirmFixture = {
  sessionId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  imported: 2,
  skipped: 1,
  associated: 0,
  rejected: 1,
  tagsCreated: 3,
};

const {
  createImportPreviewMock,
  confirmImportBatchMock,
  consumeRateLimitMock,
  logEventMock,
  getUserMock,
} = vi.hoisted(() => ({
  createImportPreviewMock: vi.fn(),
  confirmImportBatchMock: vi.fn(),
  consumeRateLimitMock: vi.fn(),
  logEventMock: vi.fn(),
  getUserMock: vi.fn(),
}));

vi.mock("@/lib/supabase/route", () => ({
  createRouteSupabaseClient: vi.fn(() => ({
    auth: { getUser: getUserMock },
  })),
}));

vi.mock("@/lib/security/rate-limit", () => ({
  consumeRateLimit: consumeRateLimitMock,
}));

vi.mock("@/lib/observability/logger", () => ({
  logEvent: logEventMock,
}));

vi.mock("@/features/import/preview-service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/import/preview-service")>();
  return {
    ...actual,
    createImportPreview: createImportPreviewMock,
  };
});

vi.mock("@/features/import/confirm-service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/import/confirm-service")>();
  return {
    ...actual,
    confirmImportBatch: confirmImportBatchMock,
  };
});

import { POST as confirmPost } from "@/app/api/import/confirm/route";
import { POST as previewPost } from "@/app/api/import/preview/route";
import { MAX_IMPORT_BYTES } from "@/features/import/schemas";

const BASE_URL = "http://localhost:3000";

function makePreviewRequest(options: {
  origin?: string | null;
  filename?: string;
  contentType?: string;
  body?: string;
  contentLength?: string;
} = {}) {
  const headers: Record<string, string> = {
    "content-type": options.contentType ?? "text/html; charset=utf-8",
  };
  if (options.origin !== null) headers.origin = options.origin ?? BASE_URL;
  if (options.contentLength) headers["content-length"] = options.contentLength;
  const filename = options.filename ?? "favoritos.html";
  return new NextRequest(
    `${BASE_URL}/api/import/preview?filename=${encodeURIComponent(filename)}`,
    {
      method: "POST",
      headers,
      body: options.body ?? "<DL><p></DL>",
    },
  );
}

function makeConfirmRequest(options: {
  origin?: string | null;
  body?: string;
} = {}) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
  };
  if (options.origin !== null) headers.origin = options.origin ?? BASE_URL;
  return new NextRequest(`${BASE_URL}/api/import/confirm`, {
    method: "POST",
    headers,
    body:
      options.body ??
      JSON.stringify({
        sessionId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        duplicateDecisions: [],
      }),
  });
}

describe("rotas de importação", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", BASE_URL);
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-a" } },
      error: null,
    });
    consumeRateLimitMock.mockResolvedValue({ allowed: true, remaining: 3 });
    createImportPreviewMock.mockResolvedValue(previewFixture);
    confirmImportBatchMock.mockResolvedValue(confirmFixture);
  });

  it("rejeita preview sem Origin permitido", async () => {
    const response = await previewPost(makePreviewRequest({ origin: null }));
    expect(response.status).toBe(403);
    expect(getUserMock).not.toHaveBeenCalled();
  });

  it("rejeita preview sem sessão autenticada", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: {} });
    const response = await previewPost(makePreviewRequest());
    expect(response.status).toBe(401);
  });

  it("rejeita extensão e tipo fora de .html/text/html", async () => {
    const wrongExt = await previewPost(
      makePreviewRequest({ filename: "favoritos.txt" }),
    );
    expect(wrongExt.status).toBe(415);
    const wrongType = await previewPost(
      makePreviewRequest({ contentType: "application/json" }),
    );
    expect(wrongType.status).toBe(415);
  });

  it("retorna 429 com Retry-After quando rate limit excedido", async () => {
    consumeRateLimitMock.mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 42,
    });
    const response = await previewPost(makePreviewRequest());
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("42");
    expect(createImportPreviewMock).not.toHaveBeenCalled();
  });

  it("retorna 429 no confirm quando rate limit excedido", async () => {
    consumeRateLimitMock.mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 17,
    });
    const response = await confirmPost(makeConfirmRequest());
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("17");
    expect(confirmImportBatchMock).not.toHaveBeenCalled();
  });

  it("rejeita corpo acima de 5 MB pelo stream real", async () => {
    const response = await previewPost(
      makePreviewRequest({
        body: "a".repeat(MAX_IMPORT_BYTES + 32),
        // Header mente para baixo; o stream ainda precisa ser limitado.
        contentLength: "10",
      }),
    );
    expect(response.status).toBe(413);
    expect(createImportPreviewMock).not.toHaveBeenCalled();
  });

  it("retorna prévia e registra apenas campos agregados permitidos", async () => {
    const response = await previewPost(makePreviewRequest());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      sessionId: previewFixture.sessionId,
    });
    const logged = JSON.stringify(logEventMock.mock.calls);
    expect(logEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "import.preview",
        outcome: "success",
        sessionId: previewFixture.sessionId,
        counts: expect.stringContaining("links=1"),
      }),
    );
    expect(logged).not.toContain("secret.example");
    expect(logged).not.toContain("Titulo Secreto");
  });

  it("confirma importação e registra contagens sem conteúdo", async () => {
    const response = await confirmPost(makeConfirmRequest());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(confirmFixture);
    expect(confirmImportBatchMock).toHaveBeenCalledWith(expect.anything(), {
      sessionId: confirmFixture.sessionId,
      duplicateDecisions: [],
    });
    const logged = JSON.stringify(logEventMock.mock.calls);
    expect(logEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "import.confirm",
        outcome: "success",
        sessionId: confirmFixture.sessionId,
        counts: expect.stringContaining("imported=2"),
      }),
    );
    expect(logged).not.toContain("secret.example");
    expect(logged).not.toContain("Titulo Secreto");
  });

  it("rejeita JSON e payload inválidos na confirmação", async () => {
    const badJson = await confirmPost(makeConfirmRequest({ body: "{" }));
    expect(badJson.status).toBe(400);
    const badPayload = await confirmPost(
      makeConfirmRequest({ body: JSON.stringify({ sessionId: "x" }) }),
    );
    expect(badPayload.status).toBe(400);
  });
});
