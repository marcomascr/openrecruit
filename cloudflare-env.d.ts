import type { D1Database, ConversionRequestOptions, ConversionResponse, KVNamespace, MarkdownDocument, R2Bucket, RateLimit } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    AUTH: KVNamespace;
    /** Resume files. Private: only the admin pages read it. */
    RESUMES: R2Bucket;
    APPLY_LIMIT: RateLimit;
    LOGIN_LIMIT: RateLimit;
    /** The AdminFeed class in worker/index.ts. */
    ADMIN_FEED: { getByName(name: string): { notify(): Promise<void>; heardCall(event: import("./lib/live-call").CallEvent): Promise<void>; waiting(person: number): Promise<void>; currentCall(): Promise<import("./lib/live-call").LiveCall | null>; fetch(request: Request): Promise<Response> } };
    /** The VideoRoom class in worker/index.ts. One for each interview link. */
    VIDEO_ROOM: { getByName(name: string): { open(person: number, language: "en" | "es", until: number): Promise<void>; hostKey(): Promise<string>; info(): Promise<{ language: "en" | "es"; until: number } | null>; remove(): Promise<void>; fetch(request: Request): Promise<Response> } };
    /** Optional. Lets video through on networks that block direct calls. */
    TURN_KEY_ID?: string;
    TURN_KEY_API_TOKEN?: string;
    RESEND_API_KEY?: string;
    /** Signs in the first admin. At least 16 characters. See lib/setup.ts. */
    SETUP_CODE?: string;
    /** Optional. More admins, separated by commas, besides the ones added in Settings. */
    ADMIN_EMAILS?: string;
    /** Lets scripts/watch-resumes.mjs add people. See scripts/import-key.mjs. */
    IMPORT_KEY?: string;
    QUO_API_KEY?: string;
    /** Only set to test against a stand-in for Quo. */
    QUO_API_URL?: string;
    /** Workers AI */
    AI: { run(model: string, input: object): Promise<unknown>; toMarkdown(file: MarkdownDocument, options?: ConversionRequestOptions): Promise<ConversionResponse> };
  }
}
