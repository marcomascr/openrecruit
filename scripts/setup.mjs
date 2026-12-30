/**
 * Puts OpenRecruit on the person's own Cloudflare account, or updates it. install.sh runs this in a fresh copy of the code.
 * Safe to run again: it finds what an earlier run made by name, and never replaces a database, file or setup code.
 */
import { spawnSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { existsSync, readFileSync, readSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const NAME = "openrecruit";
const BUCKET = "openrecruit-resumes";
const KV = "openrecruit-auth";
const codeFile = join(process.env.OPENRECRUIT_FOLDER ?? ".", "Setup code.txt");
const bin = (name) => (name === "node" ? process.execPath : resolve("node_modules/.bin", name));
const deployScript = fileURLToPath(new URL("deploy.mjs", import.meta.url));
const env = { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true", NEXT_TELEMETRY_DISABLED: "1" };

const say = (text) => console.log(`\n${text}`);
class Stop extends Error {}

function ask(question) {
  process.stdout.write(`\n${question} `);
  let line = "";
  const byte = Buffer.alloc(1);
  while (readSync(0, byte, 0, 1, null)) {
    if (byte[0] === 10) return line.trim();
    line += byte.toString("latin1");
  }
  throw new Stop("Stopped, because there was no answer.");
}

/** Runs a tool without letting it ask anything. */
function run(name, args) {
  const { status, stdout, stderr } = spawnSync(bin(name), args, { env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28 });
  return { ok: status === 0, out: stdout ?? "", all: `${stdout ?? ""}\n${stderr ?? ""}` };
}

function must(name, args, what) {
  const result = run(name, args);
  if (result.ok) return result.out;
  throw new Stop(`${result.all.trim().split("\n").slice(-30).join("\n")}\n\n${what} didn’t work. The lines above say why.`);
}

/** The first JSON value in some output, which can have notices around it. */
function json(text) {
  const start = text.search(/^[[{]/m);
  const end = Math.max(text.lastIndexOf("]"), text.lastIndexOf("}"));
  return JSON.parse(text.slice(start, end + 1));
}

const open = (url) => spawnSync(process.platform === "darwin" ? "open" : "xdg-open", [url], { stdio: "ignore" });

/** Asks before using a sign-in that was already on this computer, because it may belong to another business. */
function chooseAccount() {
  let who = run("wrangler", ["whoami", "--json"]);
  let isNew = false;
  for (;;) {
    if (!who.ok) {
      say("Next, sign in to Cloudflare. It runs your website and keeps your candidates’ details.\nNo account yet? Make a free one at https://dash.cloudflare.com/sign-up and confirm your email first.");
      ask("Press Return to open the Cloudflare sign-in page.");
      if (spawnSync(bin("wrangler"), ["login"], { env, stdio: "inherit" }).status !== 0) throw new Stop("The Cloudflare sign-in didn’t finish.");
      who = run("wrangler", ["whoami", "--json"]);
      if (!who.ok) throw new Stop("Cloudflare still says you aren’t signed in.");
      isNew = true;
    }
    const { email, accounts } = json(who.out);
    if (!accounts?.length) throw new Stop("This Cloudflare sign-in has no accounts to use.");
    if (accounts.length === 1 && isNew) return accounts[0];
    say(`You’re signed in to Cloudflare${email ? ` as ${email}` : ""}. Where should OpenRecruit go?`);
    accounts.forEach((a, i) => console.log(`  ${i + 1}. ${a.name}`));
    if (!isNew) console.log("  0. Sign in to a different Cloudflare account");
    for (;;) {
      const answer = ask("Type a number and press Return:");
      if (answer === "0" && !isNew) break;
      if (/^\d+$/.test(answer) && accounts[answer - 1]) return accounts[answer - 1];
    }
    who = { ok: false };
  }
}

const findDatabase = () => json(must("wrangler", ["d1", "list", "--json"], "Looking for your database")).find((d) => d.name === NAME)?.uuid;
const findKv = () => json(must("wrangler", ["kv", "namespace", "list"], "Looking for your sign-in storage")).find((n) => n.title === KV)?.id;

/** The names of its secrets, or null when the site isn't there yet. */
function secretsOf() {
  const result = run("wrangler", ["secret", "list", "--name", NAME]);
  if (result.ok) return json(result.out).map((s) => s.name);
  if (/not found/i.test(result.all)) return null;
  throw new Stop(`${result.all.trim()}\n\nCloudflare didn’t answer. Try again in a few minutes.`);
}

function makeBucket(account) {
  for (;;) {
    const result = run("wrangler", ["r2", "bucket", "create", BUCKET]);
    if (result.ok || /already (exists|own)|10004/i.test(result.all)) return;
    if (!/enable R2|10042/i.test(result.all)) throw new Stop(`${result.all.trim()}\n\nMaking the place for resume files didn’t work. The lines above say why.`);
    const page = `https://dash.cloudflare.com/${account.id}/r2`;
    say(`Cloudflare needs you to turn on R2, where resume files are kept. It has a free amount, but may ask for a card.\n${page}`);
    ask("Press Return to open that page.");
    open(page);
    ask("When R2 is on, come back here and press Return.");
  }
}

/** Letters and numbers that can't be mistaken for each other. About 98 bits. */
function newCode() {
  const letters = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => letters[randomInt(letters.length)]).join("")).join("-");
}

/** Saved before it is used, so it can't be lost if something fails afterwards. */
function setupCode(account) {
  const saved = existsSync(codeFile) ? readFileSync(codeFile, "utf8") : "";
  const old = saved.includes(account.id) && saved.match(/^Setup code: (\S+)$/m)?.[1];
  if (old) return old;
  const code = newCode();
  const text = `Setup code: ${code}\n\nThis signs you in to OpenRecruit if you are ever locked out. Keep a copy in a safe place, such as a password manager.\nAnyone who has it can sign in as you.\n\nCloudflare account: ${account.name} (${account.id})\n`;
  writeFileSync(codeFile, saved ? `${text}\n---\n\n${saved}` : text, { mode: 0o600 });
  return code;
}

function setup() {
  const account = chooseAccount();
  env.CLOUDFLARE_ACCOUNT_ID = account.id;

  const secrets = secretsOf();
  let database = findDatabase();
  if (secrets && !database) throw new Stop(`${account.name} already has something called “${NAME}” that this script didn’t make. Nothing was changed.`);
  say(secrets ? `Updating OpenRecruit on ${account.name}. Your candidates and settings stay as they are.` : `Setting up OpenRecruit on ${account.name}…`);

  if (!database) {
    must("wrangler", ["d1", "create", NAME], "Making your database");
    database = findDatabase();
  }
  // The Deploy button picks its own name for this, and a site must not switch to an empty one.
  let kv = findKv();
  if (!kv) {
    if (secrets) throw new Stop("This site was set up with the Deploy to Cloudflare button. Update it from your copy of the code on GitHub instead. Nothing was changed.");
    must("wrangler", ["kv", "namespace", "create", KV], "Making your sign-in storage");
    kv = findKv();
  }
  if (!database || !kv) throw new Stop("Cloudflare is still getting things ready. Wait a minute, then run the same command again.");
  makeBucket(account);

  const config = readFileSync("wrangler.jsonc", "utf8");
  const filled = config.replace("00000000-0000-0000-0000-000000000000", database).replace(/"id": "0{32}"/, `"id": "${kv}"`);
  if (/"0{8}-|"0{32}"/.test(filled) || filled === config) throw new Stop("The settings file wasn’t what this script expected. Nothing was put online.");
  writeFileSync("wrangler.jsonc", filled);

  say("Building your website. This is the slow part, often a few minutes…");
  must("opennextjs-cloudflare", ["build"], "Building your website");

  say("Putting it online…");
  must("wrangler", ["d1", "migrations", "apply", "DB", "--remote"], "Preparing your database");
  const code = secrets?.includes("SETUP_CODE") ? null : setupCode(account);
  const output = resolve("deployed.ndjson");
  env.WRANGLER_OUTPUT_FILE_PATH = output;
  const args = [deployScript];
  if (code) {
    writeFileSync("setup-secret.json", JSON.stringify({ SETUP_CODE: code }), { mode: 0o600 });
    args.push("--secrets-file", "setup-secret.json");
  }
  try {
    if (secrets) must("node", args, "Putting it online");
    else {
      // A new Cloudflare account has to pick its workers.dev name, which Cloudflare's own tool asks for.
      console.log("If Cloudflare asks for a workers.dev subdomain, answer yes and type your business name without spaces. It becomes part of your web address.");
      if (spawnSync(bin("node"), args, { env, stdio: "inherit" }).status !== 0) throw new Stop("Putting it online didn’t work. The lines above say why.");
    }
  } finally {
    rmSync("setup-secret.json", { force: true });
  }

  const targets = existsSync(output) ? readFileSync(output, "utf8").trim().split("\n").map((l) => JSON.parse(l)).findLast((e) => e.type === "deploy")?.targets ?? [] : [];
  const address = targets.find((t) => /^https:\/\/\S+$/.test(t));
  if (secrets) {
    say(`Done. OpenRecruit is up to date.${address ? `\n${address}` : ""}`);
    if (code) console.log(`\nYour site had no setup code, so it has a new one: ${code}\nIt’s also saved in ${codeFile}`);
    return;
  }
  say(`Done. Your website is online.\n\n  Setup code:  ${code}\n  Next step:   ${address ? `${address}/admin/setup` : "open your site’s address from above, and add /admin/setup"}\n\nThe code is also saved in ${codeFile}\nKeep a copy somewhere safe. It lets you back in if you are ever locked out.`);
  if (address) {
    ask("Press Return to open your site and finish. A new address can take a minute to work.");
    open(`${address}/admin/setup`);
  }
}

try {
  setup();
} catch (error) {
  if (!(error instanceof Stop)) throw error;
  console.error(`\n${error.message}\n\nYou can run the same command again. It carries on from what’s already done.`);
  process.exitCode = 1;
}
