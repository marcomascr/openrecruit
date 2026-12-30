import type { MetadataRoute } from "next";
import { orientationOpen } from "@/lib/flags";
import { getSite } from "@/lib/site-page";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getSite();
  return ["", ...(orientationOpen ? ["/training"] : []), "/apply", "/es/apply", "/contact", "/privacy", "/terms", "/photo-credits"].map((path) => ({ url: `${site.url}${path}` }));
}
