import { formatExperience, formatLanguages, formatPlace, summarize, type Application } from "./application";
import { renderEmail, renderLetter } from "./email-template";
import { licenseGuidance, licensing } from "./licensing";
import { canEmail, loadSite } from "./settings";
import { links, type Site } from "./site";
import { formatSource, type Source } from "./source";

type Message = { to: string; subject: string; html: string; text: string; reply_to?: string };

/** `trying` is for the email that turns email on. */
async function send(env: CloudflareEnv, site: Site, message: Message, trying = false) {
  if (!trying && !canEmail(env, site)) throw new Error("Email is off. Turn it on in Settings.");
  if (!env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is not set");
  if (!site.fromEmail) throw new Error("There is no address to send from. Add one in Settings.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: `"${site.name.replace(/["\\]/g, "")}" <${site.fromEmail}>`, ...message }),
  });
  if (!response.ok) throw new Error(`Resend responded ${response.status}: ${await response.text()}`);
}

/** Tells the team about a new application. */
export async function sendApplicationAlert(env: CloudflareEnv, a: Application & Source, id: number) {
  const site = await loadSite(env);
  const place = formatPlace(a);
  const summary = `${place}, ${summarize(a)}`;
  await send(env, site, {
    to: site.recruiterEmail,
    reply_to: a.email,
    subject: `New applicant: ${a.name}, ${summary}`,
    ...renderEmail(site, {
      title: "New applicant.",
      preview: `${a.name}, ${summary}`,
      blocks: [
        {
          rows: [
            ["Name", a.name],
            ["Email", a.email, `mailto:${a.email}`],
            ["Phone", a.phone, `tel:${a.phone.replace(/[^\d+]/g, "")}`],
            ["Location", `${place}${a.zip ? ` ${a.zip}` : ""}`],
            ["Languages", formatLanguages(a.languages)],
            ["State license", a.licensed ? "Yes" : "No"],
            ...(a.licensed ? [["License number", a.licenseNumber ?? "Not given"] as [string, string]] : []),
            ["Experience", formatExperience(a.yearsExperience)],
            ["Source", formatSource(a) ?? "Not given"],
          ],
        },
        { button: "View Applicant", href: `${site.url}/admin/applicants/${id}` },
        { note: "Reply to this email to write to the applicant." },
      ],
    }),
  });
}

/**
 * Confirms an application to the person who sent it. Anyone can type any address into the form,
 * so this never repeats free text from it: strangers could use that to send their own message.
 */
export async function sendApplicationConfirmation(env: CloudflareEnv, a: Application) {
  const site = await loadSite(env);
  const first = a.name.split(" ")[0];
  const greeting = /^[\p{L}\p{M}'’-]{1,30}$/u.test(first) ? `Hi ${first}, thank you for applying.` : "Thank you for applying.";
  const place = licensing[a.state];
  await send(env, site, {
    to: a.email,
    reply_to: site.candidateEmail,
    subject: "We received your application",
    ...renderEmail(site, {
      title: "Application received.",
      preview: "We’ll contact you by phone or email if there’s a match.",
      blocks: [
        { text: `${greeting} We’ll contact you by phone or email if there’s a match.` },
        {
          rows: [
            ["Location", formatPlace(a)],
            ["Languages", formatLanguages(a.languages)],
            ["State license", a.licensed ? "Yes" : "No"],
            ["Experience", formatExperience(a.yearsExperience)],
          ],
        },
        ...(a.licensed
          ? []
          : [
              { heading: `Next: get licensed in ${place.name}` },
              { text: licenseGuidance(place) },
              { button: "See Licensing Steps", href: place.url },
              { note: `Opens ${place.agency}. Requirements and fees are set by the licensing authority, not by us.` },
            ]),
        { heading: "Something changed?" },
        { text: "Sign in with this email address to update or delete your application. There’s no password." },
        { button: "Update My Information", href: `${site.url}${links.account}` },
        { note: `Didn’t apply? Someone may have typed your address by mistake. Reply and we’ll remove it.` },
      ],
    }),
  });
}

/** Sends what an admin wrote to one candidate or contractor. Replies go to the recruiter. */
export async function sendLetter(env: CloudflareEnv, to: string, subject: string, body: string) {
  const site = await loadSite(env);
  await send(env, site, { to, reply_to: site.recruiterEmail, subject, ...renderLetter(body) });
}

export async function sendLoginCode(env: CloudflareEnv, to: string, code: string, minutes: number) {
  if (process.env.NODE_ENV === "development" && !env.RESEND_API_KEY) {
    console.log(`Sign-in code for ${to}: ${code}`);
    return;
  }
  const site = await loadSite(env);
  await send(env, site, {
    to,
    subject: `${code} is your ${site.name} sign-in code`,
    ...renderEmail(site, {
      title: "Your sign-in code.",
      preview: `It works for ${minutes} minutes.`,
      blocks: [
        { text: "Enter this code to finish signing in:" },
        { code },
        { text: `It works for ${minutes} minutes. We will never ask you for this code by phone or text.` },
        { note: "If you didn’t ask for it, you can ignore this email." },
      ],
    }),
  });
}

/** Sent when an admin turns email on. If Resend refuses it, email stays off. */
export async function sendTest(env: CloudflareEnv, to: string) {
  const site = await loadSite(env);
  await send(env, site, {
    to,
    subject: `Email works on ${site.name}`,
    ...renderEmail(site, { title: "Email works.", preview: "Your site can send email.", blocks: [{ text: "Your site can now send sign-in codes, tell you about new applicants, and confirm applications." }] }),
  }, true);
}
