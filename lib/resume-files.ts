import "server-only";
import type { D1Database, MarkdownDocument } from "@cloudflare/workers-types";

export const MAX_FILE_BYTES = 10_000_000;
const types = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
} as const;
export type FileType = keyof typeof types;
export type ResumeFile = { name: string; type: FileType; uploadedAt: string; readable: boolean };

/** Goes by what the file holds, because a name can say anything. */
function typeOf(bytes: Uint8Array, name: string): FileType | null {
  const start = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  if (start.includes("%PDF-")) return "pdf";
  // Word files are zip files, so this one needs the name too.
  return start.startsWith("PK\x03\x04") && /\.docx$/i.test(name) ? "docx" : null;
}

/** The file's text, or "" when there is none, such as in a scan. */
async function read(env: CloudflareEnv, bytes: ArrayBuffer, type: FileType) {
  const result = await env.AI.toMarkdown({ name: `resume.${type}`, blob: new Blob([bytes], { type: types[type] }) as unknown as MarkdownDocument["blob"] }, {
    // Pictures are skipped, so the AI never describes what someone looks like.
    conversionOptions: { pdf: { metadata: false, images: { convert: false } }, docx: { images: { convert: false } } },
  });
  if (result.format === "error") throw new Error(result.error);
  const text = result.data
    .replace(/^# resume\.\w+\s*/, "")
    .replace(/^## Metadata\n[\s\S]*?(?=^## Contents)/m, "")
    .replace(/^#+ (Contents|Page \d+)$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return tidy(text);
}

/** "" when there is too little to be a resume. */
const tidy = (text: string) => ((text.match(/\p{L}/gu)?.length ?? 0) < 40 ? "" : text.replace(/[^\P{C}\n\t]/gu, "").trim().slice(0, 200_000));

/** Saves a file as someone's resume, in place of any earlier one. Returns null if it isn't a PDF or Word file. Reads the file unless its text comes with it. */
export async function saveFile(env: CloudflareEnv, email: string, rawName: string, bytes: ArrayBuffer, admin: string, known = "") {
  const name = rawName.replace(/[\p{C}/\\"]/gu, "").trim().slice(-120) || "resume";
  const type = typeOf(new Uint8Array(bytes), name);
  if (!type) return null;
  const text = tidy(known) || await read(env, bytes, type).catch((error) => {
    console.error("Reading a resume failed:", error);
    return "";
  });
  const { DB, RESUMES } = env;
  const old = await keyOf(DB, email);
  const key = crypto.randomUUID();
  await RESUMES.put(key, bytes);
  await DB.batch([
    DB.prepare(
      `INSERT INTO resume_files (email, key, name, type, text, admin) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (email) DO UPDATE SET key = excluded.key, name = excluded.name, type = excluded.type, text = excluded.text, admin = excluded.admin, uploaded_at = excluded.uploaded_at`,
    ).bind(email, key, name, type, text, admin),
    DB.prepare("INSERT INTO activity (email, admin, kind, body) VALUES (?, ?, 'edit', ?)").bind(email, admin, `${old ? "Replaced the resume with" : "Added a resume:"} ${name}`),
  ]);
  if (old) await RESUMES.delete(old);
  return { name, readable: text !== "" };
}

const keyOf = (db: D1Database, email: string) => db.prepare("SELECT key FROM resume_files WHERE email = ?").bind(email).first<string>("key");

export async function removeFile({ DB, RESUMES }: CloudflareEnv, email: string, admin: string) {
  const key = await keyOf(DB, email);
  if (!key) return;
  await RESUMES.delete(key);
  await DB.batch([
    DB.prepare("DELETE FROM resume_files WHERE email = ? AND key = ?").bind(email, key),
    DB.prepare("INSERT INTO activity (email, admin, kind, body) VALUES (?, ?, 'edit', 'Removed the resume file')").bind(email, admin),
  ]);
}

export async function getFile(db: D1Database, email: string): Promise<ResumeFile | null> {
  const row = await db.prepare("SELECT name, type, uploaded_at, text <> '' AS readable FROM resume_files WHERE email = ?").bind(email).first<{ name: string; type: FileType; uploaded_at: string; readable: number }>();
  return row && { name: row.name, type: row.type, uploadedAt: row.uploaded_at, readable: row.readable === 1 };
}

export async function openFile({ DB, RESUMES }: CloudflareEnv, email: string) {
  const row = await DB.prepare("SELECT key, name, type FROM resume_files WHERE email = ?").bind(email).first<{ key: string; name: string; type: FileType }>();
  const object = row && (await RESUMES.get(row.key));
  return object ? { bytes: await object.arrayBuffer(), name: row.name, type: row.type, mime: types[row.type] } : null;
}
