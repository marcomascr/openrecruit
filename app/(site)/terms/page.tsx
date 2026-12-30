import type { Metadata } from "next";
import { Clauses, PageShell } from "@/components/PageShell";
import { orientationOpen } from "@/lib/flags";
import { getSite } from "@/lib/site-page";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that apply when you use this website.",
  alternates: { canonical: "/terms" },
};

export default async function Terms() {
  const { name } = await getSite();
  return (
    <PageShell title="Terms of Service" intro="These terms apply when you use this website.">
      <Clauses
        items={[
          { title: "Not a school", body: <p>{name} is not a school or a license program. Nothing on this website qualifies you to do electrical work or replaces the safety training your employer must give you.</p> },
          { title: "Safety", body: <p>Nothing on this website is an instruction to perform electrical work. Electrical work can cause serious injury or death and should be carried out only by qualified people, or under their supervision, in line with applicable codes and law.</p> },
          { title: "No guarantee of employment", body: <p>{orientationOpen ? "Completing the orientation or applying" : "Applying"} does not guarantee an interview or a job. Contractors make their own hiring decisions.</p> },
          { title: "Contractor responsibilities", body: <p>Contractors remain responsible for verifying qualifications, providing required safety training and supervision, and complying with employment law.</p> },
          { title: "Website content", body: <p>Text and branding on this website belong to {name}. Photographs belong to their credited owners and are used under license.</p> },
        ]}
      />
    </PageShell>
  );
}
