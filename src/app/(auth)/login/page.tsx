import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/AuthForms";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  if (await getCurrentUser()) redirect("/");
  const params = await searchParams;

  return (
    <div className="auth-card">
      <div className="wordmark">Expenso</div>
      <h1 className="display">Welcome back</h1>
      <p className="auth-sub">Your ledger stays private. Sharing is always a choice you make per category.</p>
      <LoginForm reset={params.reset === "1"} />
      <p className="auth-foot">
        <Link href="/register">Set up an account</Link>
        <br />
        <Link href="/reset">Forgot your password?</Link>
      </p>
    </div>
  );
}
