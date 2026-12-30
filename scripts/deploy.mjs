/**
 * Sends the built website to Cloudflare. Extra arguments go to `wrangler deploy`.
 * `opennextjs-cloudflare deploy` does the same, but first opens a live connection for the AI binding,
 * and that needs a site that is already online, so it could fail the first time.
 */
import { spawnSync } from "node:child_process";
import { cpSync } from "node:fs";
import { resolve } from "node:path";
import { CACHE_DIR } from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// open-next.config.ts keeps the page cache in the static files.
cpSync(".open-next/cache", `.open-next/assets/${CACHE_DIR}`, { recursive: true });
// Without this, Wrangler sees an OpenNext project and hands the job back to `opennextjs-cloudflare deploy`.
const env = { ...process.env, OPEN_NEXT_DEPLOY: "true" };
process.exit(spawnSync(resolve("node_modules/.bin/wrangler"), ["deploy", ...process.argv.slice(2)], { env, stdio: "inherit" }).status ?? 1);
