import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";

const root = process.cwd();
const ignoredDirectories = new Set([
  ".git",
  ".next",
  "node_modules",
  "graphify-out",
  ".opencode",
  "test-results",
  "playwright-report",
  "sources",
  "public",
]);
const textExtensions = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".cjs",
  ".json",
  ".sql",
  ".md",
  ".yml",
  ".yaml",
  ".toml",
  ".example",
  ".txt",
]);

const jwtLike = /\beyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}\b/;
const secretKeyLike = /\bsb_secret_[A-Za-z0-9_-]{10,}\b/;
const nonEmptySecretAssignments = [
  /\bSUPABASE_SERVICE_ROLE_KEY\s*=\s*\S+/,
  /\bSENTRY_DSN\s*=\s*https?:\/\/\S+/,
  /\bE2E_MAGIC_LINK_URL_A\s*=\s*https?:\/\/\S+/,
  /\bE2E_MAGIC_LINK_URL_B\s*=\s*https?:\/\/\S+/,
];

function walk(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (ignoredDirectories.has(entry.name)) continue;
      files.push(...walk(join(directory, entry.name)));
      continue;
    }
    if (!entry.isFile()) continue;
    const fullPath = join(directory, entry.name);
    if (statSync(fullPath).size > 1_000_000) continue;
    if (!textExtensions.has(extname(entry.name)) && !entry.name.startsWith(".env")) {
      continue;
    }
    files.push(fullPath);
  }
  return files;
}

const offenders = [];
for (const file of walk(root)) {
  const path = relative(root, file).split(sep).join("/");
  if (path === ".env.example") continue;
  const content = readFileSync(file, "utf8");
  if (jwtLike.test(content)) offenders.push(`${path}: JWT/token literal`);
  if (secretKeyLike.test(content)) offenders.push(`${path}: chave secreta Supabase`);
  for (const pattern of nonEmptySecretAssignments) {
    if (pattern.test(content)) offenders.push(`${path}: segredo preenchido no repositório`);
  }
}

if (offenders.length > 0) {
  console.error("Possíveis segredos encontrados:\n" + offenders.join("\n"));
  process.exit(1);
}

console.log("Varredura de segredos no código-fonte OK.");
