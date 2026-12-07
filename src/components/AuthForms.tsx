"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login, registerFirst, resetPassword } from "@/app/actions/auth";

function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="notice error">{message}</p>;
}

export function LoginForm({ reset }: { reset?: boolean }) {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form action={action}>
      {reset ? <p className="notice ok">Password updated. Sign in with the new one.</p> : null}
      <ErrorNote message={state?.error} />
      <div className="field">
        <label htmlFor="username">Username</label>
        <input
          className="input"
          id="username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          className="input"
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          enterKeyHint="done"
          required
        />
      </div>
      <button className="btn btn-primary btn-block" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export function RegisterForm({
  firstRun,
  setupRequired,
  joinRequired,
}: {
  firstRun: boolean;
  setupRequired: boolean;
  joinRequired: boolean;
}) {
  const [state, action, pending] = useActionState(registerFirst, undefined);

  return (
    <form action={action}>
      <ErrorNote message={state?.error} />
      {firstRun ? (
        <p className="notice ok">You are creating the first account. It starts with six private categories; sharing is always your choice.</p>
      ) : null}
      <div className="field">
        <label htmlFor="displayName">Your name</label>
        <input className="input" id="displayName" name="displayName" autoComplete="name" required maxLength={40} />
      </div>
      <div className="field">
        <label htmlFor="username">Username</label>
        <input
          className="input"
          id="username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="lowercase, 3–24 characters"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          className="input"
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          enterKeyHint="done"
          minLength={10}
          required
        />
        <p className="small muted" style={{ marginTop: 6 }}>At least 10 characters.</p>
      </div>
      {setupRequired ? (
        <div className="field">
          <label htmlFor="setupToken">Setup token</label>
          <input className="input" id="setupToken" name="setupToken" autoComplete="off" required />
        </div>
      ) : null}
      {joinRequired ? (
        <div className="field">
          <label htmlFor="joinCode">Household join code</label>
          <input className="input" id="joinCode" name="joinCode" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="done" required />
        </div>
      ) : null}
      <button className="btn btn-primary btn-block" disabled={pending}>
        {pending ? "Creating account…" : firstRun ? "Create account" : "Join household"}
      </button>
      <p className="auth-foot">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(resetPassword, undefined);

  return (
    <form action={action}>
      <ErrorNote message={state?.error} />
      <div className="field">
        <label htmlFor="username">Username</label>
        <input className="input" id="username" name="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
      </div>
      <div className="field">
        <label htmlFor="code">Recovery code</label>
        <input className="input" id="code" name="code" placeholder="ABCD-EFGH" autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="done" required />
      </div>
      <div className="field">
        <label htmlFor="password">New password</label>
        <input className="input" id="password" name="password" type="password" enterKeyHint="done" minLength={10} required />
      </div>
      <button className="btn btn-primary btn-block" disabled={pending}>
        {pending ? "Resetting…" : "Reset password"}
      </button>
      <p className="auth-foot">
        <Link href="/login">Back to sign in</Link>
      </p>
    </form>
  );
}
