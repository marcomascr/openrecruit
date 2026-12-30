import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { getApplicant } from "@/lib/applicants";
import { requireAdmin } from "@/lib/auth";
import { notifyAdmins } from "@/lib/live";
import { MAX_FILE_BYTES, openFile, saveFile } from "@/lib/resume-files";

type Context = { params: Promise<{ id: string }> };

async function find({ params }: Context) {
  const id = Number((await params).id);
  const { env } = getCloudflareContext();
  return { env, person: Number.isSafeInteger(id) ? (await getApplicant(env.DB, id))?.current : undefined };
}

export async function GET(_: Request, context: Context) {
  await requireAdmin();
  const { env, person } = await find(context);
  const file = person && (await openFile(env, person.email));
  if (!file) return new Response("There is no resume file here.", { status: 404 });
  return new Response(file.bytes, {
    headers: {
      "Content-Type": file.mime,
      // Browsers show a PDF themselves. A Word file has to be saved.
      "Content-Disposition": `${file.type === "pdf" ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}

/** A route rather than an action, because actions only take 1 MB. */
export async function PUT(request: Request, context: Context) {
  const admin = await requireAdmin();
  const say = (message: string, status: number) => Response.json({ ok: status === 200, message }, { status });
  if (request.headers.get("sec-fetch-site") !== "same-origin") return say("Upload from the candidate’s page.", 403);
  const tooBig = () => say("That file is over 10 MB. Save a smaller copy and try again.", 413);
  if (Number(request.headers.get("content-length")) > MAX_FILE_BYTES) return tooBig();
  const { env, person } = await find(context);
  if (!person) return say("This candidate no longer exists.", 404);
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > MAX_FILE_BYTES) return tooBig();
  let name = "";
  try {
    name = decodeURIComponent(request.headers.get("x-file-name") ?? "");
  } catch {
    // An unreadable name gets a plain one.
  }
  try {
    const saved = await saveFile(env, person.email, name, bytes, admin);
    if (!saved) return say("Choose a PDF or a Word file that ends in .docx.", 415);
    revalidatePath("/admin", "layout");
    notifyAdmins();
    return Response.json({ ok: true, ...saved });
  } catch (error) {
    console.error("Saving a resume failed:", error);
    return say("The file couldn’t be saved. Try again in a minute.", 500);
  }
}
