import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";
import { SignInScreen } from "@/components/SignInScreen";
import { links } from "@/lib/site";
import panelboard from "@/public/photos/panelboard.jpg";
import { signIn } from "./actions";

export const metadata: Metadata = {
  title: "Applicant Sign In",
  description: "Sign in with a code sent to your email to update your application.",
  robots: { index: false },
};

export default function Login() {
  return (
    <SignInScreen
      title="Applicant sign in."
      photo={panelboard}
      footer={
        <p className="text-muted">
          Haven’t applied yet? <Link href={links.apply} className="text-black underline underline-offset-4">Apply as a candidate</Link>
        </p>
      }
    >
      <LoginForm action={signIn} emailLabel="Email you applied with" condition={["there’s an application for"]} loginPath="/login" />
    </SignInScreen>
  );
}
