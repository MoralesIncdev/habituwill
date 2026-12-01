"use client";
import { useActionState } from "react";
import Link from "next/link";
import { updatePassword } from "@/lib/auth-actions";

export default function ResetPasswordForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(updatePassword, {
    error: "",
  });
  return (
    <form action={action} className="form-stack">
      <label>
        New password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
          placeholder="At least 12 characters"
        />
      </label>
      <label>
        Confirm new password
        <input
          name="confirm_password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
        />
      </label>
      <p className="muted small">
        Choose a password you do not use elsewhere. You will sign in again after
        saving.
      </p>
      {state.error && (
        <div>
          <p className="form-error" role="alert">
            {state.error}
          </p>
          <Link href={"/forgot-password?next=" + encodeURIComponent(next)}>
            Request a fresh reset email
          </Link>
        </div>
      )}
      <button className="button" disabled={pending}>
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
