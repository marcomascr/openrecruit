"use server";

import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { redirect } from "next/navigation";
import { finishPasskeySignIn, startPasskeySignIn } from "@/lib/passkeys";
import { handleSignIn, tooManyTries, type LoginState } from "@/lib/sign-in";

export async function signIn(previous: LoginState, form: FormData) {
  return handleSignIn("admin", previous, form);
}

export async function beginPasskeySignIn() {
  const limited = await tooManyTries();
  return limited ? { error: limited } : { options: await startPasskeySignIn() };
}

export async function completePasskeySignIn(response: AuthenticationResponseJSON) {
  const limited = await tooManyTries();
  if (limited) return { error: limited };
  const ok = await finishPasskeySignIn(response).catch((error) => {
    console.error("Passkey sign-in failed:", error);
    return false;
  });
  if (!ok) return { error: "That passkey didn’t work. Get a code by email instead." };
  redirect("/admin");
}
