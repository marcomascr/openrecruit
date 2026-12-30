import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { connection } from "next/server";
import { cache } from "react";
import { loadSite } from "./settings";

/**
 * The business behind this site, for pages. Read once per request, and never while building, because the build
 * doesn't know whose site it is. Actions, routes, and anything after the response use `loadSite` instead.
 */
export const getSite = cache(async () => {
  await connection();
  return loadSite(getCloudflareContext().env);
});
