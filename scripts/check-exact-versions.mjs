import { readFileSync } from "node:fs";

const packageJson = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);

const offenders = [];
for (const section of ["dependencies", "devDependencies"]) {
  for (const [name, version] of Object.entries(packageJson[section] ?? {})) {
    if (/^[~^]/.test(version)) offenders.push(`${section}.${name}=${version}`);
  }
}

if (offenders.length > 0) {
  console.error(`Versões não exatas: ${offenders.join(", ")}`);
  process.exit(1);
}

console.log("Versões exatas OK.");
