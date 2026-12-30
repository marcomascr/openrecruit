// Session checks shared by the Next.js app (lib/auth.ts) and the Worker entry (worker/index.ts).
// Keep Next.js imports out of this file.

export type Role = "applicant" | "admin";

export const roles = {
  applicant: { prefix: "", loginCookie: "login", sessionCookie: "session", path: "/", sessionTtl: 7 * 24 * 60 * 60 },
  admin: { prefix: "admin-", loginCookie: "admin_login", sessionCookie: "admin_session", path: "/admin", sessionTtl: 12 * 60 * 60 },
};

type AdminEnv = Pick<CloudflareEnv, "DB" | "ADMIN_EMAILS">;

/** Admins named in the optional ADMIN_EMAILS setting on Cloudflare. */
export const listedAdmins = (env: Pick<CloudflareEnv, "ADMIN_EMAILS">) => (env.ADMIN_EMAILS ?? "").toLowerCase().split(/[\s,]+/).filter(Boolean);

/** Admins are in the database, where the setup page and Settings add them, or in ADMIN_EMAILS. */
export const isAdmin = async (env: AdminEnv, email: string) =>
  listedAdmins(env).includes(email) || (await env.DB.prepare("SELECT 1 FROM admins WHERE email = ?").bind(email).first()) !== null;

export const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
export const sha256 = async (value: string) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));

/** The verified email address behind a session cookie, or null. */
export async function readSession(env: CloudflareEnv, role: Role, token: string | undefined) {
  if (!token) return null;
  const session = await env.AUTH.get<{ email: string }>(`${roles[role].prefix}session:${await sha256(token)}`, "json");
  if (!session) return null;
  // Checked on every request, so removing an admin locks them out at once.
  if (role === "admin" && !(await isAdmin(env, session.email))) return null;
  return session.email;
}
