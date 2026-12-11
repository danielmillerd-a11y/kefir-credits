"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", label: "Home", icon: "🏡" },
  { href: "/give", label: "I gave", icon: "🧺" },
  { href: "/take", label: "Take home", icon: "🫙" },
  { href: "/batches", label: "Batches", icon: "🍾" },
  { href: "/members", label: "Circle", icon: "🌳" },
];

/** Reads the current page so the right tab is highlighted. */
export function BottomNav() {
  const pathname = usePathname();
  // Hide the nav on the sign-in page.
  if (pathname === "/login") return null;
  return <NavBar pathname={pathname} />;
}

/** The bar itself. With no pathname (while loading) nothing is highlighted. */
export function NavBar({ pathname }: { pathname: string | null }) {

  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-parchment bg-cream/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {tabs.map((tab) => {
          const active = tab.href === "/" ? pathname === "/" : !!pathname?.startsWith(tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                className={`flex min-h-16 flex-col items-center justify-center text-xs font-semibold ${
                  active ? "text-apple" : "text-bark-soft"
                }`}
              >
                <span aria-hidden className="text-2xl">{tab.icon}</span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
