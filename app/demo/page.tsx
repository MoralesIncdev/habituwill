import { AppShell } from "@/components/app-shell";
import ChallengeWorkspace from "@/components/challenges/workspace";
import { demoData } from "@/lib/demo";
export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  return (
    <AppShell demo name="Casey">
      <ChallengeWorkspace initialData={demoData()} demo initialView={view} />
    </AppShell>
  );
}
