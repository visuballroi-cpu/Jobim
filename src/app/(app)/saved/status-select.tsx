"use client";

import { useRef } from "react";
import { updateStatus } from "./actions";
import { STATUSES } from "./statuses";

/** Changing the status saves immediately: no extra button. */
export function StatusSelect({ id, status }: { id: string; status: string }) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={updateStatus}>
      <input type="hidden" name="id" value={id} />
      <select
        name="status"
        defaultValue={status}
        aria-label="Status"
        onChange={() => form.current?.requestSubmit()}
        className="input w-full py-1.5 text-sm"
      >
        {STATUSES.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
    </form>
  );
}
