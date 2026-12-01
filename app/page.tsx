import Link from "next/link";
import { Wordmark } from "@/components/app-shell";
import { isConfigured } from "@/lib/config";
export default function HomePage() {
  return (
    <div className="marketing">
      <header className="marketing-nav">
        <Wordmark />
        <nav aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <Link href="/login">Sign in</Link>
        </nav>
        <Link
          className="button small-button"
          href={isConfigured() ? "/signup" : "/demo"}
        >
          {isConfigured() ? "Start a challenge" : "Try the sample"}
        </Link>
      </header>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <span className="launch-tag">
              <span aria-hidden="true">✳</span> A FRESH START · JANUARY 1, 2027
            </span>
            <h1>
              Keep your word.
              <br />
              <em>Find your people.</em>
            </h1>
            <p>
              Small-group challenges for the habit that matters most: showing
              up. Make a commitment. Leave daily proof. Keep each other going.
            </p>
            <div className="hero-actions">
              <Link
                className="button"
                href={isConfigured() ? "/signup" : "/demo"}
              >
                {isConfigured()
                  ? "Create your challenge"
                  : "Explore a sample challenge"}
              </Link>
              <a className="hero-secondary" href="#how-it-works">
                See how it works
              </a>
            </div>
            <div className="hero-footnote">
              <span className="avatar-stack" aria-hidden="true">
                <span>J</span>
                <span>S</span>
                <span>R</span>
              </span>
              <span>
                Built for a few good people.
                <br />
                <strong>Not another audience to impress.</strong>
              </span>
            </div>
          </div>
          <div
            className="hero-preview"
            aria-label="Fictional example of a daily check-in"
          >
            <div className="preview-heading">
              <span className="eyebrow">THE JANUARY SHOW-UP</span>
              <span className="status-pill">Sample check-in</span>
            </div>
            <div className="preview-day">
              <span>MONDAY, JANUARY 4</span>
              <span>DAY 4 / 30</span>
            </div>
            <h2>
              One promise.
              <br />
              Kept today.
            </h2>
            <div className="preview-commitment">
              <span className="preview-check">✓</span>
              <div>
                <strong>Diet, documented.</strong>
                <p>A record of what you ate. No perfect day required.</p>
              </div>
            </div>
            <div className="preview-commitment">
              <span className="preview-check">✓</span>
              <div>
                <strong>Movement, logged.</strong>
                <p>A lift, a run, a walk. You made the time.</p>
              </div>
            </div>
            <div className="preview-message">
              “Busy day. Twenty minutes outside.
              <br />
              Glad I didn’t talk myself out of it.”
            </div>
            <div className="preview-footer">
              <span className="avatar">R</span>
              <div>
                <strong>Riley showed up.</strong>
                <span>And their group noticed.</span>
              </div>
              <span className="mini-sun" aria-hidden="true">
                ✳
              </span>
            </div>
          </div>
        </section>
        <section className="belief-strip">
          <span>LESS OPTIMIZING.</span>
          <strong>More following through.</strong>
          <span>EVERY DAY COUNTS.</span>
        </section>
        <section id="how-it-works" className="how-section">
          <div className="how-heading">
            <span className="eyebrow">A SIMPLE AGREEMENT</span>
            <h2>
              Consistency doesn’t need
              <br />a complicated system.
            </h2>
          </div>
          <div className="how-grid">
            <article>
              <span className="step-symbol" aria-hidden="true">
                ＋
              </span>
              <h3>Make it a group thing.</h3>
              <p>
                Invite friends into a private challenge. Agree on the dates,
                daily requirements, and one shared cutoff.
              </p>
            </article>
            <article>
              <span className="step-symbol" aria-hidden="true">
                ✓
              </span>
              <h3>Show what you did.</h3>
              <p>
                Post your diet and workout logs before midnight. Text is enough.
                A photo adds context. An honest day counts.
              </p>
            </article>
            <article>
              <span className="step-symbol" aria-hidden="true">
                ✳
              </span>
              <h3>Keep your promise visible.</h3>
              <p>
                See who showed up. Miss a required day and your eligibility
                ends. Everyone knows where they stand.
              </p>
            </article>
          </div>
        </section>
        <section className="closing-section">
          <span className="eyebrow light">PROOF, NOT PERFECTION.</span>
          <h2>
            The next small thing
            <br />
            is worth showing up for.
          </h2>
          <Link className="button" href={isConfigured() ? "/signup" : "/demo"}>
            {isConfigured()
              ? "Start with your people"
              : "Step inside the sample"}
          </Link>
          <p>Private groups · Daily proof · No cash stakes in this release</p>
        </section>
      </main>
      <footer className="marketing-footer">
        <Wordmark />
        <span>Built around showing up.</span>
        <span>January cohort in preparation</span>
      </footer>
    </div>
  );
}
