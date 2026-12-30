import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getUpdates } from "@/lib/applicants";
import { getSessionEmail } from "@/lib/auth";

const headers = { "Cache-Control": "private, no-store" };

/** Polled by open admin pages. Answers 401 instead of redirecting, so the page can say what happened. */
export async function GET(request: Request) {
  if (!(await getSessionEmail("admin"))) return Response.json({ error: "Signed out" }, { status: 401, headers });
  const after = new URL(request.url).searchParams.get("after") ?? "";
  if (!/^\d{1,15}$/.test(after)) return Response.json({ error: "Expected a number in `after`" }, { status: 400, headers });
  return Response.json(await getUpdates(getCloudflareContext().env.DB, Number(after)), { headers });
}
