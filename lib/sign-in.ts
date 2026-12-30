import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { cleanEmail } from "./application";
import { CODE_MINUTES, finishLogin, startLogin, type Role } from "./auth";
import { sendLoginCode } from "./email";
import { canEmail, loadSite } from "./settings";

export type LoginState = { step: "email" | "code"; email?: string; error?: string };

/** What to tell someone who is trying too often, or null. */
export async function tooManyTries() {
  const ip = (await headers()).get("cf-connecting-ip") ?? "unknown";
  const { success } = await getCloudflareContext().env.LOGIN_LIMIT.limit({ key: ip });
  return success ? null : "Too many tries from this connection. Wait a minute and try again.";
}

/** Handles both steps of the sign-in form: asking for a code, then checking it. `stay` keeps them signed in until they sign out. */
export async function handleSignIn(role: Role, previous: LoginState, form: FormData, stay = false): Promise<LoginState> {
  try {
    const { env } = getCloudflareContext();
    const limited = await tooManyTries();
    if (limited) return { ...previous, error: limited };

    if (form.get("intent") === "verify") {
      const result = await finishLogin(role, String(form.get("code") ?? "").replace(/\D/g, ""), stay);
      if (result === "wrong") return { ...previous, step: "code", error: "That code isn’t right. Check the newest email from us." };
      if (result === "expired") return { step: "email", email: previous.email, error: "That code has expired. Get a new one." };
    } else {
      const email = cleanEmail(form.get("email"));
      if (!email) return { step: "email", error: "Enter an email address like name@example.com." };
      const site = await loadSite(env);
      if (process.env.NODE_ENV === "production" && !canEmail(env, site)) {
        return { step: "email", email, error: role === "admin" ? "This site can’t send email yet. Use a passkey or your setup code." : `Sign-in isn’t ready yet. To change your application, write to ${site.candidateEmail}.` };
      }

      const login = await startLogin(role, email);
      if (login.limited) return { step: "email", email, error: "Too many codes requested for this address. Try again in an hour." };
      const { code } = login;
      // Sent after the response, so timing doesn't reveal whether the address has an application.
      if (code) after(() => sendLoginCode(env, email, code, CODE_MINUTES).catch((error) => console.error("Sign-in email failed:", error)));
      return { step: "code", email };
    }
  } catch (error) {
    console.error("Sign-in failed:", error);
    return { ...previous, error: `Sign-in isn’t working right now. Try again later.` };
  }
  redirect(role === "admin" ? "/admin" : "/account");
}
