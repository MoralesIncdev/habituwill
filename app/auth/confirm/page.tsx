import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Wordmark } from "@/components/app-shell";
import { confirmEmail } from "@/lib/auth-actions";
import { emailDestination } from "@/lib/auth-flow";
import { isConfigured } from "@/lib/config";

export const metadata: Metadata = {
  title: "Confirm your email",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";
export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{
    token_hash?: string;
    type?: string;
    code?: string;
    next?: string;
  }>;
}) {
  if (!isConfigured()) redirect("/preview");
  const p = await searchParams;
  const origin = new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ).origin;
  const next = emailDestination(p.next, origin);
  const type = p.type || (p.code ? "email" : "");
  const recovery = type === "recovery";
  const valid =
    (type === "email" && !!(p.token_hash || p.code)) ||
    (recovery && !!p.token_hash);
  return (
    <main className="auth-page">
      <Wordmark />
      <section className="auth-card">
        <span className="eyebrow">
          {recovery ? "GET BACK TO YOUR PEOPLE" : "ONE MORE SMALL STEP"}
        </span>
        <h1>
          {valid
            ? recovery
              ? "Reset your password."
              : "Confirm your email."
            : "This link is incomplete."}
        </h1>
        <p className="muted">
          {valid
            ? recovery
              ? "Continue to choose a new password for your AnteHabit account."
              : "Confirm this email address to continue. Your challenge invitation will be waiting."
            : "Request a fresh email and use its latest link."}
        </p>
        {valid ? (
          <form action={confirmEmail} className="form-stack">
            <input type="hidden" name="token_hash" value={p.token_hash || ""} />
            <input type="hidden" name="code" value={p.code || ""} />
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="next" value={next} />
            <button className="button">
              {recovery ? "Continue to password reset" : "Confirm email"}
            </button>
          </form>
        ) : (
          <Link
            className="button"
            href={
              "/auth/problem?flow=" +
              (recovery ? "recovery" : "confirmation") +
              "&next=" +
              encodeURIComponent(next)
            }
          >
            Request a new email
          </Link>
        )}
        <p className="muted small">
          Only continue if you requested this email.
        </p>
      </section>
    </main>
  );
}
