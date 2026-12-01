import Link from "next/link";
import AuthForm from "@/components/auth/auth-form";
import { Wordmark } from "@/components/app-shell";
import { isConfigured } from "@/lib/config";
import { redirect } from "next/navigation";
export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (!isConfigured()) redirect("/preview");
  const params = await searchParams;
  return (
    <main className="auth-page">
      <Wordmark />
      <section className="auth-card">
        <span className="eyebrow">MAKE IT A COMMITMENT</span>
        <h1>Show up, together.</h1>
        <p className="muted">
          Create your account to start a challenge or join your people.
        </p>
        <AuthForm mode="signup" next={params.next || "/dashboard"} />
      </section>
      <Link className="muted small" href="/demo">
        Explore a sample challenge
      </Link>
    </main>
  );
}
