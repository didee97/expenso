"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function BottomNav() {
  const pathname = usePathname();

  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <nav className="tabbar" aria-label="Main navigation">
      <Link href="/" className={`tab ${active("/") ? "on" : ""}`} aria-current={active("/") ? "page" : undefined}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />
        </svg>
        Home
      </Link>
      <Link href="/categories" className={`tab ${active("/categories") ? "on" : ""}`} aria-current={active("/categories") ? "page" : undefined}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
        </svg>
        Categories
      </Link>
      <Link href="/add" className="tab plus" aria-label="Add expense">
        <span className="orb">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </span>
      </Link>
      <Link href="/shared" className={`tab ${active("/shared") ? "on" : ""}`} aria-current={active("/shared") ? "page" : undefined}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
          <circle cx="17" cy="9.5" r="2.4" />
          <path d="M16 14.4a4.6 4.6 0 0 1 4.5 5.6" />
        </svg>
        Shared
      </Link>
      <Link href="/you" className={`tab ${active("/you") ? "on" : ""}`} aria-current={active("/you") ? "page" : undefined}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="3.6" />
          <path d="M5 20.5a7 7 0 0 1 14 0" />
        </svg>
        You
      </Link>
    </nav>
  );
}
