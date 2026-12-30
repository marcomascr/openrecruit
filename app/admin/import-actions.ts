"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { requireAdmin } from "@/lib/auth";
import { isImportSource, parseImport, type ImportResult, type ImportRow } from "@/lib/import";
import { saveImport } from "@/lib/import-candidate";
import { lookupZip } from "@/lib/zip";

/** Adds one person from the Import page. Someone who is already a candidate stays as they are. */
export async function importCandidate(row: ImportRow, source: string, contacted: boolean): Promise<ImportResult> {
  const admin = await requireAdmin();
  if (!isImportSource(source)) return { result: "problem", message: "Choose where they came from." };
  const parsed = parseImport(row ?? {}, lookupZip);
  if ("problem" in parsed) return { result: "problem", message: parsed.problem };
  return saveImport(getCloudflareContext().env, parsed.data, source, contacted === true, admin);
}
