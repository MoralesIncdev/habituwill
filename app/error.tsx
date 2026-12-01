"use client";
import Link from "next/link";
import { useEffect } from "react";
import { reportClientError } from "@/lib/monitoring-client";
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => reportClientError(error), [error]);
  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">LET’S TRY THAT AGAIN</span>
        <h1>This page could not load.</h1>
        <p className="muted">Your saved proof is not changed by this error.</p>
        <button className="button" onClick={reset}>
          Try again
        </button>
        <Link className="text-button" href="/dashboard">
          Your challenges
        </Link>
      </section>
    </main>
  );
}
