import Link from "next/link";
export default function NotFound() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Nothing here just yet.</h1>
        <p className="muted">Check your link or return to AnteHabit.</p>
        <Link className="button" href="/">
          AnteHabit home
        </Link>
      </section>
    </main>
  );
}
