// Watches Downloads for resumes and adds each person to the candidates page.
//   npm run resumes
// It asks where the resumes are from. These answer ahead of time:
//   --source indeed|ziprecruiter|other   --contacted | --not-contacted   --existing | --new-only
//   --folder <path>   --site <address>   (needed, unless SITE_URL is set)
//   --collect         adds nobody, and puts everyone in the file for the Import page instead
// People with something missing go in that file too. The resumes are never changed or moved.
import { execFile } from "node:child_process";
import { readdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs, promisify } from "node:util";
import { readKey } from "./import-key.mjs";
import { parseResume } from "./resume-parser.mjs";

const run = promisify(execFile);
const options = parseArgs({
  options: { source: { type: "string" }, contacted: { type: "boolean" }, "not-contacted": { type: "boolean" }, existing: { type: "boolean" }, "new-only": { type: "boolean" }, folder: { type: "string" }, site: { type: "string" }, collect: { type: "boolean" } },
}).values;
const folder = path.resolve(options.folder ?? path.join(homedir(), "Downloads"));
const site = new URL(options.site ?? process.env.SITE_URL ?? "http://localhost:3000").origin;
/** What was done with each file, so nobody is sent twice, or comes back after being deleted. */
const ledger = path.join(folder, ".recruiter-resumes.json");
const output = path.join(folder, "recruiter-candidates.json");
const MAX_BYTES = 10_000_000;
const WANTED = /^resume.*\.(pdf|docx)$/i;

async function textOf(file) {
  const limits = { maxBuffer: 20_000_000, timeout: 30_000 };
  const { stdout } = /\.pdf$/i.test(file) ? await run("pdftotext", ["-layout", "-enc", "UTF-8", file, "-"], limits) : await run("textutil", ["-convert", "txt", "-stdout", file], limits);
  return stdout;
}

