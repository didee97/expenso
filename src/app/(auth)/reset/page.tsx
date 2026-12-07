import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ResetForm } from "@/components/AuthForms";

export const metadata = { title: "Reset password" };

export default async function ResetPage() {
  if (await getCurrentUser()) redirect("/");

  return (
    <div className="auth-card">
      <div className="wordmark">Expenso</div>
      <h1 className="display">Reset your password</h1>
      <p className="auth-sub">
        No email needed. Use one of the recovery codes you saved when you created the account.
      </p>
      <ResetForm />
    </div>
  );
}
