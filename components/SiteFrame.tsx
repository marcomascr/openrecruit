import { redirect } from "next/navigation";
import { getSite } from "@/lib/site-page";
import { Footer } from "./Footer";
import { Header } from "./Header";

/** Header and footer around a page. The sign-in page fills the screen and goes without. */
export async function SiteFrame({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  if (!site.ready) redirect("/admin/setup");
  return (
    <>
      <Header name={site.name} />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer site={site} />
    </>
  );
}
