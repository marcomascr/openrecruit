import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { getSite } from "@/lib/site-page";

type Props = { title: string; intro?: string; photo: StaticImageData; footer?: React.ReactNode; children: React.ReactNode };

/** Full-screen sign-in layout: form on one side, photograph on the other. */
export async function SignInScreen({ title, intro = "We’ll email you a code. There’s no password to remember.", photo, footer, children }: Props) {
  const site = await getSite();
  return (
    <main id="main" tabIndex={-1} className="grid min-h-svh outline-none lg:grid-cols-2">
      <div className="flex flex-col px-5 pb-8 sm:px-8 lg:px-12">
        <div className="flex h-18 shrink-0 items-center">
          <Link href="/" className="py-2 text-lg font-semibold tracking-[-0.03em]">{site.name}</Link>
        </div>
        <div className="flex grow flex-col justify-center py-12">
          <h1 className="display">{title}</h1>
          <p className="lead mt-5 mb-10 max-w-md text-muted">{intro}</p>
          {children}
        </div>
        {footer}
      </div>
      <div className="relative hidden bg-ink lg:block">
        <Image src={photo} alt="" fill loading="eager" sizes="(min-width: 64rem) 50vw, 1px" className="object-cover" />
      </div>
    </main>
  );
}