async function load() {
  let text;
  try {
    text = await readFile(output, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  try {
    const { people } = JSON.parse(text);
    if (Array.isArray(people)) return people;
  } catch {}
  throw new Error(`${output} isn't a file this script made. Move it somewhere else and start again.`);
}

async function save(people) {
  // Written beside it first, so stopping halfway never leaves a broken file.
  const draft = `${output}.part`;
  await writeFile(draft, JSON.stringify({ version: 1, people }), { mode: 0o600 });
  await rename(draft, output);
}

const labels = { name: "name", email: "email", phone: "phone", state: "location" };
const sources = { indeed: "Indeed", ziprecruiter: "ZipRecruiter", other: "Other" };
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

async function readLedger() {
  try {
    return JSON.parse(await readFile(ledger, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw new Error(`${ledger} can't be read. Delete it to start over. People who are already candidates will be skipped.`);
  }
}
async function remember(name, modified) {
  const all = await readLedger();
  all[site] = { ...all[site], [name]: modified };
  await writeFile(`${ledger}.part`, JSON.stringify(all), { mode: 0o600 });
  await rename(`${ledger}.part`, ledger);
}

/** Puts someone in the file for the Import page. A newer resume from the same person replaces the older one. */
async function keep(found, name, modified, bytes) {
  const people = (await load()).filter((p) => p.file.name !== name && !(found.email && p.email === found.email));
  await save([...people, { ...found, file: { name, modified, data: bytes.toString("base64") } }]);
}

/** What the site did with one person. "later" means it couldn't be reached. */
async function send(found, name, bytes, text, answers) {
  const form = new FormData();
  form.set("person", JSON.stringify(Object.fromEntries(Object.entries(found).map(([k, v]) => [k, v ?? ""]))));
  form.set("source", answers.source);
  form.set("contacted", answers.contacted ? "yes" : "no");
  // Keeps the lines of the resume apart, which reads better than what the site gets from the file.
  form.set("text", text.replace(/[ \t]{2,}/g, "  ").replace(/\n{3,}/g, "\n\n").slice(0, 200_000));
  form.set("file", new Blob([bytes]), name);
  let response, body;
  try {
    response = await fetch(`${site}/api/import`, { method: "POST", headers: { Authorization: `Bearer ${answers.key}` }, body: form, redirect: "error", signal: AbortSignal.timeout(180_000) });
    body = await response.json();
  } catch {
    if (response?.status === 404) stop(`${site} doesn't have the import yet. Run: npm run deploy`);
    return { result: "later", message: "" };
  }
  if (response.status === 401 || response.status === 503) stop(`${site} didn't accept the key. Run: npm run resumes:setup`);
  return response.ok ? body : { result: "later", message: body.message ?? "" };
}

async function ask() {
  const key = options.collect ? null : readKey();
  if (!options.collect && !key) stop("There's no key yet. Run this once: npm run resumes:setup");
  if (options.source && !Object.hasOwn(sources, options.source)) stop(`--source has to be one of: ${Object.keys(sources).join(", ")}`);
  let { source, contacted } = options;
  if (options["not-contacted"]) contacted = false;
  let existing = options.existing || options.collect ? true : options["new-only"] ? false : undefined;
  const done = (await readLedger())[site] ?? {};
  const here = [];
  for (const name of (await readdir(folder)).filter((n) => WANTED.test(n))) if (options.collect || !done[name]) here.push(name);
  if (!here.length) existing ??= true;
  if (!options.collect && (!source || contacted === undefined || existing === undefined)) {
    if (!process.stdin.isTTY) stop("Add --source, --contacted or --not-contacted, and --existing or --new-only.");
    const input = createInterface({ input: process.stdin, output: process.stdout });
    const choose = async (question, choices) => {
      for (;;) {
        const answer = (await input.question(question)).trim().toLowerCase();
        if (Object.hasOwn(choices, answer)) return choices[answer];
      }
    };
    const yesNo = { y: true, yes: true, n: false, no: false };
    source ??= await choose("Where are these resumes from? 1 Indeed, 2 ZipRecruiter, 3 Other: ", { 1: "indeed", 2: "ziprecruiter", 3: "other" });
    contacted ??= await choose("Have you contacted these people? y or n: ", yesNo);
    existing ??= await choose(`${here.length === 1 ? "1 resume is" : `${here.length} resumes are`} already in the folder: ${here.slice(0, 5).join(", ")}${here.length > 5 ? "…" : ""}. Add ${here.length === 1 ? "it" : "them"} too? y or n: `, yesNo);
    input.close();
  }
  return { key, source, contacted, skip: new Set(existing ? [] : here) };
}

/** Versions of files that were dealt with, or passed over, since this started. */
const seen = new Map();
const sizes = new Map();
const tries = new Map();

async function check(answers) {
  const done = options.collect ? Object.fromEntries((await load()).map((p) => [p.file.name, p.file.modified])) : ((await readLedger())[site] ?? {});
  for (const name of (await readdir(folder)).filter((n) => WANTED.test(n)).sort()) {
    const file = path.join(folder, name);
    const info = await stat(file).catch(() => null);
    if (!info?.isFile() || !info.size) continue;
    const modified = info.mtime.toISOString();
    const version = `${info.size} ${modified}`;
    if (answers.skip.has(name)) {
      seen.set(name, version);
      answers.skip.delete(name);
    }
    if (done[name] === modified || seen.get(name) === version) continue;
    // Waits until the size stays the same, so a download has finished.
    if (sizes.get(name) !== version) {
      sizes.set(name, version);
      continue;
    }
    const attempt = tries.get(name) ?? { count: 0, after: 0 };
    if (Date.now() < attempt.after) continue;
    if (info.size > MAX_BYTES) {
      seen.set(name, version);
      console.log(`✗ ${name}: over 10 MB, skipped`);
      continue;
    }
    let text = "";
    try {
      text = await textOf(file);
    } catch (error) {
      if (error.code === "ENOENT") throw new Error("pdftotext is missing. Install it with: brew install poppler");
      seen.set(name, version);
      console.log(`✗ ${name}: couldn't be opened, skipped`);
      continue;
    }
    const found = parseResume(text, name);
    const bytes = await readFile(file);
    const who = found.name ?? name;
    const missing = Object.keys(labels).filter((key) => !found[key]).map((key) => labels[key]);
    let why = missing.length ? `no ${missing.join(", ")} found${text.trim() ? "" : " (it may be a scan)"}` : "";
    if (!options.collect && !why) {
      const { result, message } = await send(found, name, bytes, text, answers);
      if (result === "later") {
        attempt.count++;
        if (attempt.count < 5) {
          tries.set(name, { ...attempt, after: Date.now() + 15_000 });
          console.log(`… ${who}: the site couldn't be reached. Trying again soon`);
          continue;
        }
        tries.delete(name);
        why = "the site couldn't be reached";
      } else if (result === "problem") why = message;
      else console.log(result === "known" ? `– ${who}: ${message}` : `✓ ${who} added.${message ? ` ${message}` : ""}`);
    }
    if (options.collect || why) {
      await keep(found, name, modified, bytes);
      console.log(options.collect && !why ? `✓ ${who}` : `! ${who}: ${why}. Finish on the Import page with ${output}`);
    }
    seen.set(name, version);
    if (!options.collect) await remember(name, modified);
  }
}

if (!/^https:/.test(site) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(site)) stop("The site's address has to start with https.");
const answers = await ask().catch((error) => stop(error.message));
console.log(`Watching ${folder} for files that start with "Resume"${options.collect ? "" : `. People are added to ${site}`}. Press Control-C to stop.`);
for (;;) {
  try {
    await check(answers);
  } catch (error) {
    stop(error.code === "EPERM" || error.code === "EACCES" ? `This terminal isn't allowed to read ${folder}. Allow it in System Settings, Privacy & Security, Files and Folders.` : error.message);
  }
  await new Promise((resolve) => setTimeout(resolve, 1500));
}
