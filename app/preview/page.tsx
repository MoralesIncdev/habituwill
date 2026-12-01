import Link from "next/link";
import { Wordmark } from "@/components/app-shell";
export default function PreviewPage() {
  return (
    <main className="auth-page">
      <Wordmark />
      <section className="auth-card">
        <span className="eyebrow">FIRST COHORT · JANUARY 1, 2027</span>
        <h1>The next chapter starts together.</h1>
        <p className="muted">
          Live accounts and invitations are not open yet. In the meantime, try a
          sample challenge: post your proof, see the group, and explore how the
          daily cutoff works.
        </p>
        <Link className="button" href="/demo">
          Explore the sample challenge
        </Link>
        <Link className="text-button" href="/">
          Back to AnteHabit
        </Link>
      </section>
    </main>
  );
}
