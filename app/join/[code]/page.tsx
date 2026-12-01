import Link from "next/link";
import { Wordmark } from "@/components/app-shell";
import JoinForm from "@/components/challenges/join-form";
import { serverClient } from "@/lib/server";
import { isConfigured } from "@/lib/config";
import { formatDate } from "@/lib/domain";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  if (!isConfigured()) redirect("/preview");
  const { code } = await params;
  const client = await serverClient();
  const { data: c, error } = /^[a-f0-9]{32}$/.test(code)
    ? await client.rpc("ah_invite_preview", { p_code: code })
    : { data: null, error: true };
  const {
    data: { user },
  } = await client.auth.getUser();
  const next = encodeURIComponent(`/join/${code}`);
  return (
    <main className="auth-page">
      <Wordmark />
      <section className="auth-card wide">
        {!c || error ? (
          <>
            <h1>This invite is unavailable.</h1>
            <p className="muted">Ask your host for a new link.</p>
            <Link className="button" href="/dashboard">
              Your challenges
            </Link>
          </>
        ) : (
          <>
            <span className="eyebrow">YOU HAVE BEEN INVITED</span>
            <h1>{c.name}</h1>
            <p className="muted">{c.description}</p>
            <div className="rules-inset">
              <h3>
                {formatDate(c.start_date)} – {formatDate(c.end_date)}
              </h3>
              <p>
                Every day: a diet log and a workout log
                {c.requires_reflection ? ", plus a short reflection" : ""}.
              </p>
              <p>
                Submit before midnight in <strong>{c.timezone}</strong>. Missing
                a required day ends your eligibility.
              </p>
              <p>
                Your proof is visible to the group. No cash stakes in this
                release.
              </p>
            </div>
            {c.status !== "draft" && !user ? (
              <p className="muted">This challenge has already started.</p>
            ) : user ? (
              <JoinForm code={code} />
            ) : (
              <>
                <Link className="button" href={`/signup?next=${next}`}>
                  Create account to join
                </Link>
                <Link className="text-button" href={`/login?next=${next}`}>
                  Already a member? Sign in
                </Link>
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}
