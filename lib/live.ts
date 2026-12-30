import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Tells every open admin page to fetch the latest. Never fails or delays the change that called it. */
export function notifyAdmins() {
  // `next dev` can't run Durable Objects. Admin pages check every few seconds there instead.
  if (process.env.NODE_ENV === "development") return;
  const { env, ctx } = getCloudflareContext();
  const send = async () => env.ADMIN_FEED.getByName("main").notify();
  ctx.waitUntil(send().catch((error) => console.error("Live update failed:", error)));
}
