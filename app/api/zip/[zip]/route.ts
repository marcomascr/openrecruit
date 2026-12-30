import { lookupZip } from "@/lib/zip";

/** Tells the application form which city and state a ZIP code is in. Unknown ZIP codes return null. */
export async function GET(_: Request, { params }: { params: Promise<{ zip: string }> }) {
  const { zip } = await params;
  if (!/^\d{5}$/.test(zip)) return Response.json({ error: "Expected a 5-digit ZIP code" }, { status: 400 });
  return Response.json(lookupZip(zip), { headers: { "Cache-Control": "public, max-age=86400" } });
}
