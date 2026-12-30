import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";
import { readFileSync } from "node:fs";

// See lib/flags.ts.
const open = process.env.NODE_ENV === "development" || /^\s*"ORIENTATION":\s*"on"/m.test(readFileSync("wrangler.jsonc", "utf8"));

const config: NextConfig = {
  env: { NEXT_PUBLIC_ORIENTATION: open ? "on" : "off" },
  // Old links and ads still lead to /training. Unlike a redirect in the page, this one keeps their campaign labels.
  redirects: async () => (open ? [] : [{ source: "/training", destination: "/", permanent: false }]),
  images: { formats: ["image/avif", "image/webp"] },
};

export default config;

// Gives `next dev` a local copy of the D1 database.
if (process.env.NODE_ENV === "development") initOpenNextCloudflareForDev();
