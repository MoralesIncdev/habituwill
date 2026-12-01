import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Wordmark } from "@/components/app-shell";
import EmailRequestForm from "@/components/auth/email-request-form";
import { isConfigured } from "@/lib/config";
export const metadata: Metadata = {
  title: "Reset your password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (!isConfigured()) redirect("/preview");
  const { next } = await searchParams;
  return (
    <main className="auth-page">
      <Wordmark />
      <section className="auth-card">
        <span className="eyebrow">A FRESH WAY BACK</span>
        <h1>Forgot your password?</h1>
        <p className="muted">
          We will email you a one-time link to choose a new password.
        </p>
        <EmailRequestForm mode="recovery" next={next || "/dashboard"} />
      </section>
    </main>
  );
}
