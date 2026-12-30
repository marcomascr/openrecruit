import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import { SetupForm } from "@/components/admin/SetupForm";
import { SignInScreen } from "@/components/SignInScreen";
import { getOwner, MIN_CODE, setupCodeState } from "@/lib/setup";
import { getSite } from "@/lib/site-page";
import switchgear from "@/public/photos/switchgear-testing.jpg";
import { setUp } from "./actions";

export const metadata: Metadata = { title: "Set Up", robots: { index: false, follow: false } };

export default async function Setup() {
  await getSite(); // Keeps this page from being made while building
  const { env } = getCloudflareContext();
  const code = setupCodeState(env);
  const owner = await getOwner(env);
  if (code !== "ready") {
    return (
      <SignInScreen title="Add a setup code." photo={switchgear} intro={code === "short" ? `Your setup code is too short. It needs at least ${MIN_CODE} characters.` : "This site needs a setup code, so only you can finish setting it up."}>
        <ol className="max-w-md list-decimal space-y-3 pl-5 leading-relaxed">
          <li>Open <a href="https://dash.cloudflare.com/" className="underline underline-offset-4">your Cloudflare dashboard</a> and choose this site under Workers.</li>
          <li>Open Settings, then find Variables and Secrets.</li>
          <li>Add a secret named <code className="font-semibold">SETUP_CODE</code>. Make up at least {MIN_CODE} characters and keep a copy somewhere safe.</li>
          <li>Deploy the change, wait a minute, then load this page again.</li>
        </ol>
      </SignInScreen>
    );
  }
  return (
    <SignInScreen
      title={owner ? "Use your setup code." : "Set up your site."}
      photo={switchgear}
      intro={owner ? "It signs in the person who set up this site." : "Four answers, and your site is ready. You can change the rest later."}
    >
      <SetupForm action={setUp} first={!owner} />
    </SignInScreen>
  );
}
