"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setBusy(false);
    if (error) {
      setError(/rate limit/i.test(error.message) ? "Too many requests. Wait a minute and try again." : error.message);
      return;
    }
    setSent(true);
  }

  return (
    <main className="mx-auto w-full max-w-sm px-5 py-16">
      {sent ? (
        <div className="space-y-3">
          <h1 className="text-3xl font-bold">Check your email</h1>
          <p className="text-ink-soft">
            If an account exists for <b className="text-ink">{email}</b>, we sent a link to reset your password. Open it
            in this browser.
          </p>
          <Link href="/login" className="inline-block text-sm font-semibold underline underline-offset-4">
            Back to log in
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">Reset your password</h1>
            <p className="text-ink-soft">Enter your account email and we&apos;ll send you a link to set a new password.</p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="label">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {error && (
              <p role="alert" className="rounded-md bg-miss/50 px-3 py-2 text-sm">
                {error}
              </p>
            )}
            <button className="btn w-full" disabled={busy}>
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </form>
          <Link href="/login" className="inline-block text-sm font-semibold underline underline-offset-4">
            Back to log in
          </Link>
        </div>
      )}
    </main>
  );
}
