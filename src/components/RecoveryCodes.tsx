"use client";

import { useActionState } from "react";
import { generateRecoveryCodes } from "@/app/actions/auth";

export function RecoveryCodes() {
  const [state, action, pending] = useActionState(generateRecoveryCodes, undefined);

  return (
    <div>
      {state?.codes ? (
        <div>
          <div className="codes">
            {state.codes.map((code) => (
              <div className="code" key={code}>
                {code}
              </div>
            ))}
          </div>
          <p className="small muted">
            Save these somewhere safe now. Each code works once, and this is the only time they are shown.
          </p>
          <button className="btn btn-sm" type="button" onClick={() => window.print()} style={{ marginTop: 10 }}>
            Print
          </button>
        </div>
      ) : (
        <form action={action}>
          {state?.error ? <p className="notice error">{state.error}</p> : null}
          <p className="small muted" style={{ marginTop: 0 }}>
            Generate eight one-time codes. Replacing them invalidates any older codes.
          </p>
          <button className="btn btn-sm" disabled={pending}>
            {pending ? "Generating…" : "Generate recovery codes"}
          </button>
        </form>
      )}
    </div>
  );
}
