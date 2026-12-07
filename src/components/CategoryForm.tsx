"use client";

import { useActionState, useEffect, useRef } from "react";
import { createCategory } from "@/app/actions/categories";
import { CATEGORY_COLORS } from "@/lib/categories";

export function CategoryForm() {
  const [state, action, pending] = useActionState(createCategory, undefined);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form action={action} ref={ref}>
      {state?.error ? <p className="notice error">{state.error}</p> : null}
      <div className="field">
        <label htmlFor="category-name">Name</label>
        <input className="input" id="category-name" name="name" maxLength={32} placeholder="Coffee, Rent, School…" required />
      </div>
      <div className="field">
        <label>Colour</label>
        <div className="swatches">
          {CATEGORY_COLORS.map((c, i) => (
            <label className="swatch" key={c.value}>
              <input type="radio" name="color" value={c.value} defaultChecked={i === 0} />
              <span style={{ background: c.value }} title={c.name} />
            </label>
          ))}
        </div>
      </div>
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "Adding…" : "Add category"}
      </button>
    </form>
  );
}
