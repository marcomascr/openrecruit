import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { PasskeySignIn } from "@/components/PasskeySignIn";
import { SignInScreen } from "@/components/SignInScreen";
import { getSite } from "@/lib/site-page";
import switchgear from "@/public/photos/switchgear-testing.jpg";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Admin Sign In", robots: { index: false, follow: false } };

export default async function AdminLogin() {
  if (!(await getSite()).ready) redirect("/admin/setup");
  return (
    <SignInScreen title="Admin sign in." photo={switchgear}>
      <LoginForm action={signIn} emailLabel="Work email" condition={["", " has admin access"]} loginPath="/admin/login" />
      <PasskeySignIn />
      <p className="mt-8 text-muted">Can’t get a code? <Link href="/admin/setup" className="text-black underline underline-offset-4">Use your setup code</Link></p>
    </SignInScreen>
  );
}
