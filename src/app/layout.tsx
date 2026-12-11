import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { BottomNav, NavBar } from "@/components/BottomNav";
import "./globals.css";

// Fraunces = soft, old-style serif for headings. Nunito = round, friendly body text.
const heading = Fraunces({ variable: "--font-heading", subsets: ["latin"] });
const body = Nunito({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Kefir Credits · Appleseed Brewing Collective",
  description: "A shared memory of who's given what to the Appleseed kefir circle.",
};

export const viewport: Viewport = {
  themeColor: "#f8f2e4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} antialiased`}>
      <body className="min-h-dvh font-sans text-lg">
        <header className="mx-auto flex max-w-xl items-center gap-2 px-4 pt-4">
          <Link href="/" className="flex items-center gap-2">
            <span aria-hidden className="text-3xl">🍏</span>
            <span className="leading-tight">
              <span className="block font-display text-xl font-semibold">Kefir Credits</span>
              <span className="block text-xs uppercase tracking-widest muted">
                Appleseed Brewing Collective
              </span>
            </span>
          </Link>
        </header>

        {/* pb-28 leaves room for the bottom navigation bar */}
        <main className="mx-auto max-w-xl px-4 pt-4 pb-28">{children}</main>

        <Suspense fallback={<NavBar pathname={null} />}>
          <BottomNav />
        </Suspense>
      </body>
    </html>
  );
}
