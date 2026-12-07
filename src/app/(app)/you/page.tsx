import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { PreferencesForm } from "@/components/ProfileForms";
import { RecoveryCodes } from "@/components/RecoveryCodes";
import { InstallApp } from "@/components/InstallApp";
import { prisma } from "@/lib/db";

export const metadata = { title: "You" };

export default async function YouPage() {
  const user = await requireUser();
  const budget = await prisma.budget.findUnique({
    where: { userId_currency: { userId: user.id, currency: "MMK" } },
  });

  return (
    <main className="page">
      <div className="profile" style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 0 22px" }}>
        <div className="avatar lg">{user.displayName.slice(0, 1).toUpperCase()}</div>
        <div>
          <div className="display" style={{ fontSize: 22 }}>{user.displayName}</div>
          <div className="small muted" style={{ marginTop: 3 }}>@{user.username}</div>
        </div>
      </div>

      <div className="settings">
        <div className="set"><span className="nm">Default entry currency</span><span className="val">{user.preferredCurrency}</span></div>
        <div className="set"><span className="nm">Time zone</span><span className="val">{user.timezone}</span></div>
        <div className="set"><span className="nm">Username</span><span className="val">@{user.username}</span></div>
        <Link href="/you/password" className="set">
          <span className="nm">Password</span>
          <span className="val">Change</span>
          <span className="chev">›</span>
        </Link>
      </div>

      <InstallApp />

      <div className="section-head"><h2>Preferences</h2></div>
      <PreferencesForm
        preferredCurrency={user.preferredCurrency}
        budgetMinor={budget ? Number(budget.amountMinor) : null}
      />

      <div className="section-head"><h2>Recovery codes</h2></div>
      <RecoveryCodes />

      <div className="panel">
        <div className="h">
          <svg width="13" height="14" viewBox="0 0 11 12" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
            <rect x="1" y="5" width="9" height="6.5" rx="1.5" />
            <path d="M3 5V3.5a2.5 2.5 0 0 1 5 0V5" />
          </svg>
          Private by default
        </div>
        <p>
          Every category starts visible only to you. Sharing is a grant you can revoke at any time, and it never exposes your other categories.
        </p>
      </div>

      <form action={logout} style={{ marginTop: 18 }}>
        <button className="btn btn-quiet" style={{ width: "100%", color: "var(--accent)" }}>Sign out</button>
      </form>
    </main>
  );
}
