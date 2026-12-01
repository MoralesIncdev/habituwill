"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  addDays,
  daysBetween,
  formatDate,
  localDay,
  participantState,
  validateLogs,
  type ChallengeData,
} from "@/lib/domain";
import { submitCheckIn, startChallenge } from "@/lib/actions";
import { browserClient } from "@/lib/supabase";
import { demoData } from "@/lib/demo";

const storageKey = "antehabit-sample-v1";
async function proofImage(file: File): Promise<Blob> {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw new Error("Choose a JPG, PNG, or WebP photo under 5 MB.");
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas
      .getContext("2d")!
      .drawImage(image, 0, 0, canvas.width, canvas.height);
    // Re-encoding discards original EXIF/location metadata.
    return await new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(
                new Error(
                  "This photo could not be prepared. Try a different image.",
                ),
              ),
        "image/jpeg",
        0.85,
      ),
    );
  } finally {
    image.close();
  }
}
export default function ChallengeWorkspace({
  initialData,
  demo = false,
  initialView = "today",
}: {
  initialData: ChallengeData;
  demo?: boolean;
  initialView?: string;
}) {
  const [sample, setSample] = useState(initialData);
  const data = demo ? sample : initialData;
  const [tab, setTab] = useState(initialView === "rules" ? "rules" : "today");
  const [selectedDay, setSelectedDay] = useState(
    localDay(initialData.challenge.timezone, new Date(initialData.now)),
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const router = useRouter();
  useEffect(() => {
    if (!demo) {
      const timer = setInterval(() => router.refresh(), 60000);
      return () => clearInterval(timer);
    }
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (
        saved?.version === 1 &&
        saved.data?.challenge?.id === "demo-january" &&
        Array.isArray(saved.data?.checkIns) &&
        Array.isArray(saved.data?.members)
      ) {
        // Hydrate the optional browser-local sample after SSR. Live data never uses this store.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSample(saved.data);
        setSelectedDay(
          localDay(saved.data.challenge.timezone, new Date(saved.data.now)),
        );
      }
    } catch {
      /* A blocked or full browser store does not prevent the sample from working. */
    }
  }, [demo, router]);
  function saveSample(next: ChallengeData) {
    setSample(next);
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ version: 1, data: next }),
      );
    } catch {
      setNotice(
        "The sample changed, but this browser could not save it for later.",
      );
    }
  }
  const { challenge: c, members, checkIns } = data;
  const today = localDay(c.timezone, new Date(data.now));
  const me = members.find((m) => m.user_id === data.viewerId)!;
  const myStatus = participantState(data, me);
  const current = checkIns.find(
    (ci) => ci.user_id === data.viewerId && ci.day === today,
  );
  const active = members.filter(
    (m) => participantState(data, m) !== "Eliminated",
  );
  const done = checkIns.filter(
    (ci) => ci.day === today && active.some((m) => m.user_id === ci.user_id),
  );
  const dayNumber = Math.max(
    0,
    Math.min(
      daysBetween(c.start_date, today) + 1,
      daysBetween(c.start_date, c.end_date) + 1,
    ),
  );
  const canPost =
    c.status === "active" &&
    today >= c.start_date &&
    today <= c.end_date &&
    myStatus !== "Eliminated";
  const owner = c.creator_id === data.viewerId;
  const feed = checkIns
    .filter((ci) => ci.day === selectedDay)
    .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
  const startOfWeek = addDays(
    c.start_date,
    Math.floor(Math.max(0, daysBetween(c.start_date, today)) / 7) * 7,
  );
  const weekDays = Array.from({ length: 7 }, (_, i) =>
    addDays(startOfWeek, i),
  ).filter((d) => d <= c.end_date);
  const selectTab = (value: string) => {
    setTab(value);
    setError("");
    setNotice("");
  };
  async function submit(form: FormData) {
    const invalid = validateLogs(
      String(form.get("diet") || ""),
      String(form.get("workout") || ""),
      String(form.get("reflection") || ""),
      c.requires_reflection,
    );
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    let uploaded: string | null = null;
    try {
      if (demo) {
        const next = {
          ...data,
          checkIns: [
            ...checkIns.filter(
              (ci) => !(ci.user_id === data.viewerId && ci.day === today),
            ),
            {
              id: `sample-${today}`,
              user_id: data.viewerId,
              day: today,
              diet_log: String(form.get("diet")).trim(),
              workout_log: String(form.get("workout")).trim(),
              reflection: String(form.get("reflection") || "").trim(),
              photo_path: null,
              submitted_at: current?.submitted_at || data.now,
            },
          ],
        };
        saveSample(next);
        setNotice(
          "Sample check-in complete. Your group can see that you showed up.",
        );
      } else {
        const client = browserClient();
        if (file) {
          const blob = await proofImage(file);
          uploaded = `${c.id}/${data.viewerId}/${crypto.randomUUID()}.jpg`;
          const { error } = await client.storage
            .from("antehabit-proof")
            .upload(uploaded, blob, {
              contentType: "image/jpeg",
              upsert: false,
            });
          if (error)
            throw new Error(
              "Your photo did not upload. Your check-in has not been submitted; please retry.",
            );
        }
        form.set("photo_path", uploaded || current?.photo_path || "");
        const result = await submitCheckIn(c.id, form);
        if (result.error) throw new Error(result.error);
        setNotice("Check-in complete. Your proof is saved for the group.");
        setFile(null);
        router.refresh();
      }
    } catch (e) {
      if (uploaded)
        await browserClient()
          .storage.from("antehabit-proof")
          .remove([uploaded]);
      setError(
        e instanceof Error
          ? e.message
          : "Your proof could not be saved. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(
        `${location.origin}/join/${c.invite_code}`,
      );
      setNotice("Invite link copied. Send it to your people.");
    } catch {
      setError("Could not copy. Select the invite link shown below instead.");
    }
  }
  return (
    <main className="page-content workspace">
      <header className="page-heading heading-row">
        <div>
          <span className="eyebrow">
            {c.status === "draft"
              ? "GET YOUR PEOPLE TOGETHER"
              : c.status === "completed"
                ? "THE FINISH LINE"
                : "THE DAILY COMMITMENT"}
          </span>
          <h1>{c.name}</h1>
          <p className="muted">{c.description}</p>
        </div>
        <div className="header-actions">
          <span className="status-pill dark">
            {c.status === "draft"
              ? "Inviting members"
              : c.status === "completed"
                ? "Challenge finished"
                : `Day ${dayNumber} of ${daysBetween(c.start_date, c.end_date) + 1}`}
          </span>
          <span className="muted small">
            {formatDate(c.start_date)} – {formatDate(c.end_date)}
          </span>
        </div>
      </header>
      <div
        className="challenge-tabs"
        role="tablist"
        aria-label="Challenge views"
      >
        {[
          ["today", "Today"],
          ["feed", "Group proof"],
          ["rules", "The agreement"],
        ].map(([id, label]) => (
          <button
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls="challenge-view"
            className={tab === id ? "selected" : ""}
            onClick={() => selectTab(id)}
            key={id}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="notice-area" aria-live="polite">
        {notice && <p className="form-success">{notice}</p>}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <section
        id="challenge-view"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
      >
        {c.status === "draft" && tab !== "rules" ? (
          <div className="workspace-grid">
            <section className="panel">
              <span className="eyebrow">THIS IS WHERE IT STARTS</span>
              <h2>Bring your people in.</h2>
              <p className="muted">
                The host starts the challenge after everyone has joined and
                accepted the rules. No late joins once it begins.
              </p>
              <div className="invite-box">
                <label>
                  Private invitation
                  <input
                    readOnly
                    value={`/join/${c.invite_code}`}
                    onFocus={(e) => e.target.select()}
                  />
                </label>
                <button className="button secondary" onClick={copyInvite}>
                  Copy invite link
                </button>
              </div>
              {owner && (
                <button
                  className="button"
                  disabled={busy || members.length < 2}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const result = await startChallenge(c.id);
                      if (result.error) setError(result.error);
                      else router.refresh();
                    } catch {
                      setError("Could not start. Please retry.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Lock rules and start challenge
                </button>
              )}
              <p className="muted small">
                {members.length < 2
                  ? "At least two people are needed to start."
                  : "Starting locks the roster, dates, timezone, and daily requirements."}
              </p>
            </section>
            <Roster data={data} />
          </div>
        ) : tab === "today" ? (
          <>
            <section className="daily-brief">
              <div>
                <span className="eyebrow light">
                  {myStatus === "Complete"
                    ? "PROMISE KEPT"
                    : myStatus === "Eliminated"
                      ? "YOUR CHALLENGE STATUS"
                      : myStatus === "Finisher"
                        ? "YOU MADE IT"
                        : "ONE DAY AT A TIME"}
                </span>
                <h2>
                  {myStatus === "Complete"
                    ? "You showed up today."
                    : myStatus === "Eliminated"
                      ? "A missed day ended your eligibility."
                      : myStatus === "Finisher"
                        ? "You kept the commitment."
                        : today < c.start_date
                          ? "Your group is ready."
                          : "Your people are showing up."}
                </h2>
                <p>
                  {myStatus === "Eliminated"
                    ? "You can still follow the group. Your earlier proof stays visible."
                    : `${done.length} of ${active.length} eligible members have posted today. ${current ? "See what they shared." : "Keep your promise before the day is over."}`}
                </p>
              </div>
              <div className="brief-count">
                <strong>
                  {done.length}
                  <span>/{active.length}</span>
                </strong>
                <span>complete today</span>
              </div>
            </section>
            <div className="workspace-grid">
              <section className="panel proof-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">{formatDate(today)}</span>
                    <h2>
                      {current ? "Your proof is in." : "Leave your proof."}
                    </h2>
                  </div>
                  <span className={`status-pill ${current ? "good" : ""}`}>
                    {myStatus}
                  </span>
                </div>
                <p className="muted">
                  Midnight cutoff · {c.timezone}. Text is enough. Your group can
                  see what you submit.
                </p>
                {canPost ? (
                  <form
                    action={submit}
                    className="form-stack"
                    key={`${today}-${current?.id || "new"}`}
                  >
                    <label>
                      Diet log <span className="required-note">Required</span>
                      <textarea
                        name="diet"
                        rows={3}
                        maxLength={3000}
                        required
                        defaultValue={current?.diet_log}
                        placeholder="What did you eat today? A simple record is enough."
                      />
                    </label>
                    <label>
                      Workout log{" "}
                      <span className="required-note">Required</span>
                      <textarea
                        name="workout"
                        rows={3}
                        maxLength={3000}
                        required
                        defaultValue={current?.workout_log}
                        placeholder="Activity, duration, and effort. A walk or mobility session counts."
                      />
                    </label>
                    <label>
                      A line to remember{" "}
                      <span className="required-note">
                        {c.requires_reflection ? "Required" : "Optional"}
                      </span>
                      <input
                        name="reflection"
                        maxLength={3000}
                        required={c.requires_reflection}
                        defaultValue={current?.reflection}
                        placeholder="What made showing up possible today?"
                      />
                    </label>
                    {!demo && (
                      <label className="upload-field">
                        Add a proof photo{" "}
                        <span className="required-note">Optional</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => setFile(e.target.files?.[0] || null)}
                        />
                        <span className="field-note">
                          JPG, PNG, or WebP · up to 5 MB. Visible only to your
                          group.
                        </span>
                      </label>
                    )}
                    <div className="submit-row">
                      <span className="muted small">
                        {current
                          ? "You can update today’s proof until midnight."
                          : "Two honest logs. One promise kept."}
                      </span>
                      <button className="button" disabled={busy}>
                        {busy
                          ? "Saving your proof…"
                          : current
                            ? "Update today’s proof"
                            : "Submit today’s proof"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="empty-state compact">
                    <h3>
                      {myStatus === "Eliminated"
                        ? "Keep cheering your people on."
                        : c.status === "completed"
                          ? "This chapter is complete."
                          : `Check-ins open ${formatDate(c.start_date)}.`}
                    </h3>
                    <button
                      className="button secondary"
                      onClick={() => selectTab("feed")}
                    >
                      See the group’s proof
                    </button>
                  </div>
                )}
              </section>
              <aside className="right-column">
                <Roster data={data} />
                <section className="quiet-note">
                  <span className="eyebrow">PROOF, NOT PERFECTION</span>
                  <p>
                    Some days it’s a great session.
                    <br />
                    Some days it’s a walk.
                    <br />
                    Both are a promise kept.
                  </p>
                </section>
              </aside>
            </div>
          </>
        ) : tab === "feed" ? (
          <>
            <div className="section-heading">
              <div>
                <span className="eyebrow">PEOPLE WHO NOTICE</span>
                <h2>The group’s proof.</h2>
              </div>
              <span className="muted small">Private to this challenge</span>
            </div>
            <div className="day-strip" aria-label="Proof by day">
              {weekDays.map((day) => (
                <button
                  type="button"
                  key={day}
                  disabled={day > today}
                  onClick={() => setSelectedDay(day)}
                  aria-pressed={selectedDay === day}
                  className={selectedDay === day ? "selected" : ""}
                >
                  <span>
                    {new Intl.DateTimeFormat("en-US", {
                      weekday: "short",
                      timeZone: "UTC",
                    }).format(new Date(`${day}T12:00:00Z`))}
                  </span>
                  <strong>{Number(day.slice(-2))}</strong>
                  <span className="day-mark">
                    {checkIns.some((ci) => ci.day === day) ? "●" : "·"}
                  </span>
                </button>
              ))}
            </div>
            <div className="proof-grid">
              {feed.length ? (
                feed.map((check) => (
                  <article className="panel feed-card" key={check.id}>
                    <div className="member-row">
                      <span className="avatar">
                        {members
                          .find((m) => m.user_id === check.user_id)
                          ?.display_name.charAt(0)}
                      </span>
                      <div>
                        <strong>
                          {
                            members.find((m) => m.user_id === check.user_id)
                              ?.display_name
                          }
                          {check.user_id === data.viewerId && " (you)"}
                        </strong>
                        <small className="muted">
                          {formatDate(check.day)} ·{" "}
                          {new Intl.DateTimeFormat("en-US", {
                            hour: "numeric",
                            minute: "2-digit",
                            timeZone: c.timezone,
                          }).format(new Date(check.submitted_at))}
                        </small>
                      </div>
                      <span className="status-pill good">Complete</span>
                    </div>
                    <div className="log-section">
                      <span className="eyebrow">DIET</span>
                      <p>{check.diet_log}</p>
                    </div>
                    <div className="log-section">
                      <span className="eyebrow">MOVEMENT</span>
                      <p>{check.workout_log}</p>
                    </div>
                    {check.reflection && (
                      <blockquote>{check.reflection}</blockquote>
                    )}
                    {check.photo_url && (
                      <Image
                        className="proof-image"
                        src={check.photo_url}
                        alt="Proof photo shared with this challenge"
                        width={800}
                        height={600}
                        unoptimized
                      />
                    )}
                    {check.photo_path && !check.photo_url && (
                      <p className="muted small">
                        The photo could not load. Refresh to try again.
                      </p>
                    )}
                    <span className="muted small">
                      Participant-submitted proof
                    </span>
                  </article>
                ))
              ) : (
                <section className="panel empty-state">
                  <h3>No proof for {formatDate(selectedDay)} yet.</h3>
                  <p className="muted">A good moment to be the first.</p>
                </section>
              )}
            </div>
          </>
        ) : (
          <section className="panel agreement">
            <span className="eyebrow">THE AGREEMENT</span>
            <h2>Simple rules. Kept together.</h2>
            <div className="agreement-grid">
              <div>
                <h3>Document your day.</h3>
                <p>
                  A diet log and a workout log, every day
                  {c.requires_reflection ? ", plus a short reflection" : ""}.
                  Text is enough. An optional photo can add context.
                </p>
              </div>
              <div>
                <h3>One shared cutoff.</h3>
                <p>
                  Before midnight in <strong>{c.timezone}</strong>, from{" "}
                  {formatDate(c.start_date)} through {formatDate(c.end_date)},
                  inclusive. A saved draft is not a submitted check-in.
                </p>
              </div>
              <div>
                <h3>A missed day counts.</h3>
                <p>
                  Miss a required day and your eligibility ends. The roster and
                  rules are locked when the host starts the challenge.
                </p>
              </div>
              <div>
                <h3>Your group is the audience.</h3>
                <p>
                  Proof is private to members. No cash stakes in this release.
                  Ties are shared finishes; if everyone is eliminated, there is
                  no finisher.
                </p>
              </div>
            </div>
            <p className="muted small">
              For an upload problem, retry before the cutoff and contact your
              host. A complete check-in shows a confirmation and appears in
              Group proof.
            </p>
          </section>
        )}
      </section>
      {demo && (
        <section className="sample-controls">
          <span className="eyebrow">EXPLORE THE SAMPLE</span>
          <p className="muted small">
            Submit today’s logs, then advance the sample date to see how the
            missed-day rule works.
          </p>
          <div className="button-row">
            <button
              className="button secondary"
              onClick={() => {
                const next = {
                  ...data,
                  now: new Date(Date.parse(data.now) + 86400000).toISOString(),
                };
                saveSample(next);
                setSelectedDay(localDay(c.timezone, new Date(next.now)));
                setNotice(
                  "Sample date advanced. The roster now reflects any missed deadlines.",
                );
              }}
            >
              Advance sample day
            </button>
            <button
              className="text-button"
              onClick={() => {
                const next = demoData();
                saveSample(next);
                setSelectedDay("2027-01-04");
                setNotice("Sample reset.");
                setError("");
                setTab("today");
              }}
            >
              Reset sample
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
function Roster({ data }: { data: ChallengeData }) {
  return (
    <section className="panel roster">
      <div className="panel-heading">
        <h2>Your people.</h2>
        <span className="muted small">{data.members.length} members</span>
      </div>
      {data.members.map((member) => {
        const status = participantState(data, member);
        return (
          <div className="member-row" key={member.user_id}>
            <span
              className={`avatar ${status === "Eliminated" ? "faded" : ""}`}
            >
              {member.display_name.charAt(0)}
            </span>
            <div>
              <strong>
                {member.display_name}
                {member.user_id === data.viewerId && " (you)"}
              </strong>
              <small
                className={
                  status === "Eliminated"
                    ? "muted"
                    : status === "Complete" || status === "Finisher"
                      ? "success-text"
                      : "muted"
                }
              >
                {status}
              </small>
            </div>
            <span
              className={`member-check ${status === "Complete" || status === "Finisher" ? "done" : ""}`}
              aria-hidden="true"
            >
              {status === "Complete" || status === "Finisher"
                ? "✓"
                : status === "Eliminated"
                  ? "—"
                  : "○"}
            </span>
          </div>
        );
      })}
      <p className="muted small roster-footer">Consistency is visible here.</p>
    </section>
  );
}
