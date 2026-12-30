import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { isImportSource, parseImport } from "@/lib/import";
import { currentByEmail } from "@/lib/applicants";
import { saveImport } from "@/lib/import-candidate";
import { findKeywords } from "@/lib/keywords";
import { makeDraft } from "@/lib/make-resume";
import { notifyAdmins } from "@/lib/live";
import { MAX_FILE_BYTES, saveFile } from "@/lib/resume-files";
import { sha256 } from "@/lib/session";
import { lookupZip } from "@/lib/zip";

/** Shown in the timeline as who added them. */
const SCRIPT = "Resume script";

/**
 * Where scripts/watch-resumes.mjs sends each person. Its key can only add people: nothing here
 * reads, changes, or deletes a candidate, or says more about one than that they exist.
 */
export async function POST(request: Request) {
  const { env } = getCloudflareContext();
  const say = (result: string, message: string, status = 200) => Response.json({ result, message }, { status, headers: { "Cache-Control": "no-store" } });
  const wanted = env.IMPORT_KEY?.trim();
  if (!wanted || wanted.length < 32) return say("error", "The key isn’t set up on the site.", 503);
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "").trim() ?? "";
  // Compares hashes, so the time it takes says nothing about the key.
  if ((await sha256(given)) !== (await sha256(wanted))) return say("error", "Wrong key.", 401);
  if (Number(request.headers.get("content-length")) > MAX_FILE_BYTES + 1_000_000) return say("problem", "The resume is over 10 MB.");

  let row: Record<string, unknown>, form: FormData;
  try {
    form = await request.formData();
    row = Object(JSON.parse(String(form.get("person"))));
  } catch {
    return say("error", "That request couldn’t be read.", 400);
  }
  const file = form.get("file");
  const source = form.get("source");
  if (!isImportSource(source) || !(file instanceof File)) return say("error", "That request couldn’t be read.", 400);
  if (file.size > MAX_FILE_BYTES) return say("problem", "The resume is over 10 MB.");
  const parsed = parseImport(row, lookupZip);
  if ("problem" in parsed) return say("problem", parsed.problem);

  const { email } = parsed.data;
  const { result } = await saveImport(env, parsed.data, source, form.get("contacted") === "yes", SCRIPT);
  if (result === "known") {
    // Someone this script added a moment ago, when the connection broke before the resume was saved.
    const unfinished = await env.DB.prepare(
      `SELECT 1 FROM activity WHERE email = ?1 AND admin = ?2 AND kind = 'note' AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 hour')
         AND NOT EXISTS (SELECT 1 FROM resume_files WHERE email = ?1) AND NOT EXISTS (SELECT 1 FROM activity WHERE email = ?1 AND body = 'Removed the resume file')`,
    ).bind(email, SCRIPT).first();
    if (!unfinished) return say("known", "Already a candidate, not changed.");
  }

  // They are a candidate now, so from here a problem is only worth a mention.
  let message = "";
  try {
    const saved = await saveFile(env, email, file.name, await file.arrayBuffer(), SCRIPT, String(form.get("text") ?? ""));
    if (!saved) message = "The resume isn’t a PDF or Word file, so it wasn’t saved.";
    else if (!saved.readable) message = "The resume has no text to search.";
    else {
      const person = await currentByEmail(env.DB, email);
      const tasks = await Promise.allSettled([findKeywords(env, email), person && makeDraft(env, person, true)]);
      const without = ["keywords", "clean resume"].filter((what, i) => {
        const task = tasks[i];
        if (task.status === "rejected") console.error(`Making the ${what} failed:`, task.reason);
        return task.status === "rejected";
      });
      if (without.length) message = `No ${without.join(" or ")} yet. Make them on their page.`;
    }
  } catch (error) {
    console.error("Saving a resume failed:", error);
    message = "The resume wasn’t saved. Add it on their page.";
  }
  revalidatePath("/admin", "layout");
  notifyAdmins();
  return say("added", message);
}
