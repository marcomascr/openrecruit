import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";
import { SignInScreen } from "@/components/SignInScreen";
import { canEmail } from "@/lib/settings";
import { links } from "@/lib/site";
import { getSite } from "@/lib/site-page";
import panelboard from "@/public/photos/panelboard.jpg";
import { signIn } from "./actions";

export const metadata: Metadata = {
  title: "Applicant Sign In",
  description: "Sign in with a code sent to your email to update your application.",
  robots: { index: false },
};

export default async function Login() {
  const site = await getSite();
  const emailOn = canEmail(getCloudflareContext().env, site);
  return (
    <SignInScreen
      title="Applicant sign in."
      photo={panelboard}
      intro={emailOn ? undefined : "Online sign-in isn’t available yet. We can still change or delete your application for you."}
      footer={
        <p className="text-muted">
          Haven’t applied yet? <Link href={links.apply} className="text-black underline underline-offset-4">Apply as a candidate</Link>
        </p>
      }
    >
      {emailOn ? (
        <LoginForm action={signIn} emailLabel="Email you applied with" condition={["there’s an application for"]} loginPath="/login" />
      ) : (
        <p>Write to <a href={`mailto:${site.candidateEmail}`} className="underline underline-offset-4">{site.candidateEmail}</a> from the address you applied with.</p>
      )}
    </SignInScreen>
  );
}
