import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { Button } from "@/components/Button";
import { OrientationSections } from "@/components/OrientationSections";
import { ui } from "@/content/orientation/ui";
import { orientationOpen } from "@/lib/flags";
import { links } from "@/lib/site";
import { canEmail } from "@/lib/settings";
import { getSite } from "@/lib/site-page";
import bender from "@/public/photos/conduit-bender.jpg";
import layoutTable from "@/public/photos/conduit-layout.jpg";
import hero from "@/public/photos/hero-panel-install.jpg";
import overhead from "@/public/photos/overhead-conduit.jpg";
import panelboard from "@/public/photos/panelboard.jpg";
import switchgear from "@/public/photos/switchgear-testing.jpg";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const connect = { title: "Connect", body: "Meet electrical contractors looking for motivated entry-level talent." };
const steps = orientationOpen
  ? [
      { title: "Get oriented", body: "Take a free online orientation. See what the job is like, and get to know the tools, the safety basics and the words people use." },
      { title: "Apply", body: "Fill out one short form. You don’t need experience or a resume." },
      connect,
    ]
  : [
      { title: "Apply", body: "Fill out one short form. You don’t need experience or a resume." },
      { title: "Hear from us", body: "We contact you by phone or email if there’s a match." },
      connect,
    ];

export default async function Home() {
  const site = await getSite();
  const emailOn = canEmail(getCloudflareContext().env, site);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: site.url,
    slogan: site.slogan,
    description: site.description,
    areaServed: "US",
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <section className="relative flex min-h-svh flex-col justify-end overflow-hidden bg-ink text-white">
        <Image
          src={hero}
          alt="An electrician on a ladder wiring above a row of commercial electrical panels"
          fill
          preload
          fetchPriority="high"
          sizes="(max-aspect-ratio: 3/2) 155vh, 100vw"
          className="object-cover object-[62%_30%] lg:object-[50%_20%]"
        />
        <div className="absolute inset-0 bg-black/50" />
        <div className="wrap relative pt-32 pb-12 md:pb-16">
          <p className="text-xs font-medium tracking-[0.06em] uppercase">Electrical Workforce Recruitment</p>
          <h1 className="mt-5 max-w-[10.5em] text-[clamp(2.375rem,min(5.7vw,10.5svh),6.5rem)] leading-[0.95] font-semibold tracking-[-0.045em] uppercase">
            {site.slogan}
          </h1>
          <p className="mt-7 max-w-xl text-base leading-relaxed text-pretty md:text-lg">
            {orientationOpen && "See what the job is like with a free online orientation. "}
            Connecting people who want to start in the trade with America’s electrical contractors.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href={links.apply} variant="primaryOnDark">Apply Now</Button>
            <Button href={links.contractors} variant="secondaryOnDark">Hire Talent</Button>
            {orientationOpen && <Link href={links.orientation} className="inline-flex min-h-12 items-center underline underline-offset-4 sm:px-3">Start the free orientation</Link>}
          </div>
        </div>
      </section>

      <section className="section wrap grid gap-8 lg:grid-cols-12">
        <h2 className="display lg:col-span-7">Start your career in electrical.</h2>
        <div className="reveal lg:col-span-5 lg:pt-2">
          <p className="lead text-muted">
            {orientationOpen
              ? "Our free orientation shows you what an electrician’s helper does before you step onto a jobsite. Apply when you’re ready, and we work to connect you with electrical contractors looking for their next team members."
              : "New to the trade? Tell us about yourself in one short form. We work to connect you with electrical contractors looking for their next team members."}
          </p>
          <p className="lead mt-6">{orientationOpen ? "Get oriented. Apply. Get connected." : "Apply once. Keep your details current. Get connected."}</p>
          <Button href={links.apply} className="mt-9">Start Your Journey</Button>
        </div>
      </section>

      <section aria-labelledby="how-title" className="wrap pb-20 md:pb-28 lg:pb-36">
        <h2 id="how-title" className="display">{orientationOpen ? "Preparation meets opportunity." : "How it works."}</h2>
        <ol className="mt-12 grid gap-x-10 md:mt-20 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="reveal border-t border-black pt-5 pb-12 md:pb-0">
              <span aria-hidden="true" className="block text-7xl font-light tracking-[-0.05em] tabular-nums lg:text-8xl">0{i + 1}</span>
              <h3 className="mt-8 text-2xl font-medium tracking-[-0.03em] uppercase md:mt-14">{step.title}</h3>
              <p className="mt-3 max-w-sm leading-relaxed text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <Band src={layoutTable} alt="Two electricians in hard hats working at a table beneath runs of metal conduit" className="aspect-[4/3] md:aspect-[2/1]" />

      {orientationOpen && (
        <section id="orientation" aria-labelledby="orientation-title" className="section bg-ink text-white">
          <div className="wrap grid gap-14 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 id="orientation-title" className="display">Know what to expect before your first day.</h2>
              <p className="lead mt-8 max-w-xl text-muted-dark">
                Day One Ready is a free online orientation for people who want to start as an electrician’s helper. Short screens, plain words, in English and Spanish.
              </p>
              <Button href={links.orientation} variant="primaryOnDark" className="mt-9">Start the Free Orientation</Button>
              <Image
                src={bender}
                alt="An electrician in work gloves standing at a hydraulic conduit bender"
                sizes="(max-width: 64rem) 100vw, 45vw"
                className="reveal mt-14 aspect-[3/2] w-full object-cover object-left lg:mt-20"
              />
            </div>
            <div className="lg:col-span-5 lg:col-start-8">
              <h3 className="sr-only">Sections</h3>
              <OrientationSections className="border-line-dark" muted="text-muted-dark" />
              <p className="mt-6 text-sm leading-relaxed text-muted-dark">{ui.en.notice}</p>
            </div>
          </div>
        </section>
      )}

      <Audience
        id="candidates"
        title="Your first step into the electrical trade."
        body="You don’t need years of experience to get started. We help motivated people find opportunities in electrical construction."
        benefits={[...(orientationOpen ? ["Free online orientation"] : []), "No experience needed to apply", "One short form, in English or Spanish", ...(emailOn ? ["Candidate profile you can update"] : []), "Connections with electrical contractors"]}
        cta={{ label: "Apply as a Candidate", href: links.apply }}
        image={panelboard}
        alt="An electrician working inside an open panelboard on a concrete wall"
      />

      <Audience
        dark
        id="contractors"
        title="Find people ready to start."
        body="Spend less time searching for entry-level talent. We help electrical contractors connect with motivated candidates who want to work in the trade."
        benefits={["Access to aspiring electrical workers", "Experience and license details", ...(orientationOpen ? ["See who completed the orientation"] : []), "Centralized candidate profiles", "Recruitment support"]}
        cta={{ label: "Request Talent", href: links.hire }}
        image={switchgear}
        alt="A worker in a hard hat and safety vest testing switchgear in an electrical room"
      />

      <section id="about" aria-labelledby="about-title" className="section wrap grid gap-8 lg:grid-cols-12">
        <h2 id="about-title" className="display lg:col-span-7">Strengthening the electrical workforce.</h2>
        <div className="reveal lead lg:col-span-5 lg:pt-2">
          <p className="text-muted">
            The electrical industry needs motivated people willing to learn the trade. {site.name} exists to help bridge the gap between individuals looking for an opportunity and contractors looking for dependable entry-level talent.
          </p>
          <p className="mt-6">We believe better preparation creates better opportunities.</p>
        </div>
      </section>

      <Band src={overhead} alt="Parallel runs of electrical conduit suspended from the ceiling of a service corridor" className="aspect-[4/3] md:aspect-[21/9]" />

      <section className="bg-ink py-28 text-white md:py-40 lg:py-52">
        <div className="wrap">
          <h2 className="max-w-[17ch] text-[clamp(2.375rem,6.2vw,6.5rem)] leading-[0.96] font-semibold tracking-[-0.045em] text-balance uppercase">
            The future of electrical construction starts with people.
          </h2>
          <div className="mt-12 flex flex-wrap gap-3">
            <Button href={orientationOpen ? links.orientation : links.apply} variant="primaryOnDark">{orientationOpen ? "Start the Orientation" : "Apply Now"}</Button>
            <Button href={links.hire} variant="secondaryOnDark">Find Your Next Hire</Button>
          </div>
        </div>
      </section>
    </>
  );
}

