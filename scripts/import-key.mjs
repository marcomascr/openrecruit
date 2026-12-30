// The key that lets the resume script add people to the site. It is kept in .dev.vars, which is never deployed or committed.
//   npm run resumes:setup    makes the key if there isn't one, and saves it on the live site
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { appendFileSync, chmodSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, ".dev.vars");

export function readKey() {
  const text = existsSync(file) ? readFileSync(file, "utf8") : "";
  return process.env.IMPORT_KEY?.trim() || text.match(/^IMPORT_KEY\s*=\s*"?([^"\s]+)/m)?.[1] || null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!readKey()) {
    const before = existsSync(file) ? readFileSync(file, "utf8") : "";
    appendFileSync(file, `${before && !before.endsWith("\n") ? "\n" : ""}IMPORT_KEY=${randomBytes(32).toString("hex")}\n`, { mode: 0o600 });
    chmodSync(file, 0o600);
    console.log("Made a new key in .dev.vars.");
  }
  if (!process.argv.includes("--local")) {
    const { status } = spawnSync("npx", ["wrangler", "secret", "put", "IMPORT_KEY"], { cwd: root, input: readKey(), stdio: ["pipe", "inherit", "inherit"] });
    process.exit(status ?? 1);
  }
}
