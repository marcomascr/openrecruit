import { getCloudflareContext } from "@opennextjs/cloudflare";
import { requireAdmin } from "@/lib/auth";
import { upcomingCalls } from "@/lib/calls";
import { formatPhone } from "@/lib/contact";
import { loadSite } from "@/lib/settings";

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
const escape = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
/** Calendar files allow 75 bytes a line. Longer ones continue after a space. */
const fold = (line: string) => line.match(/.{1,36}/gu)?.join("\r\n ") ?? "";

/** A calendar file for one scheduled call or reminder, with an alert 10 minutes before. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  const { env } = getCloudflareContext();
  const site = await loadSite(env);
  const call = (await upcomingCalls(env.DB)).find((c) => c.id === id);
  if (!call) return new Response("This call is no longer scheduled.", { status: 404 });
  const title = `${call.kind === "reminder" ? "Follow up with" : "Call"} ${call.name}`;
  const start = new Date(call.at);
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${escape(site.name)}//Admin//EN`, "BEGIN:VEVENT",
    `UID:call-${call.id}@${new URL(site.url).host}`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + 30 * 60_000))}`,
    `SUMMARY:${escape(title)}`,
    `DESCRIPTION:${escape([formatPhone(call.phone), call.note, `${site.url}/admin/applicants/${call.applicant}`].filter(Boolean).join("\n"))}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escape(title)}`, "TRIGGER:-PT10M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return new Response(`${lines.map(fold).join("\r\n")}\r\n`, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="call-${call.id}.ics"`, "Cache-Control": "private, no-store" },
  });
}
