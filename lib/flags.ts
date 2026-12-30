/**
 * True when the Day One Ready orientation is open to everyone. Set "ORIENTATION" in wrangler.jsonc to "on" or "off", then deploy.
 * next.config.ts reads it while building, so every page, menu and link agrees. It is always on under `npm run dev`.
 */
export const orientationOpen = process.env.NEXT_PUBLIC_ORIENTATION === "on";
