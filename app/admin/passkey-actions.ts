"use server";

import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { finishAdding, removePasskey, startAdding } from "@/lib/passkeys";

export async function beginPasskey() {
  return startAdding(await requireAdmin());
}

export async function savePasskey(name: string, response: RegistrationResponseJSON) {
  const admin = await requireAdmin();
  const label = String(name).trim().slice(0, 60) || "Passkey";
  const saved = await finishAdding(admin, label, response).catch((error) => {
    console.error("Adding a passkey failed:", error);
    return false;
  });
  if (saved) revalidatePath("/admin", "layout");
  return saved;
}

export async function deletePasskey(id: string) {
  await removePasskey(await requireAdmin(), String(id));
  revalidatePath("/admin", "layout");
}
