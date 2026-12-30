import { getCloudflareContext } from "@opennextjs/cloudflare";
import { checkAvailability } from "@/lib/availability";
import { findKeywords } from "@/lib/keywords";
import { notifyAdmins } from "@/lib/live";
import { receiveTranscript } from "@/lib/quo";

const MAX_BYTES = 5_000_000;

/** Quo sends calls, texts and finished transcripts here. Any answer other than 2xx makes it try again later. */
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return new Response("Too large", { status: 413 });
  const body = await request.text();
  try {
    const { env, ctx } = getCloudflareContext();
    const { status, added, callId, heard, texted } = await receiveTranscript(env, request.headers, body);
    if (added || texted) notifyAdmins();
    // `next dev` can't run Durable Objects.
    if (heard && process.env.NODE_ENV !== "development") await env.ADMIN_FEED.getByName("main").heardCall(heard);
    // After the reply, so Quo never waits on the AI. If it fails, the applicant page offers to try again.
    if (callId) {
      const check = async () => { if ((await checkAvailability(env, { call: callId })).read) notifyAdmins(); };
      const tag = async () => {
        const { results } = await env.DB.prepare("SELECT email FROM calls WHERE id = ? LIMIT 5").bind(callId).all<{ email: string }>();
        if (results.length) await Promise.all(results.map((r) => findKeywords(env, r.email)));
        notifyAdmins();
      };
      ctx.waitUntil(check().catch((error) => console.error("Checking availability failed:", error)));
      ctx.waitUntil(tag().catch((error) => console.error("Finding keywords failed:", error)));
    }
    return new Response(null, { status });
  } catch (error) {
    console.error("Saving a call transcript failed:", error);
    return new Response(null, { status: 500 });
  }
}
