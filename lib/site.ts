import { orientationOpen } from "./flags";

/** The business behind this site. It is saved in the database, so read it with `getSite` or `loadSite` in settings.ts. */
export type Site = {
  /** False until someone finishes the setup page. */
  ready: boolean;
  name: string;
  /** Where the site is, with no slash at the end. */
  url: string;
  slogan: string;
  description: string;
  /** Shown to candidates. */
  candidateEmail: string;
  /** Shown to contractors. */
  contractorEmail: string;
  /** Gets new applications, and replies to what admins write. */
  recruiterEmail: string;
  /** What the site sends email from. Empty until email is connected. Its domain must be verified in Resend. */
  fromEmail: string;
  /** The address that was sent from when email was turned on. Email is off unless it is still the one above. */
  emailOnFor: string;
};

export const defaultSite: Site = {
  ready: false,
  name: "Recruiting",
  url: "http://localhost:3000",
  slogan: "Building the next generation of electrical talent.",
  description: "We connect people who want to start in the electrical trade with electrical contractors.",
  candidateEmail: "",
  contractorEmail: "",
  recruiterEmail: "",
  fromEmail: "",
  emailOnFor: "",
};

export const links = {
  candidates: "/#candidates",
  contractors: "/#contractors",
  orientationSection: "/#orientation",
  about: "/#about",
  /** Describes the orientation. */
  aboutOrientation: "/training",
  orientation: "/day-one",
  orientationSpanish: "/es/day-one",
  contact: "/contact",
  apply: "/apply",
  applySpanish: "/es/apply",
  account: "/account",
  hire: "/contact#contractors",
};

export const nav = [
  { label: "Home", href: "/" },
  { label: "For Candidates", href: links.candidates },
  { label: "For Contractors", href: links.contractors },
  ...(orientationOpen ? [{ label: "Orientation", href: links.orientationSection }] : []),
  { label: "About Us", href: links.about },
];
