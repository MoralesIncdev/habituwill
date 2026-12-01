import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Wordmark } from "@/components/app-shell";
import EmailRequestForm from "@/components/auth/email-request-form";
import { isConfigured } from "@/lib/config";
export const metadata: Metadata = {
  title: "Request a fresh email",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function AuthProblemPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; flow?: string }>;
}) {
  if (!isConfigured()) redirect("/preview");
  const p = await searchParams;
  const mode = p.flow === "recovery" ? "recovery" : "confirmation";
  return (
    <main className="auth-page">
      <Wordmark />
      <section className="auth-card">
        <span className="eyebrow">LET’S TRY A FRESH LINK</span>
        <h1>This link could not be verified.</h1>
        <p className="muted">
          It may have expired or already been used. Request a new email and use
          its latest link.
        </p>
        <EmailRequestForm mode={mode} next={p.next || "/dashboard"} />
      </section>
    </main>
  );
}
