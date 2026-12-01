"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createChallenge } from "@/lib/actions";
import { addDays, localDay } from "@/lib/domain";
const zones = [
  "America/Chicago",
  "America/New_York",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Australia/Sydney",
  "UTC",
];
export default function CreateChallengeForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const today = localDay("America/Chicago");
  const launch = today > "2027-01-01" ? today : "2027-01-01";
  return (
    <form
      action={async (form) => {
        setBusy(true);
        setError("");
        try {
          const result = await createChallenge(form);
          if (result.error) setError(result.error);
          else if (result.id) {
            router.push(`/challenges/${result.id}`);
            router.refresh();
          }
        } catch {
          setError(
            "Could not create the challenge. Your details are still here; please retry.",
          );
        } finally {
          setBusy(false);
        }
      }}
      className="form-stack"
    >
      <label>
        Challenge name
        <input
          name="name"
          minLength={3}
          maxLength={80}
          required
          placeholder="The January Show-Up"
        />
      </label>
      <label>
        What are you committing to?
        <textarea
          name="description"
          maxLength={1000}
          rows={3}
          placeholder="A small group, 30 days, and a promise to keep showing up."
        />
      </label>
      <div className="form-grid">
        <label>
          First day
          <input
            type="date"
            name="start"
            defaultValue={launch}
            min={today}
            required
          />
        </label>
        <label>
          Last day
          <input
            type="date"
            name="end"
            defaultValue={addDays(launch, 29)}
            min={today}
            required
          />
        </label>
      </div>
      <label>
        Challenge timezone
        <select name="timezone" defaultValue="America/Chicago">
          {zones.map((z) => (
            <option key={z}>{z}</option>
          ))}
        </select>
        <span className="field-note">
          Everyone shares one midnight cutoff. This cannot change after the
          challenge starts.
        </span>
      </label>
      <div className="rules-inset">
        <h3>Two daily commitments.</h3>
        <p>
          <strong>Diet log.</strong> Document what you ate. Text or a photo is
          enough; calorie counting is optional.
        </p>
        <p>
          <strong>Workout log.</strong> Share the activity, duration, and
          effort. Walking and mobility count.
        </p>
        <label className="checkbox">
          <input type="checkbox" name="reflection" />
          <span>Also require one line of reflection</span>
        </label>
      </div>
      <p className="muted small">
        Post both logs before midnight. Miss a required day and you leave the
        eligible roster. The first release has no cash stakes.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button" disabled={busy}>
        {busy ? "Creating your challenge…" : "Create challenge"}
      </button>
    </form>
  );
}
