"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { joinChallenge } from "@/lib/actions";
export default function JoinForm({ code }: { code: string }) {
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  return (
    <form
      className="form-stack"
      action={async () => {
        setBusy(true);
        setError("");
        try {
          const result = await joinChallenge(code, accept);
          if (result.error) setError(result.error);
          else if (result.id) {
            router.push(`/challenges/${result.id}`);
            router.refresh();
          }
        } catch {
          setError("Could not join. Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="checkbox">
        <input
          type="checkbox"
          checked={accept}
          onChange={(e) => setAccept(e.target.checked)}
          required
        />
        <span>
          I understand the daily requirements, shared timezone, and missed-day
          rule.
        </span>
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button" disabled={!accept || busy}>
        {busy ? "Joining…" : "Accept rules and join"}
      </button>
    </form>
  );
}
