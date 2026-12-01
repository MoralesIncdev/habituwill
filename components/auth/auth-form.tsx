"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { browserClient } from "@/lib/supabase";
import { safeNext } from "@/lib/domain";
export default function AuthForm({
  mode,
  next,
}: {
  mode: "login" | "signup";
  next: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const router = useRouter();
  const destination = safeNext(next);
  async function submit(form: FormData) {
    setBusy(true);
    setError("");
    try {
      const client = browserClient();
      const email = String(form.get("email") || "");
      const password = String(form.get("password") || "");
      if (mode === "signup") {
        const callback = new URL("/auth/confirm", window.location.origin);
        callback.searchParams.set("next", destination);
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: {
            data: { name: String(form.get("name") || "").trim() },
            emailRedirectTo: callback.toString(),
          },
        });
        if (error) throw error;
        if (!data.session) {
          setSent(true);
          return;
        }
      } else {
        const { error } = await client.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
      const { error: profileError } = await client.rpc("ah_ensure_profile");
      if (profileError) {
        setError(
          "You are signed in, but your profile is not ready. Please try again shortly.",
        );
        return;
      }
      router.push(destination);
      router.refresh();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not sign in. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (sent)
    return (
      <div className="confirmation" role="status">
        <h2>Check your inbox.</h2>
        <p>
          Confirm your email to finish joining AnteHabit. Your invite will be
          waiting when you return.
        </p>
        <Link
          className="button secondary"
          href={`/login?next=${encodeURIComponent(destination)}`}
        >
          Return to sign in
        </Link>
        <p className="small">
          <Link href={"/auth/problem?next=" + encodeURIComponent(destination)}>
            Need a new confirmation email?
          </Link>
        </p>
      </div>
    );
  return (
    <form action={submit} className="form-stack">
      {mode === "signup" && (
        <label>
          Your name
          <input
            name="name"
            autoComplete="name"
            maxLength={60}
            required
            placeholder="What your group calls you"
          />
        </label>
      )}
      <label>
        Email address
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          minLength={mode === "signup" ? 12 : undefined}
          maxLength={mode === "signup" ? 128 : undefined}
          required
          placeholder={
            mode === "signup" ? "At least 12 characters" : "Your password"
          }
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button" disabled={busy}>
        {busy
          ? "One moment…"
          : mode === "signup"
            ? "Create account"
            : "Sign in"}
      </button>
      {mode === "login" && (
        <div className="form-stack small">
          <Link
            href={"/forgot-password?next=" + encodeURIComponent(destination)}
          >
            Forgot your password?
          </Link>
          <Link href={"/auth/problem?next=" + encodeURIComponent(destination)}>
            Resend confirmation email
          </Link>
        </div>
      )}
      <p className="muted small">
        {mode === "signup" ? "Already have an account?" : "New to AnteHabit?"}{" "}
        <Link
          href={`/${mode === "signup" ? "login" : "signup"}?next=${encodeURIComponent(destination)}`}
        >
          {mode === "signup" ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
