import Link from "next/link";
import AuthForm from "@/components/auth/auth-form";
import { Wordmark } from "@/components/app-shell";
import { isConfigured } from "@/lib/config";
import { redirect } from "next/navigation";
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; notice?: string }>;
}) {
  if (!isConfigured()) redirect("/preview");
  const params = await searchParams;
  return (
    <main className="auth-page">
      <Wordmark />
      <section className="auth-card">
        <span className="eyebrow">BACK TO YOUR PEOPLE</span>
        <h1>Good to see you.</h1>
        <p className="muted">
          Your next check-in is a small commitment worth keeping.
        </p>
        {params.notice === "password-reset" && (
          <p role="status">
            Your password has been changed. Sign in with your new password.
          </p>
        )}
        {params.error && (
          <p className="form-error" role="alert">
            That confirmation link could not be verified. Try signing in or use
            the confirmation email link below to request a fresh one.
          </p>
        )}
        <AuthForm mode="login" next={params.next || "/dashboard"} />
      </section>
      <Link className="muted small" href="/demo">
        Explore a sample challenge
      </Link>
    </main>
  );
}
