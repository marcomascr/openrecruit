"use server";

import { handleSignIn, type LoginState } from "@/lib/sign-in";

export async function signIn(previous: LoginState, form: FormData) {
  return handleSignIn("applicant", previous, form);
}
