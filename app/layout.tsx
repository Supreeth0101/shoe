import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import "@fontsource-variable/dm-sans";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";
import { CompareProvider } from "@/components/compare-provider";
import { CategoryLinks, CompareTray, Header } from "@/components/shell";
import { names } from "@/lib/server/auth-http";
import { session } from "@/lib/server/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: "Johnson & Co — Find your next pair", template: "%s | Johnson & Co" },
  description: "Explore the Johnson & Co collection. Browse casuals, sneakers, and formal shoes and compare your shortlist.",
};

export default async function Layout({ children }: { children: ReactNode }) {
  const jar = await cookies();
  const signedIn = !!(await session(jar.get(names().session)?.value).catch(() => null));
  return <html lang="en-IN"><body>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <CompareProvider>
      <Suspense><Header signedIn={signedIn} /></Suspense>
      <main id="main-content">{children}</main>
      <footer className="site-footer"><div className="wrap footer-inner">
        <div><Link className="wordmark" href="/">Johnson <i>&amp;</i> Co<span>.</span></Link><p>Concept footwear and sample pricing.</p></div>
        <nav aria-label="Footer"><CategoryLinks /><Link href="/privacy">Privacy</Link></nav>
      </div></footer>
      <CompareTray />
    </CompareProvider>
  </body></html>;
}
