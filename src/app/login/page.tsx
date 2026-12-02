"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setState(error ? "error" : "sent");
  }

  return (
    <div className="mx-auto max-w-sm card space-y-4">
      <h1 className="text-xl font-bold">כניסה</h1>
      {state === "sent" ? (
        <p className="text-sm">שלחנו קישור כניסה ל-{email}. פתח אותו מהמייל.</p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <input
            type="email"
            required
            dir="ltr"
            placeholder="you@example.com"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button className="btn w-full" disabled={state === "sending"}>
            {state === "sending" ? "שולח…" : "שלח קישור כניסה"}
          </button>
          {state === "error" && <p className="text-sm text-red-600">השליחה נכשלה. נסה שוב.</p>}
        </form>
      )}
    </div>
  );
}
