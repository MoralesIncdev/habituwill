"use client";
import { useState } from "react";
import Link from "next/link";
import { browserClient } from "@/lib/supabase";
import { safeNext } from "@/lib/domain";

export default function EmailRequestForm({
  mode,
  next,
}: {
  mode: "recovery" | "confirmation";
  next: string;
}) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const destination = safeNext(next);
  async function submit(form: FormData) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const email = String(form.get("email") || "").trim();
      const callback = new URL("/auth/confirm", window.location.origin);
      callback.searchParams.set("next", destination);
      const client = browserClient();
      const result =
        mode === "recovery"
          ? await client.auth.resetPasswordForEmail(email, {
              redirectTo: callback.toString(),
            })
          : await client.auth.resend({
              type: "signup",
              email,
              options: { emailRedirectTo: callback.toString() },
            });
      if (result.error) {
        // Treat known missing/confirmed account responses the same as success.
        if (
          ![
            "user_not_found",
            "email_not_confirmed",
            "email_already_confirmed",
          ].includes(result.error.code || "")
        )
          throw result.error;
      }
      setSent(true);
    } catch {
      setError(
        "We could not send the email. Wait a minute and try again. If this continues, contact your challenge host.",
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
          {mode === "recovery"
            ? "If an account exists for that address, a password reset email is on its way."
            : "If that address needs confirmation, a fresh confirmation email is on its way."}{" "}
          Check spam too, and use the latest email.
        </p>
        <Link
          className="button secondary"
          href={"/login?next=" + encodeURIComponent(destination)}
        >
          Return to sign in
        </Link>
      </div>
    );
  return (
    <form action={submit} className="form-stack">
      <label>
        Email address
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          placeholder="you@example.com"
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button" disabled={busy}>
        {busy
          ? "Sending…"
          : mode === "recovery"
            ? "Send reset email"
            : "Send confirmation email"}
      </button>
      <Link
        className="muted small"
        href={"/login?next=" + encodeURIComponent(destination)}
      >
        Back to sign in
      </Link>
    </form>
  );
}
