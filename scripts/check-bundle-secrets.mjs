import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = join(process.cwd(), ".next", "static");
const forbiddenNames = ["SUPABASE_SERVICE_ROLE_KEY", "service_role", "SENTRY_DSN"];
const secretValues = ["SUPABASE_SERVICE_ROLE_KEY", "SENTRY_DSN"]
  .map((name) => process.env[name])
  .filter((value) => typeof value === "string" && value.length > 8);

function walk(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(fullPath));
    else if (entry.isFile()) files.push(fullPath);
  }
  return files;
}

const offenders = [];
for (const file of walk(root)) {
  const content = readFileSync(file, "utf8");
  for (const name of forbiddenNames) {
    if (content.includes(name)) {
      offenders.push(`${relative(process.cwd(), file).split(sep).join("/")}: ${name}`);
    }
  }
  for (const value of secretValues) {
    if (content.includes(value)) {
      offenders.push(
        `${relative(process.cwd(), file).split(sep).join("/")}: secret value`,
      );
    }
  }
}

if (offenders.length > 0) {
  console.error(`Segredos no bundle:\n${offenders.join("\n")}`);
  process.exit(1);
}

console.log("Bundle sem segredos.");
