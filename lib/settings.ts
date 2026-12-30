import { cleanEmail } from "./application";
import { defaultSite, type Site } from "./site";

// The Worker entry could use this file too, so keep Next.js imports out of it. Pages use getSite in site-page.ts.

type Env = Pick<CloudflareEnv, "DB">;
export type SiteDetails = Omit<Site, "ready" | "description" | "emailOnFor">;

/** The business behind this site, or the defaults for whatever isn't saved yet. */
export async function loadSite({ DB }: Env): Promise<Site> {
  const { results } = await DB.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  const saved = Object.fromEntries(results.filter((r) => Object.hasOwn(defaultSite, r.key)).map((r) => [r.key, r.value]));
  return { ...defaultSite, ...saved, ready: !!saved.name };
}

export const saveStatements = (DB: CloudflareEnv["DB"], details: Partial<SiteDetails & Pick<Site, "emailOnFor">>) =>
  Object.entries(details).map(([key, value]) => DB.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").bind(key, value));

/** Everything a first test email needs: a Resend key and an address to send from. */
export const canTryEmail = (env: Pick<CloudflareEnv, "RESEND_API_KEY">, site: Pick<Site, "fromEmail">) => !!env.RESEND_API_KEY && !!site.fromEmail;

/** Email stays off, and everything that needs it stays hidden, until Resend has accepted an email from this address. */
export const canEmail = (env: Pick<CloudflareEnv, "RESEND_API_KEY">, site: Pick<Site, "fromEmail" | "emailOnFor">) => canTryEmail(env, site) && site.emailOnFor === site.fromEmail;

/** Text on one line. Line breaks and hidden characters have no place in a name, and could break an email's headers. */
const line = (value: unknown, max: number) => String(value ?? "").replace(/[\p{Cc}\p{Cf}\u2028\u2029]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, max);

/** "example.com/" and "https://Example.com" both become "https://example.com". Null when it isn't a web address. */
export function cleanSiteUrl(value: unknown): string | null {
  const text = line(value, 200);
  if (!text) return null;
  const full = /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`;
  if (!URL.canParse(full)) return null;
  const { protocol, hostname, origin, pathname, search, username } = new URL(full);
  if (username || search || pathname !== "/") return null;
  if (hostname === "localhost") return origin;
  return protocol === "https:" && hostname.includes(".") ? origin : null;
}

export type SettingsErrors = Partial<Record<keyof SiteDetails, string>>;

/** Checks the settings form. The addresses fall back to the recruiter's, so only one has to be given. */
export function parseDetails(form: Pick<FormData, "get">): { data: SiteDetails } | { errors: SettingsErrors } {
  const errors: SettingsErrors = {};
  const email = (name: keyof SiteDetails) => {
    if (!line(form.get(name), 300)) return null;
    const address = cleanEmail(form.get(name));
    if (!address) errors[name] = "Enter an email address like name@example.com.";
    return address;
  };
  const name = line(form.get("name"), 60);
  if (!name) errors.name = "Enter the name of your business.";
  const url = cleanSiteUrl(form.get("url"));
  if (!url) errors.url = "Enter a web address like https://example.com.";
  const recruiterEmail = email("recruiterEmail");
  if (!recruiterEmail) errors.recruiterEmail ??= "Enter your email address.";
  const candidateEmail = email("candidateEmail"), contractorEmail = email("contractorEmail"), fromEmail = email("fromEmail");
  if (Object.keys(errors).length) return { errors };
  return {
    data: {
      name,
      url: url!,
      slogan: line(form.get("slogan"), 120) || defaultSite.slogan,
      recruiterEmail: recruiterEmail!,
      candidateEmail: candidateEmail ?? recruiterEmail!,
      contractorEmail: contractorEmail ?? recruiterEmail!,
      fromEmail: fromEmail ?? "",
    },
  };
}
