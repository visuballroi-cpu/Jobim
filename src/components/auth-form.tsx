"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup";

const COPY = {
  login: {
    title: "Log in to Jobim",
    submit: "Log in",
    busy: "Logging in…",
    switchText: "New to Jobim?",
    switchLink: "Create an account",
    switchHref: "/signup",
  },
  signup: {
    title: "Create your Jobim account",
    submit: "Create account",
    busy: "Creating account…",
    switchText: "Already have an account?",
    switchLink: "Log in",
    switchHref: "/login",
  },
} as const;

function friendlyError(message: string): string {
  if (/invalid login credentials/i.test(message)) return "That email and password don't match. Check them and try again.";
  if (/email not confirmed/i.test(message)) return "Confirm your email first — open the link we sent you, then log in.";
  if (/already registered/i.test(message)) return "An account with this email already exists. Log in instead.";
  if (/password/i.test(message)) return "Use a password with at least 8 characters.";
  return message;
}

export function AuthForm({ mode, notice }: { mode: Mode; notice?: string }) {
  const router = useRouter();
  const copy = COPY[mode];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(friendlyError(error.message));
        setBusy(false);
        return;
      }
      router.replace("/dashboard");
      router.refresh();
      return;
    }

    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      setBusy(false);
      return;
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setError(friendlyError(error.message));
      setBusy(false);
      return;
    }
    if (data.session) {
      // Email confirmation is off — the user is signed in right away.
      router.replace("/onboarding");
      router.refresh();
      return;
    }
    setConfirmSent(true);
    setBusy(false);
  }

  if (confirmSent) {
    return (
      <div className="space-y-3">
        <h1 className="text-3xl font-bold">Confirm your email</h1>
        <p className="text-ink-soft">
          We sent a confirmation link to <b className="text-ink">{email}</b>. Open it in this browser to finish creating
          your account.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{copy.title}</h1>
      {notice && <p className="rounded-md bg-close/60 px-3 py-2 text-sm">{notice}</p>}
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
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="password" className="label">
              Password
            </label>
            {mode === "login" && (
              <Link href="/forgot-password" className="text-sm text-ink-soft underline underline-offset-4 hover:text-ink">
                Forgot password?
              </Link>
            )}
          </div>
          <input
            id="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={mode === "signup" ? 8 : undefined}
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === "signup" && <p className="text-xs text-ink-soft">At least 8 characters.</p>}
        </div>
        {error && (
          <p role="alert" className="rounded-md bg-miss/50 px-3 py-2 text-sm">
            {error}
          </p>
        )}
        <button className="btn w-full" disabled={busy}>
          {busy ? copy.busy : copy.submit}
        </button>
      </form>
      <p className="text-sm text-ink-soft">
        {copy.switchText}{" "}
        <Link href={copy.switchHref} className="font-semibold text-ink underline underline-offset-4">
          {copy.switchLink}
        </Link>
      </p>
    </div>
  );
}
