import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Wordmark } from "@/components/app-shell";
import ResetPasswordForm from "@/components/auth/reset-password-form";
import { isConfigured } from "@/lib/config";
import { recoveryContext } from "@/lib/recovery";
export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";
export default async function ResetPasswordPage() {
  if (!isConfigured()) redirect("/preview");
  const context = await recoveryContext();
  return (
    <main className="auth-page">
      <Wordmark />
      <section className="auth-card">
        <span className="eyebrow">BACK TO SHOWING UP</span>
        <h1>
          {context ? "Choose a new password." : "Use a fresh reset link."}
        </h1>
        {context ? (
          <ResetPasswordForm next={context.next} />
        ) : (
          <>
            <p className="muted">
              Request a password reset email and open its link to continue.
              Reset sessions last 15 minutes.
            </p>
            <Link className="button" href="/forgot-password">
              Request reset email
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
