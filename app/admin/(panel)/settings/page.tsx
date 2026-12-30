import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { addAdmin, removeAdmin, saveSettings, testEmail } from "@/app/admin/settings-actions";
import { ActionButton } from "@/components/admin/ActionButton";
import { FormDialog } from "@/components/admin/FormDialog";
import { PasskeySettings } from "@/components/admin/Passkeys";
import { requireAdmin } from "@/lib/auth";
import type { Field } from "@/lib/contractor";
import { listPasskeys } from "@/lib/passkeys";
import { isListening } from "@/lib/quo";
import { listedAdmins } from "@/lib/session";
import { canEmail } from "@/lib/settings";
import { getSite } from "@/lib/site-page";

export const metadata: Metadata = { title: "Business settings" };

const link = "underline underline-offset-4";
const section = "border-t border-black pt-4";
const heading = "text-xl font-semibold tracking-[-0.02em]";
const steps = "mt-3 list-decimal space-y-2 pl-5 leading-relaxed";

const Status = ({ done, children }: { done: boolean; children: React.ReactNode }) => (
  <p className={`mt-1 text-sm ${done ? "text-muted" : "font-semibold"}`}>{children}</p>
);

/** How to save a key on Cloudflare. Keys stay there and never go in the database. */
const AddSecret = ({ name }: { name: string }) => (
  <li>In <a className={link} href="https://dash.cloudflare.com/">Cloudflare</a>, open this site under Workers, then Settings, then Variables and Secrets. Add a secret named <code className="font-semibold">{name}</code>, paste the key, and deploy.</li>
);

export default async function Settings() {
  const admin = await requireAdmin();
  const { env } = getCloudflareContext();
  const [site, passkeys, admins, listening] = await Promise.all([
    getSite(),
    listPasskeys(admin),
    env.DB.prepare("SELECT email FROM admins ORDER BY created_at, email").all<{ email: string }>(),
    isListening(env),
  ]);
  const fields: Field[] = [
    { name: "name", label: "Business name", value: site.ready ? site.name : "", required: true, max: 60 },
    { name: "url", label: "Site address", value: site.url, required: true, max: 200, hint: "Change this after you connect your own domain. Passkeys only work at the address where you made them." },
    { name: "slogan", label: "Headline", value: site.slogan, max: 120, wide: true },
    { name: "recruiterEmail", label: "Your email", type: "email", value: site.recruiterEmail, required: true, max: 254, hint: "Gets new applications and replies. Changing it doesn’t change who can sign in." },
    { name: "candidateEmail", label: "Email for candidates", type: "email", value: site.candidateEmail, max: 254, hint: "Shown on your website" },
    { name: "contractorEmail", label: "Email for contractors", type: "email", value: site.contractorEmail, max: 254, hint: "Shown on your website" },
    { name: "fromEmail", label: "Send email from", type: "email", value: site.fromEmail, max: 254, hint: "Must use a domain you verified in Resend" },
  ];
  const emailWorks = canEmail(env, site);
  const listed = listedAdmins(env).filter((email) => !admins.results.some((a) => a.email === email));

  return (
    <div className="px-4 pt-5 pb-16 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-[-0.03em]">Business settings</h1>
      <p className="mt-1 max-w-2xl text-muted">Your website works now. Add a passkey first, then connect the rest when you need it.</p>

      <div className="mt-8 grid max-w-6xl gap-x-12 gap-y-12 lg:grid-cols-2">
        <section className={section}>
          <h2 className={heading}>Your business</h2>
          <dl className="my-4 border-b border-line">
            {fields.map((f) => (
              <div key={f.name} className="grid gap-x-4 border-t border-line py-2.5 sm:grid-cols-[11rem_1fr]">
                <dt className="text-muted">{f.label}</dt>
                <dd className="wrap-anywhere">{f.value || "Not added yet"}</dd>
              </div>
            ))}
          </dl>
          <FormDialog open="Edit" title="Your business" save={saveSettings} fields={fields} submit="Save" />
          <Link href="/" className={`ml-5 text-sm ${link}`}>View your website</Link>
        </section>

        <section className={section}>
          <PasskeySettings email={admin} passkeys={passkeys} />
        </section>

        <section className={section}>
          <h2 className={heading}>Email</h2>
          <Status done={emailWorks}>{emailWorks ? "Connected" : "Not connected. Applicants can’t sign in, and you won’t be emailed about new ones."}</Status>
          <ol className={steps}>
            <li>Get a domain, such as yourbusiness.com, if you don’t have one.</li>
            <li>Make an account at <a className={link} href="https://resend.com/">Resend</a>, add your domain, and follow its steps until it says verified.</li>
            <li>In Resend, make an API key that can send email.</li>
            <AddSecret name="RESEND_API_KEY" />
            <li>Come back here, press Edit, and fill in “Send email from”.</li>
          </ol>
          {emailWorks && <div className="mt-5"><ActionButton action={testEmail} label="Send a test email" busy="Sending…" /></div>}
        </section>

        <section className={section}>
          <h2 className={heading}>Calling</h2>
          <Status done={listening}>{listening ? "Connected" : env.QUO_API_KEY ? "Your key is saved. One step left." : "Not connected. This is optional."}</Status>
          <p className="mt-3 leading-relaxed text-muted">Quo is a business phone service. Connect it to keep transcripts of calls with candidates. Laws about recording calls differ by state, so check yours first.</p>
          <ol className={steps}>
            <li>In <a className={link} href="https://www.quo.com/">Quo</a>, open Workspace Settings, then API, and create a key.</li>
            <AddSecret name="QUO_API_KEY" />
            <li>Open <Link className={link} href="/admin/calls">Calls</Link> and press Connect Quo.</li>
          </ol>
        </section>

        <section className={section}>
          <h2 className={heading}>Your own domain</h2>
          <ol className={steps}>
            <li>Add your domain to Cloudflare, or buy one there.</li>
            <li>Open this site under Workers, then Settings, then Domains and Routes, and add the domain.</li>
            <li>Come back here, press Edit, and change “Site address”.</li>
            <li>Sign in at the new address with your setup code, and add a new passkey. If you use Quo, press Reconnect on the Calls page.</li>
          </ol>
        </section>

        <section className={section}>
          <h2 className={heading}>People who can sign in</h2>
          <p className="mt-3 leading-relaxed text-muted">They can see and change everything here. They sign in with a code sent to their email, so connect email first.</p>
          <ul className="my-4 divide-y divide-line border-y border-line">
            {admins.results.map(({ email }) => (
              <li key={email} className="flex min-h-14 items-center justify-between gap-4 py-2">
                <span className="wrap-anywhere">{email}{email === admin && <span className="text-muted"> (you)</span>}</span>
                {email !== admin && <ActionButton action={removeAdmin.bind(null, email)} label="Remove" busy="Removing…" />}
              </li>
            ))}
            {listed.map((email) => <li key={email} className="py-3 wrap-anywhere">{email} <span className="text-muted">(from ADMIN_EMAILS on Cloudflare)</span></li>)}
          </ul>
          <FormDialog open="Add someone" title="Add someone" save={addAdmin} fields={[{ name: "email", label: "Email", type: "email", required: true, max: 254, wide: true }]} submit="Add" />
        </section>
      </div>
    </div>
  );
}
