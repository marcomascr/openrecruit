import { getCloudflareContext } from "@opennextjs/cloudflare";
import { exportApplicants } from "@/lib/applicants";
import { availabilityNames, formatExperience, formatLanguages, formatLicensed, statuses } from "@/lib/application";
import { requireAdmin } from "@/lib/auth";
import { parseFilters } from "@/lib/filters";
import { licensing } from "@/lib/licensing";
import { heardNames } from "@/lib/source";

/** Quotes a value, and stops spreadsheets from running applicant text as a formula. */
function cell(value: string | number | null) {
  const text = String(value ?? "");
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  await requireAdmin();
  const filters = parseFilters(new URL(request.url).searchParams);
  const people = await exportApplicants(getCloudflareContext().env.DB, filters);
  const rows = [
    ["Name", "Email", "Phone", "City", "State", "ZIP code", "Languages", "Licensed", "License number", "Years of experience", "Heard about us from", "Link source", "Link medium", "Link campaign", "Status", "Availability", "Keywords", "Last call (UTC)", "Applied (UTC)", "Updated (UTC)", ...(filters.near ? [`Miles from ${filters.near}`] : [])],
    ...people.map((p) => [p.name, p.email, p.phone, p.city, licensing[p.state].name, p.zip, p.languages && formatLanguages(p.languages), formatLicensed(p.licensed), p.licenseNumber, p.yearsExperience ?? formatExperience(null), p.heardFrom && heardNames[p.heardFrom], p.utmSource, p.utmMedium, p.utmCampaign, statuses[p.status], p.availability && availabilityNames[p.availability], p.keywords.join(", "), p.lastCall, p.createdAt, p.updatedAt, ...(filters.near ? [p.miles === null ? null : Math.round(p.miles)] : [])]),
  ];
  // The leading mark makes Excel read the file as UTF-8.
  return new Response(`\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="candidates-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
