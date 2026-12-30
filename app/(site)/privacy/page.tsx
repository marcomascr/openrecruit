import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import { Clauses, PageShell } from "@/components/PageShell";
import { orientationOpen } from "@/lib/flags";
import { canEmail } from "@/lib/settings";
import { getSite } from "@/lib/site-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How we handle information from this website and from people who contact us.",
  alternates: { canonical: "/privacy" },
};

export default async function Privacy() {
  const site = await getSite();
  const emailOn = canEmail(getCloudflareContext().env, site);
  return (
    <PageShell title="Privacy Policy" intro="This policy covers this website, candidate applications, and emails you send us.">
      <Clauses
        items={[
          { title: "What this website collects", body: <p>This website has no advertising or analytics, and it does not set tracking cookies. {emailOn && "If you sign in to manage your application, we set cookies that only keep you signed in, for up to 7 days. "}Our hosting provider processes technical data, such as IP addresses, to operate the site and limit abuse of the application form. If the link you arrive by carries campaign labels, such as the name of a job board or an ad, your browser keeps those labels until you close the tab. We receive them only if you apply.</p> },
          { title: "What you send us", body: <p>When you apply, we store your name, email, phone number, ZIP code, city, state, languages you speak, license status, license number if you give one, years of experience, how you heard about us if you tell us, and any campaign labels from the link you arrived by. If you ask us to by phone or in person, our team can enter these details for you. Our team may add notes and a hiring stage to your record. If you send us a resume, we keep it with your record and may use it to draft a clean version. We may also label your record with keywords, such as skills and certifications, taken from your resume. Deleting your application deletes all of these from this site. If you email us, we receive your address and whatever you include. Please do not email Social Security numbers, bank details, or copies of identity documents.</p> },
          ...(orientationOpen
            ? [{ title: "Day One Ready orientation", body: <p>The orientation keeps your place on your own device. If you choose a language, a cookie remembers it. If you give us your name, phone number and ZIP code, we store them with the sections you complete, use them to contact you about helper jobs, and set a cookie so this device keeps saving your progress for up to 180 days. If your details match an application, or you apply or sign in, our team sees your progress with your record, and deleting your application deletes it. If you never apply, write to us and we’ll delete it.</p> }]
            : []),
          { title: "Video interviews", body: <p>If we invite you to a video interview, the video and sound go between your device and your interviewer’s computer. They pass through our hosting provider, Cloudflare, only when a network blocks a direct connection. We don’t record them. Your interviewer’s computer writes down what is said to help with notes, and we keep the notes the interviewer saves with your application.</p> },
          { title: "How we use it", body: <p>We use what you send to reply, consider candidate applications, and connect candidates with electrical contractors. Applying as a candidate means your relevant details may be shared with contractors for hiring purposes. We use Cloudflare to host the site and store applications{emailOn && ", and Resend to send email, including application confirmations and sign-in codes"}. We use Cloudflare’s AI service to read resumes, draft clean versions, and suggest keywords. A person reviews each draft before it is shared.</p> },
          { title: "Your choices", body: <p>{emailOn ? <>You can <a className="text-black underline underline-offset-4" href="/account">sign in</a> to see, correct, or delete your application at any time. For anything else, write to</> : "To see, correct, or delete your application, write to"} <a className="text-black underline underline-offset-4" href={`mailto:${site.candidateEmail}`}>{site.candidateEmail}</a>.</p> },
        ]}
      />
    </PageShell>
  );
}
