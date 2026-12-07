"use client";

import { useActionState } from "react";
import { revokeGrant, shareCategory } from "@/app/actions/sharing";

type Grant = { id: string; displayName: string; username: string; role: string };

export function SharePanel({ categoryId, grants }: { categoryId: string; grants: Grant[] }) {
  const [state, action, pending] = useActionState(shareCategory, undefined);

  return (
    <div className="panel">
      <div className="h">
        <svg width="13" height="14" viewBox="0 0 11 12" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <rect x="1" y="5" width="9" height="6.5" rx="1.5" />
          <path d="M3 5V3.5a2.5 2.5 0 0 1 5 0V5" />
        </svg>
        Sharing
      </div>
      <p>
        Sharing applies to this category only. Everyone you share with can see every expense in this category. Nothing else becomes visible, and you can revoke access at any time.
      </p>

      {grants.length > 0 ? (
        <ul className="tx-list" style={{ marginTop: 10 }}>
          {grants.map((g) => (
            <li className="tx" key={g.id} style={{ padding: "9px 0" }}>
              <span className="avatar sm">{g.displayName.slice(0, 1).toUpperCase()}</span>
              <div className="body">
                <div className="t">{g.displayName}</div>
                <div className="m">@{g.username} · {g.role === "contributor" ? "can add" : "view only"}</div>
              </div>
              <form action={revokeGrant}>
                <input type="hidden" name="grantId" value={g.id} />
                <button className="btn btn-sm btn-danger">Revoke</button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="small" style={{ marginTop: 8 }}>Not shared with anyone yet.</p>
      )}

      <form action={action} className="panel-form">
        <input type="hidden" name="categoryId" value={categoryId} />
        <div className="field" style={{ marginBottom: 0, flex: 1 }}>
          <label htmlFor="share-username">Username</label>
          <input className="input" id="share-username" name="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="e.g. aung" required />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="share-role">Access</label>
          <select className="input" id="share-role" name="role" defaultValue="viewer">
            <option value="viewer">Can view</option>
            <option value="contributor">Can add</option>
          </select>
        </div>
        <button className="btn btn-sm" disabled={pending}>
          {pending ? "Sharing…" : "Share"}
        </button>
      </form>
      {state?.error ? <p className="notice error">{state.error}</p> : null}
      {state?.ok ? <p className="notice ok">Sharing updated.</p> : null}
    </div>
  );
}
