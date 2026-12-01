import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/server";
import { formatDate, type Challenge } from "@/lib/domain";
export const dynamic = "force-dynamic";
export default async function DashboardPage() {
  const { client, user } = await requireUser();
  const { error: profileError } = await client.rpc("ah_ensure_profile");
  const { data, error } = await client
    .from("ah_challenges")
    .select("*")
    .order("created_at", { ascending: false });
  const { data: profile } = await client
    .from("ah_profiles")
    .select("display_name")
    .eq("user_id", user.id)
    .maybeSingle();
  const name = profile?.display_name || "Member";
  return (
    <AppShell name={name}>
      <main className="page-content">
        <header className="page-heading heading-row">
          <div>
            <span className="eyebrow">YOUR COMMITMENTS</span>
            <h1>Good to see you, {name.split(" ")[0]}.</h1>
            <p className="muted">
              Consistency starts with the next small thing.
            </p>
          </div>
          <Link className="button" href="/challenges/new">
            Create a challenge
          </Link>
        </header>
        {error || profileError ? (
          <section className="panel empty-state">
            <h2>Your groups could not load.</h2>
            <p className="muted">
              Your account is signed in. Please try again shortly.
            </p>
          </section>
        ) : data?.length ? (
          <div className="challenge-grid">
            {(data as Challenge[]).map((c) => (
              <Link
                className="challenge-card"
                href={`/challenges/${c.id}`}
                key={c.id}
              >
                <span className="eyebrow">
                  {c.status === "draft"
                    ? "INVITING YOUR PEOPLE"
                    : c.status.toUpperCase()}
                </span>
                <h2>{c.name}</h2>
                <p className="muted">
                  {c.description || "Daily proof. A group that notices."}
                </p>
                <div className="card-bottom">
                  <span>
                    {formatDate(c.start_date)} – {formatDate(c.end_date)}
                  </span>
                  <span className="status-pill">
                    {c.status === "draft"
                      ? "Draft"
                      : c.status === "completed"
                        ? "Finished"
                        : "In progress"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <section className="panel empty-state">
            <span className="large-symbol" aria-hidden="true">
              ＋
            </span>
            <h2>A fresh start needs a few good people.</h2>
            <p className="muted">
              Create your first challenge, or use an invite from a friend to
              join theirs.
            </p>
            <Link className="button" href="/challenges/new">
              Start your first challenge
            </Link>
          </section>
        )}
        <section className="quiet-note">
          <span className="eyebrow">THE ANTEHABIT WAY</span>
          <p>
            Agree on the rules. Leave daily proof. Let your people keep you
            accountable.
          </p>
        </section>
      </main>
    </AppShell>
  );
}
