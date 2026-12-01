import CreateChallengeForm from "@/components/challenges/create-challenge-form";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/server";
export default async function NewChallengePage() {
  await requireUser();
  return (
    <AppShell>
      <main className="page-content narrow">
        <header className="page-heading">
          <span className="eyebrow">START SMALL. KEEP YOUR WORD.</span>
          <h1>Make the commitment.</h1>
          <p className="muted">
            Set the rules. Invite your people. Show up for each other.
          </p>
        </header>
        <section className="panel">
          <CreateChallengeForm />
        </section>
      </main>
    </AppShell>
  );
}
