import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { BottomNav } from "@/components/BottomNav";
import { ThemeToggle } from "@/components/ThemeToggle";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="app">
      <header className="appbar">
        <Link href="/" className="wordmark">Expenso</Link>
        <div className="appbar-right">
          <ThemeToggle />
          <Link href="/you" className="avatar" aria-label="Your profile">
            {user.displayName.slice(0, 1).toUpperCase()}
          </Link>
        </div>
      </header>
      {children}
      <BottomNav />
    </div>
  );
}
