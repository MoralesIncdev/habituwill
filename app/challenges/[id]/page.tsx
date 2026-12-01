import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/server";
import { AppShell } from "@/components/app-shell";
import ChallengeWorkspace from "@/components/challenges/workspace";
import type { ChallengeData } from "@/lib/domain";
export const dynamic = "force-dynamic";
export default async function ChallengePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) notFound();
  const { client, user } = await requireUser(`/challenges/${id}`);
  const { data, error } = await client.rpc("ah_get_challenge", { p_id: id });
  if (error || !data)
    return (
      <AppShell>
        <main className="page-content">
          <section className="panel empty-state">
            <h1>This challenge is private.</h1>
            <p className="muted">
              Use your invitation to join, or return to your own groups.
            </p>
            <Link className="button" href="/dashboard">
              Your challenges
            </Link>
          </section>
        </main>
      </AppShell>
    );
  const challengeData = data as ChallengeData;
  await Promise.all(
    challengeData.checkIns.map(async (check) => {
      if (!check.photo_path) return;
      const { data: photo } = await client.storage
        .from("antehabit-proof")
        .createSignedUrl(check.photo_path, 120);
      if (photo) check.photo_url = photo.signedUrl;
    }),
  );
  const name =
    challengeData.members.find((m) => m.user_id === user.id)?.display_name ||
    "Member";
  return (
    <AppShell name={name}>
      <ChallengeWorkspace initialData={challengeData} />
    </AppShell>
  );
}
