import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const DB = "11111111-2222-3333-4444-555555555555", KV = "a".repeat(32);

/** Stands in for Cloudflare's tools, and keeps what it was asked and what "exists" in state.json. */
const fake = `#!/usr/bin/env node
const fs = require("fs"), path = require("path"), root = process.cwd(), file = path.join(root, "state.json");
const s = JSON.parse(fs.readFileSync(file, "utf8")), args = process.argv.slice(2), tool = path.basename(process.argv[1]), did = tool === "wrangler" ? args.join(" ") : "next " + args.join(" ");
s.did.push(did);
const end = (code, out = "", err = "") => { fs.writeFileSync(file, JSON.stringify(s)); process.stdout.write(out); process.stderr.write(err); process.exit(code); };
if (did === "login") { s.signedIn = true; end(0); }
if (did === "whoami --json") s.signedIn ? end(0, JSON.stringify({ loggedIn: true, email: "a@example.com", accounts: s.accounts })) : end(1, "{}");
if (process.env.CLOUDFLARE_ACCOUNT_ID !== s.accounts.at(-1).id) end(1, "", "wrong account");
if (did.startsWith("secret list")) s.secrets ? end(0, JSON.stringify(s.secrets.map((name) => ({ name })))) : end(1, "", 'Worker "openrecruit" not found.');
if (did === "d1 list --json") end(0, JSON.stringify(s.db ? [{ name: "openrecruit", uuid: "${DB}" }] : []));
if (did === "d1 create openrecruit") { s.db = true; end(0); }
if (did === "kv namespace list") end(0, "A notice first\\n" + JSON.stringify(s.kv ? [{ title: "openrecruit-auth", id: "${KV}" }] : []));
if (did === "kv namespace create openrecruit-auth") { s.kv = true; end(0); }
if (did.startsWith("r2 bucket create")) { if (s.r2Off) { s.r2Off = false; end(1, "", "Please enable R2 through the Cloudflare Dashboard. [code: 10042]"); } if (s.bucket) end(1, "", "The bucket you tried to create already exists, and you own it. [code: 10004]"); s.bucket = true; end(0); }
if (did === "next build") { if (s.buildFails) end(1, "", "Type error"); fs.mkdirSync(".open-next/cache", { recursive: true }); fs.writeFileSync(".open-next/cache/page", ""); end(0); }
if (args[0] === "deploy") { s.cached = fs.existsSync(".open-next/assets/cdn-cgi/_next_cache/page"); s.sent = fs.existsSync("setup-secret.json") ? JSON.parse(fs.readFileSync("setup-secret.json", "utf8")) : null; s.config = fs.readFileSync("wrangler.jsonc", "utf8"); fs.writeFileSync(process.env.WRANGLER_OUTPUT_FILE_PATH, JSON.stringify({ type: "deploy", targets: ["https://openrecruit.example.workers.dev"] }) + "\\n"); s.secrets ??= []; if (s.sent) s.secrets.push("SETUP_CODE"); end(0); }
end(0);
`;

function world(state) {
  const root = mkdtempSync(join(tmpdir(), "openrecruit-"));
  mkdirSync(join(root, "node_modules/.bin"), { recursive: true });
  mkdirSync(join(root, "path"));
  for (const file of ["node_modules/.bin/wrangler", "node_modules/.bin/opennextjs-cloudflare"]) { writeFileSync(join(root, file), fake); chmodSync(join(root, file), 0o755); }
  // So a test never opens a real browser.
  for (const file of ["path/open", "path/xdg-open"]) { writeFileSync(join(root, file), "#!/bin/sh\n"); chmodSync(join(root, file), 0o755); }
  writeFileSync(join(root, "state.json"), JSON.stringify({ did: [], signedIn: true, accounts: [{ id: "acct1", name: "Bright Trades" }], ...state }));
  const read = () => JSON.parse(readFileSync(join(root, "state.json"), "utf8"));
  return {
    root, read,
    codeFile: join(root, "Setup code.txt"),
    set: (change) => writeFileSync(join(root, "state.json"), JSON.stringify({ ...read(), did: [], ...change })),
    run: (input) => {
      writeFileSync(join(root, "wrangler.jsonc"), readFileSync("wrangler.jsonc"));
      const env = { ...process.env, OPENRECRUIT_FOLDER: root, PATH: `${join(root, "path")}:${process.env.PATH}` };
      delete env.CLOUDFLARE_ACCOUNT_ID;
      const { status, stdout, stderr } = spawnSync(process.execPath, [resolve("scripts/setup.mjs")], { cwd: root, input, encoding: "utf8", env });
      return { status, text: stdout + stderr, ...read() };
    },
    done: () => rmSync(root, { recursive: true }),
  };
}

test("a first install makes everything, and running it again only updates", () => {
  const w = world({ signedIn: false, r2Off: true });
  const first = w.run("\n\n\n\n");
  assert.equal(first.status, 0, first.text);
  assert.match(first.sent.SETUP_CODE, /^([a-z2-9]{5}-){3}[a-z2-9]{5}$/);
  assert.ok(first.text.includes(first.sent.SETUP_CODE) && first.text.includes("https://openrecruit.example.workers.dev/admin/setup"));
  assert.ok(first.cached);
  assert.ok(first.config.includes(DB) && first.config.includes(KV));
  assert.ok(first.did.indexOf("d1 migrations apply DB --remote") < first.did.findIndex((d) => d.startsWith("deploy")));
  assert.ok(readFileSync(w.codeFile, "utf8").includes(first.sent.SETUP_CODE));
  assert.equal(statSync(w.codeFile).mode & 0o777, 0o600);
  assert.equal(existsSync(join(w.root, "setup-secret.json")), false);

  w.set({ sent: null });
  const again = w.run("1\n");
  assert.equal(again.status, 0, again.text);
  assert.equal(again.sent, null);
  assert.equal(again.did.some((d) => /^(d1|kv namespace) create/.test(d)), false);
  assert.ok(again.did.includes("deploy"));
  w.done();
});

test("a failed build puts nothing online, and leaves the database alone", () => {
  const w = world({ buildFails: true });
  const { status, did, text } = w.run("1\n");
  assert.equal(status, 1);
  assert.match(text, /Type error/);
  assert.equal(did.some((d) => /migrations|^deploy/.test(d)), false);
  w.done();
});

test("asks which account to use, and can switch", () => {
  const w = world({ accounts: [{ id: "acct1", name: "Other" }, { id: "acct2", name: "Bright Trades" }] });
  const { status, did, text } = w.run("0\n\n9\n2\n\n");
  assert.equal(status, 0, text);
  assert.ok(did.includes("login"));
  w.done();
});

test("never touches a site it didn't make", () => {
  for (const state of [{ secrets: [] }, { secrets: ["SETUP_CODE"], db: true }]) {
    const w = world(state);
    const { status, did, text } = w.run("1\n");
    assert.equal(status, 1);
    assert.match(text, /Nothing was changed/);
    assert.equal(did.some((d) => /create|apply|next|^deploy/.test(d)), false);
    w.done();
  }
});
