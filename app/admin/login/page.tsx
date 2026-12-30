import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { PasskeySignIn } from "@/components/PasskeySignIn";
import { SignInScreen } from "@/components/SignInScreen";
import { canEmail } from "@/lib/settings";
import { getSite } from "@/lib/site-page";
import switchgear from "@/public/photos/switchgear-testing.jpg";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Admin Sign In", robots: { index: false, follow: false } };

export default async function AdminLogin() {
  const site = await getSite();
  if (!site.ready) redirect("/admin/setup");
  const emailOn = canEmail(getCloudflareContext().env, site);
  return (
    <SignInScreen title="Admin sign in." photo={switchgear} intro={emailOn ? undefined : "Use a passkey from this device, or your setup code."}>
      {emailOn && <LoginForm action={signIn} emailLabel="Work email" condition={["", " has admin access"]} loginPath="/admin/login" />}
      <PasskeySignIn />
      <p className="mt-8 text-muted">{emailOn ? "Can’t get a code?" : "No passkey here?"} <Link href="/admin/setup" className="text-black underline underline-offset-4">Use your setup code</Link></p>
    </SignInScreen>
  );
}
