"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { getApplicant } from "@/lib/applicants";
import { requireAdmin } from "@/lib/auth";
import { cleanKeyword } from "@/lib/filters";
import { addKeyword, findKeywords, readJob, removeKeyword, type KeywordCount } from "@/lib/keywords";
import { notifyAdmins } from "@/lib/live";
import { removeFile } from "@/lib/resume-files";
import type { CallResult } from "./call-actions";

function refresh() {
  revalidatePath("/admin", "layout");
  notifyAdmins();
}

async function find(id: number) {
  const admin = await requireAdmin();
  const { env } = getCloudflareContext();
  return { admin, env, email: Number.isSafeInteger(id) ? (await getApplicant(env.DB, id))?.current.email : undefined };
}
const gone: CallResult = { ok: false, message: "This candidate no longer exists." };

/** `nothing` means there was no resume or call to read. */
export async function makeKeywords(id: number): Promise<CallResult & { nothing?: boolean }> {
  const { env, email } = await find(id);
  if (!email) return gone;
  try {
    const found = await findKeywords(env, email);
    if (found === null) return { ok: false, message: "Add a resume or a call first.", nothing: true };
    refresh();
    return { ok: true, message: found ? "" : "Nothing in the resume or calls stood out as a keyword." };
  } catch (error) {
    console.error("Finding keywords failed:", error);
    return { ok: false, message: "The keywords couldn’t be made. Try again in a minute." };
  }
}

export async function saveKeyword(id: number, text: string): Promise<CallResult> {
  const { env, email } = await find(id);
  if (!email) return gone;
  const word = cleanKeyword(String(text));
  if (!word) return { ok: false, message: "Type a keyword first." };
  await addKeyword(env.DB, email, word);
  refresh();
  return { ok: true, message: "" };
}

export async function dropKeyword(id: number, word: string) {
  const { env, email } = await find(id);
  if (!email) return;
  await removeKeyword(env.DB, email, String(word));
  refresh();
}

export async function dropFile(id: number): Promise<CallResult> {
  const { admin, env, email } = await find(id);
  if (!email) return gone;
  await removeFile(env, email, admin);
  refresh();
  return { ok: true, message: "" };
}

export async function matchJob(text: string): Promise<{ words: KeywordCount[] } | { message: string }> {
  await requireAdmin();
  const job = String(text).trim().slice(0, 20_000);
  if (job.length < 20) return { message: "Paste the job description first." };
  try {
    const words = await readJob(getCloudflareContext().env, job);
    return words.length ? { words } : { message: "No keywords stood out. Try adding more about the work." };
  } catch (error) {
    console.error("Reading a job failed:", error);
    return { message: "The job couldn’t be read. Try again in a minute." };
  }
}
