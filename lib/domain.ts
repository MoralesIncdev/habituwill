export type Challenge = {
  id: string;
  name: string;
  description: string;
  creator_id: string;
  start_date: string;
  end_date: string;
  timezone: string;
  status: "draft" | "active" | "completed";
  invite_code: string;
  requires_reflection: boolean;
};
export type Member = {
  user_id: string;
  display_name: string;
  joined_at: string;
  eliminated_on: string | null;
};
export type CheckIn = {
  id: string;
  user_id: string;
  day: string;
  diet_log: string;
  workout_log: string;
  reflection: string;
  photo_path: string | null;
  submitted_at: string;
  photo_url?: string;
};
export type ChallengeData = {
  challenge: Challenge;
  members: Member[];
  checkIns: CheckIn[];
  viewerId: string;
  now: string;
};
export function localDay(timezone: string, at: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at);
  const value = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}
export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}
export function daysBetween(start: string, end: string): number {
  return Math.round(
    (Date.parse(`${end}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) /
      86400000,
  );
}
export function missedDay(
  challenge: Challenge,
  userId: string,
  checks: CheckIn[],
  today: string,
): string | null {
  if (challenge.status === "draft") return null;
  const days = new Set(
    checks.filter((c) => c.user_id === userId).map((c) => c.day),
  );
  const lastClosed =
    today > challenge.end_date ? challenge.end_date : addDays(today, -1);
  for (let d = challenge.start_date; d <= lastClosed; d = addDays(d, 1)) {
    if (!days.has(d)) return d;
  }
  return null;
}
export function participantState(data: ChallengeData, member: Member) {
  const day = localDay(data.challenge.timezone, new Date(data.now));
  if (
    member.eliminated_on ||
    missedDay(data.challenge, member.user_id, data.checkIns, day)
  )
    return "Eliminated";
  if (data.challenge.status === "draft" || day < data.challenge.start_date)
    return "Ready";
  if (data.challenge.status === "completed" || day > data.challenge.end_date)
    return "Finisher";
  return data.checkIns.some(
    (c) => c.user_id === member.user_id && c.day === day,
  )
    ? "Complete"
    : "Due today";
}
export function safeNext(value: string | null | undefined): string {
  return value &&
    /^\/(?:dashboard|join\/[a-f0-9]{32}|challenges\/[a-f0-9-]{36})$/.test(value)
    ? value
    : "/dashboard";
}
export function formatDate(day: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));
}
export function validateLogs(
  diet: string,
  workout: string,
  reflection: string,
  required: boolean,
): string | null {
  if (!diet.trim() || !workout.trim())
    return "Add both your diet log and workout log before submitting.";
  if (required && !reflection.trim())
    return "This challenge also requires a short reflection.";
  if ([diet, workout, reflection].some((v) => v.length > 3000))
    return "Keep each log under 3,000 characters.";
  return null;
}
