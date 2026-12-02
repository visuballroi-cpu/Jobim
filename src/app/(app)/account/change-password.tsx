"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ChangePassword() {
  const [password, setPassword] = useState("");
  const [state, setState] = useState<{ busy?: boolean; ok?: boolean; error?: string }>({});

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setState({ error: "Use a password with at least 8 characters." });
    setState({ busy: true });
    const { error } = await createClient().auth.updateUser({ password });
    if (error) return setState({ error: /same/i.test(error.message) ? "Choose a password different from your current one." : error.message });
    setPassword("");
    setState({ ok: true });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <label className="flex-1 space-y-1.5">
        <span className="label">New password</span>
        <input
          type="password"
          autoComplete="new-password"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <button className="btn-quiet" disabled={state.busy}>
        {state.busy ? "Changing…" : "Change password"}
      </button>
      {state.ok && <p className="text-sm text-ink-soft sm:pb-2.5">Password changed.</p>}
      {state.error && (
        <p role="alert" className="rounded-md bg-miss/50 px-3 py-2 text-sm">
          {state.error}
        </p>
      )}
    </form>
  );
}
