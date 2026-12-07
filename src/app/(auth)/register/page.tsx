import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { RegisterForm } from "@/components/AuthForms";

export const metadata = { title: "Create account" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/");

  const count = await prisma.user.count();
  const firstRun = count === 0;
  const setupRequired = firstRun && Boolean(process.env.SETUP_TOKEN);
  const joinCode = process.env.JOIN_CODE;
  const registrationClosed = !firstRun && !joinCode;

  if (registrationClosed) {
    return (
      <div className="auth-card">
        <div className="wordmark">Expenso</div>
        <h1 className="display">Registration is closed</h1>
        <p className="auth-sub">
          This household is already set up. Ask the owner for the join code, or sign in with your account.
        </p>
        <Link className="btn btn-primary btn-block" href="/login">Go to sign in</Link>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <div className="wordmark">Expenso</div>
      <h1 className="display">{firstRun ? "Set up Expenso" : "Join the household"}</h1>
      <p className="auth-sub">
        {firstRun
          ? "Create the first account. You will choose categories, record expenses, and decide what to share."
          : "Create your own account. Your expenses stay private until someone shares a category with you."}
      </p>
      <RegisterForm firstRun={firstRun} setupRequired={setupRequired} joinRequired={!firstRun} />
    </div>
  );
}
