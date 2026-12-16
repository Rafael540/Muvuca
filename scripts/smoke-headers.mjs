import { spawn, spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

const PORT = Number(process.env.SMOKE_PORT ?? 3100);
const base = `http://127.0.0.1:${PORT}`;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findStaticAsset(directory = join(process.cwd(), ".next", "static")) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      const nested = findStaticAsset(fullPath);
      if (nested) return nested;
      continue;
    }
    if (entry.isFile() && /\.(js|css)$/.test(entry.name)) {
      return `/_next/static/${relative(
        join(process.cwd(), ".next", "static"),
        fullPath,
      )
        .split(sep)
        .join("/")}`;
    }
  }
  return null;
}

async function waitForServer(timeoutMs = 30_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(base, { method: "GET" });
      await response.arrayBuffer();
      if (response.ok) return;
    } catch {
      // server still starting
    }
    await sleep(250);
  }
  throw new Error("next start did not become ready");
}

function nonceFrom(csp) {
  const match = csp?.match(/'nonce-([^']+)'/);
  return match?.[1];
}

function assertHeader(response, name, expected) {
  const value = response.headers.get(name);
  if (value !== expected) {
    throw new Error(`${name} esperado "${expected}", recebido "${value}"`);
  }
}

async function main() {
  const staticAsset = findStaticAsset();
  if (!staticAsset) throw new Error("no static asset found in .next/static");

  const server = spawn(
    process.execPath,
    [join("node_modules", "next", "dist", "bin", "next"), "start", "-p", String(PORT)],
    {
      env: {
        ...process.env,
        NEXT_PUBLIC_SITE_URL:
          process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
        NEXT_PUBLIC_SUPABASE_URL:
          process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
          process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "ci-public-key",
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  server.stdout.on("data", (chunk) => process.stdout.write(chunk));
  server.stderr.on("data", (chunk) => process.stderr.write(chunk));

  try {
    await waitForServer();

    const guarded = await fetch(base, { redirect: "manual" });
    await guarded.arrayBuffer();
    const guardedLocation = guarded.headers.get("location") ?? "";
    if (guarded.status < 300 || guarded.status >= 400) {
      throw new Error(`rota privada não redirecionou: ${guarded.status}`);
    }
    if (!guardedLocation.includes("/login")) {
      throw new Error("redirecionamento de auth ausente");
    }
    if (!(guarded.headers.get("cache-control") ?? "").includes("no-store")) {
      throw new Error("resposta de auth sem Cache-Control no-store");
    }

    const loginResponse = await fetch(`${base}/login`);
    await loginResponse.arrayBuffer();
    if (!loginResponse.ok) throw new Error("/login não respondeu 200");

    const first = await fetch(base);
    const second = await fetch(base);
    const csp1 = first.headers.get("content-security-policy");
    const csp2 = second.headers.get("content-security-policy");
    const nonce1 = nonceFrom(csp1);
    const nonce2 = nonceFrom(csp2);

    if (!nonce1 || !nonce2) throw new Error("missing CSP nonce");
    if (nonce1 === nonce2) throw new Error("CSP nonce was reused across requests");
    if (csp1?.includes("unsafe-inline") || csp1?.includes("unsafe-eval")) {
      throw new Error("unsafe CSP directive found");
    }
    if (!csp1?.includes("frame-ancestors 'none'")) {
      throw new Error("CSP sem frame-ancestors 'none'");
    }
    assertHeader(first, "x-frame-options", "DENY");
    assertHeader(first, "x-content-type-options", "nosniff");
    assertHeader(
      first,
      "referrer-policy",
      "strict-origin-when-cross-origin",
    );
    assertHeader(first, "cross-origin-opener-policy", "same-origin");
    assertHeader(first, "cross-origin-resource-policy", "same-origin");
    assertHeader(first, "x-dns-prefetch-control", "off");
    const hsts = first.headers.get("strict-transport-security");
    if (!hsts?.includes("max-age=")) {
      throw new Error("HSTS ausente em produção");
    }
    if ((first.headers.get("permissions-policy") ?? "").includes("camera=()") === false) {
      throw new Error("Permissions-Policy incompleta");
    }

    const staticResponse = await fetch(`${base}${staticAsset}`);
    await staticResponse.arrayBuffer();
    if (!staticResponse.ok) {
      throw new Error(`static asset request failed: ${staticAsset}`);
    }
    const staticCache = staticResponse.headers.get("cache-control") ?? "";
    if (staticCache.includes("private") || staticCache.includes("no-store")) {
      throw new Error("private/no-store applied to static assets");
    }

    console.log(
      "Smoke OK: auth redirect, nonce por request, CSP rígida, headers de segurança e cache público em static.",
    );
  } finally {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/PID", String(server.pid), "/T", "/F"], {
        stdio: "ignore",
      });
    } else if (server.pid) {
      server.kill("SIGTERM");
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
