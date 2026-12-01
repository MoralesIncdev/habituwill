"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "./server";
import { validateLogs } from "./domain";

export type ActionResult = { error?: string; id?: string; ok?: boolean };
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function message(error: { message: string; code?: string } | null) {
  if (!error) return undefined;
  if (error.code === "P0001") return error.message;
  if (error.code === "PGRST202" || error.code === "42P01")
    return "This group is not available yet. Please try again after setup is complete.";
  return "We could not save that change. Please try again.";
}
export async function createChallenge(form: FormData): Promise<ActionResult> {
  const { client } = await requireUser();
  const name = String(form.get("name") || "").trim();
  const description = String(form.get("description") || "").trim();
  const start = String(form.get("start") || "");
  const end = String(form.get("end") || "");
  if (
    name.length < 3 ||
    name.length > 80 ||
    description.length > 1000 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(end)
  )
    return { error: "Add a name and valid start and end dates." };
  const { data, error } = await client.rpc("ah_create_challenge", {
    p_name: name,
    p_description: description,
    p_start: start,
    p_end: end,
    p_timezone: String(form.get("timezone") || "America/Chicago"),
    p_reflection: form.get("reflection") === "on",
  });
  if (error) return { error: message(error) };
  revalidatePath("/dashboard");
  return { id: data as string };
}
export async function joinChallenge(
  code: string,
  accept: boolean,
): Promise<ActionResult> {
  if (!/^[a-f0-9]{32}$/.test(code))
    return { error: "This invite is unavailable." };
  const { client } = await requireUser(`/join/${code}`);
  const { data, error } = await client.rpc("ah_join_challenge", {
    p_code: code,
    p_accept_rules: accept,
  });
  if (error) return { error: message(error) };
  revalidatePath("/dashboard");
  return { id: data as string };
}
export async function startChallenge(id: string): Promise<ActionResult> {
  if (!uuid.test(id)) return { error: "This challenge is unavailable." };
  const { client } = await requireUser(`/challenges/${id}`);
  const { error } = await client.rpc("ah_start_challenge", { p_id: id });
  if (error) return { error: message(error) };
  revalidatePath(`/challenges/${id}`);
  return { ok: true };
}
export async function submitCheckIn(
  id: string,
  form: FormData,
): Promise<ActionResult> {
  if (!uuid.test(id)) return { error: "This challenge is unavailable." };
  const diet = String(form.get("diet") || "");
  const workout = String(form.get("workout") || "");
  const reflection = String(form.get("reflection") || "");
  const invalid = validateLogs(diet, workout, reflection, false);
  if (invalid) return { error: invalid };
  const { client } = await requireUser(`/challenges/${id}`);
  const { error } = await client.rpc("ah_submit_checkin", {
    p_id: id,
    p_diet: diet,
    p_workout: workout,
    p_reflection: reflection,
    p_photo: form.get("photo_path") || null,
  });
  if (error) return { error: message(error) };
  revalidatePath(`/challenges/${id}`);
  return { ok: true };
}
