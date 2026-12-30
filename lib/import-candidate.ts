import "server-only";
import { revalidatePath } from "next/cache";
import { addApplication, currentByEmail, setStatus } from "./applicants";
import type { Application } from "./application";
import { importSources, type ImportSource } from "./import";
import { notifyAdmins } from "./live";
import { linkApplication } from "./orientation";

/** Saves someone from a resume, or finds the candidate they already are. Sends no email. */
export async function saveImport({ DB }: CloudflareEnv, a: Application, source: ImportSource, contacted: boolean, admin: string) {
  const known = await currentByEmail(DB, a.email);
  if (known) return { result: "known" as const, id: known.id };
  const id = await addApplication(DB, a, { heardFrom: source, utmSource: null, utmMedium: null, utmCampaign: null });
  await DB.prepare("INSERT INTO activity (email, admin, kind, body) VALUES (?, ?, 'note', ?)").bind(a.email, admin, `Imported from a resume. Source: ${importSources[source]}.`).run();
  if (contacted) await setStatus(DB, [id], "contacted", admin);
  await linkApplication(DB, a).catch((error) => console.error("Linking an orientation failed:", error));
  revalidatePath("/admin", "layout");
  notifyAdmins();
  return { result: "added" as const, id };
}
