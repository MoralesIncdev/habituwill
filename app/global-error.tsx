"use client";
import { useEffect } from "react";
import { reportClientError } from "@/lib/monitoring-client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => reportClientError(error), [error]);
  return (
    <html lang="en">
      <body>
        <main>
          <h1>AnteHabit could not load.</h1>
          <button onClick={reset}>Try again</button>
        </main>
      </body>
    </html>
  );
}
