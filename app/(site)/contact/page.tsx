import type { Metadata } from "next";
import { Button } from "@/components/Button";
import { PageShell } from "@/components/PageShell";
import { links } from "@/lib/site";
import { getSite } from "@/lib/site-page";

export const metadata: Metadata = {
  title: "Contact",
  description: "Apply as a candidate or request entry-level electrical talent for your company.",
  alternates: { canonical: "/contact" },
};

const request = {
  fields: ["Company name", "Your name and phone number", "Jobsite city and state", "Number of people needed", "Start date and type of work"],
  subject: "Talent request",
};
const requestHref = (to: string) => `mailto:${to}?subject=${encodeURIComponent(request.subject)}&body=${encodeURIComponent(
  request.fields.map((f) => `${f}: `).join("\r\n"),
)}`;

const section = "scroll-mt-10 border-t border-black pt-6";
const heading = "text-3xl font-medium tracking-[-0.035em] uppercase";
const email = "text-black underline underline-offset-4";

export default async function Contact() {
  const site = await getSite();
  return (
    <PageShell title="Let’s get to work.">
      <div className="grid gap-16 lg:grid-cols-2 lg:gap-12">
        <section id="contractors" aria-labelledby="contractors-title" className={section}>
          <h2 id="contractors-title" className={heading}>Request talent</h2>
          <p className="mt-4 max-w-md leading-relaxed text-muted">Tell us about the entry-level people you need and where the work is.</p>
          <h3 className="mt-10 font-medium">What to include</h3>
          <ul className="mt-3 border-b border-line">
            {request.fields.map((f) => (
              <li key={f} className="border-t border-line py-3">{f}</li>
            ))}
          </ul>
          <Button href={requestHref(site.contractorEmail)} className="mt-8">Email Your Request</Button>
          <p className="mt-5 text-muted">
            Or write to <a href={`mailto:${site.contractorEmail}`} className={email}>{site.contractorEmail}</a>
          </p>
        </section>
        <section id="candidates" aria-labelledby="candidates-title" className={section}>
          <h2 id="candidates-title" className={heading}>Apply as a candidate</h2>
          <p className="mt-4 max-w-md leading-relaxed text-muted">Fill in one short form. You can apply with or without a state license.</p>
          <Button href={links.apply} className="mt-8">Apply Now</Button>
          <p className="mt-5 text-muted">
            Questions? Write to <a href={`mailto:${site.candidateEmail}`} className={email}>{site.candidateEmail}</a>
          </p>
        </section>
      </div>
    </PageShell>
  );
}