function Band({ src, alt, className }: { src: StaticImageData; alt: string; className: string }) {
  return (
    <div className={`relative overflow-hidden bg-ink ${className}`}>
      <Image src={src} alt={alt} fill sizes="(max-width: 48rem) 135vw, 100vw" className="reveal object-cover object-bottom" />
    </div>
  );
}

type AudienceProps = {
  id: string;
  title: string;
  body: string;
  benefits: string[];
  cta: { label: string; href: string };
  image: StaticImageData;
  alt: string;
  dark?: boolean;
};

function Audience({ id, title, body, benefits, cta, image, alt, dark = false }: AudienceProps) {
  const muted = dark ? "text-muted-dark" : "text-muted";
  const line = dark ? "border-line-dark" : "border-line";
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`grid lg:grid-cols-2 ${dark ? "bg-ink text-white" : ""}`}>
      <div className={`relative aspect-[4/5] max-h-[80svh] w-full lg:aspect-auto lg:max-h-none lg:min-h-[52rem] ${dark ? "lg:order-last" : ""}`}>
        <Image src={image} alt={alt} fill sizes="(max-width: 64rem) 100vw, 50vw" className="reveal object-cover" />
      </div>
      <div className={`flex flex-col justify-center px-5 py-20 sm:px-8 lg:px-16 lg:py-28 ${dark ? "lg:pl-[max(3rem,calc((100vw-90rem)/2+3rem))]" : "lg:pr-[max(3rem,calc((100vw-90rem)/2+3rem))]"}`}>
        <h2 id={`${id}-title`} className="display lg:text-[clamp(2.5rem,3.9vw,4rem)]!">{title}</h2>
        <p className={`lead mt-7 max-w-xl ${muted}`}>{body}</p>
        <ul className={`mt-10 border-b ${line}`}>
          {benefits.map((benefit) => (
            <li key={benefit} className={`border-t py-3.5 ${line}`}>{benefit}</li>
          ))}
        </ul>
        <Button href={cta.href} variant={dark ? "primaryOnDark" : "primary"} className="mt-10 self-start">{cta.label}</Button>
      </div>
    </section>
  );
}
