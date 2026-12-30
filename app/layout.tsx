import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { getSite } from "@/lib/site-page";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | Electrical Workforce Recruitment`,
    template: `%s | ${site.name.replaceAll("%", "")}`,
  },
  description: site.description,
  openGraph: { type: "website", siteName: site.name, locale: "en_US" },
  twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#080808" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} data-scroll-behavior="smooth">
      <body>
        <a href="#main" className="sr-only z-50 bg-white px-5 py-3 text-black focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
