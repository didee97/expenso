import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { ChangePasswordForm } from "@/components/ProfileForms";

export const metadata = { title: "Password" };

export default async function PasswordPage() {
  await requireUser();

  return (
    <main className="page">
      <div className="sheet-head">
        <Link href="/you" className="iconbtn" aria-label="Back">←</Link>
        <span className="eyebrow">Password</span>
        <span className="ghost" />
      </div>

      <div className="section-head" style={{ marginTop: 10 }}>
        <h2>Change password</h2>
      </div>
      <p className="small muted" style={{ marginTop: -4, marginBottom: 16 }}>
        Use at least 10 characters. Changing your password signs out your other devices.
      </p>

      <ChangePasswordForm />
    </main>
  );
}
