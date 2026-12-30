import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default {
  // Pages read the business's name on each visit, and nothing is made again later, so the cache can live in static assets.
  ...defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache }),
  // `npm run build` runs OpenNext, so OpenNext has to be told how to build the pages themselves.
  buildCommand: "npx next build",
};
