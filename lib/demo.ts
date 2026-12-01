import type { ChallengeData, CheckIn } from "./domain";
export function demoData(): ChallengeData {
  const names = [
    ["demo-you", "Casey"],
    ["demo-jordan", "Jordan"],
    ["demo-sam", "Sam"],
    ["demo-riley", "Riley"],
    ["demo-morgan", "Morgan"],
  ];
  const checkIns: CheckIn[] = [];
  for (let day = 1; day <= 4; day++) {
    for (const [id] of names) {
      if (
        (id === "demo-you" && day === 4) ||
        (id === "demo-morgan" && day >= 2)
      )
        continue;
      const date = `2027-01-0${day}`;
      checkIns.push({
        id: `${id}-${day}`,
        user_id: id,
        day: date,
        diet_log:
          id === "demo-jordan"
            ? "Eggs and toast, a packed lunch, and lentil soup for dinner. Logged it all."
            : "Kept a record of breakfast, lunch, dinner, and snacks. Kept it simple today.",
        workout_log:
          id === "demo-riley"
            ? "A 25-minute walk after work. Easy effort, glad I went."
            : "Strength session, 40 minutes. Moderate effort. Showed up even with a busy day.",
        reflection: "Having people here makes it easier to keep this promise.",
        photo_path: null,
        submitted_at: `${date}T18:20:00Z`,
      });
    }
  }
  return {
    challenge: {
      id: "demo-january",
      name: "The January Show-Up",
      description:
        "Thirty days. A few good people. A promise to ourselves, kept together.",
      creator_id: "demo-you",
      start_date: "2027-01-01",
      end_date: "2027-01-30",
      timezone: "America/Chicago",
      status: "active",
      invite_code: "",
      requires_reflection: false,
    },
    members: names.map(([user_id, display_name]) => ({
      user_id,
      display_name,
      joined_at: "2026-12-28T18:00:00Z",
      eliminated_on: user_id === "demo-morgan" ? "2027-01-02" : null,
    })),
    checkIns,
    viewerId: "demo-you",
    now: "2027-01-04T19:00:00Z",
  };
}
