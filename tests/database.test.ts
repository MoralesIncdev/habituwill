import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const host = "10000000-0000-4000-8000-000000000001";
const friend = "10000000-0000-4000-8000-000000000002";
const outsider = "10000000-0000-4000-8000-000000000003";
async function fixture() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('sub',auth.uid(),'user_metadata',jsonb_build_object('name','Test member')) $$;
    grant usage on schema auth to anon,authenticated,service_role;
    grant execute on function auth.uid(),auth.jwt() to anon,authenticated,service_role;
    insert into auth.users values('${host}'),('${friend}'),('${outsider}');`);
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/20261201172517_antehabit_challenge_core.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  return db;
}

async function storageFixture(db: PGlite) {
  await db.exec(`reset role;
    create schema storage;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner_id text default auth.uid()::text);
    create function storage.foldername(text) returns text[] language sql immutable as $$ select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
    alter table storage.objects enable row level security;
    grant usage on schema storage to authenticated;
    grant select,insert,delete on storage.objects to authenticated;
    grant execute on function storage.foldername(text) to authenticated;`);
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/20261201172530_antehabit_private_photos.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
}
async function asUser(db: PGlite, id: string) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  await db.exec("set role authenticated");
}
async function challenge(db: PGlite) {
  await asUser(db, host);
  const result = await db.query<{ id: string }>(
    "select public.ah_create_challenge('Our January promise','A private test',current_date,current_date+2,'UTC',false) as id",
  );
  const id = result.rows[0].id;
  const code = (
    await db.query<{ invite_code: string }>(
      "select invite_code from public.ah_challenges where id=$1",
      [id],
    )
  ).rows[0].invite_code;
  return { id, code };
}

test("two users create, join idempotently, start, post proof, and exclude an outsider", async () => {
  const db = await fixture();
  try {
    const { id, code } = await challenge(db);
    await asUser(db, friend);
    await assert.rejects(
      () => db.query("select ah_join_challenge($1,false)", [code]),
      /Accept the challenge rules/,
    );
    await db.query("select ah_join_challenge($1,true)", [code]);
    await db.query("select ah_join_challenge($1,true)", [code]);
    assert.equal((await db.query("select * from ah_members")).rows.length, 2);
    await assert.rejects(
      () => db.query("select ah_start_challenge($1)", [id]),
      /Only the host/,
    );
    await asUser(db, host);
    await db.query("select ah_start_challenge($1)", [id]);
    await db.query(
      "select ah_submit_checkin($1,'Meals logged','20 minute walk','',null)",
      [id],
    );
    await db.query(
      "select ah_submit_checkin($1,'Meals updated','20 minute walk','',null)",
      [id],
    );
    assert.equal((await db.query("select * from ah_checkins")).rows.length, 1);
    await asUser(db, friend);
    const proof = await db.query<{ diet_log: string }>(
      "select diet_log from ah_checkins",
    );
    assert.equal(proof.rows[0].diet_log, "Meals updated");
    await asUser(db, outsider);
    for (const table of [
      "ah_challenges",
      "ah_members",
      "ah_checkins",
      "ah_events",
    ])
      assert.equal((await db.query(`select * from ${table}`)).rows.length, 0);
    await assert.rejects(
      () => db.query("select ah_get_challenge($1)", [id]),
      /private/,
    );
    const preview = (
      await db.query<{ value: Record<string, unknown> }>(
        "select ah_invite_preview($1) as value",
        [code],
      )
    ).rows[0].value;
    assert.equal(preview.name, "Our January promise");
    for (const hidden of ["members", "checkIns", "creator_id", "invite_code"])
      assert.equal(preview[hidden], undefined);
    await assert.rejects(
      () => db.query("select ah_join_challenge($1,true)", [code]),
      /has started/,
    );
    await assert.rejects(
      () =>
        db.query("update ah_challenges set status='draft' where id=$1", [id]),
      /permission denied/,
    );
    await assert.rejects(
      () => db.query("select ah_reconcile($1)", [id]),
      /permission denied/,
    );
  } finally {
    await db.close();
  }
});

test("missed past days cannot be repaired with a new current-day post and reconciliation is idempotent", async () => {
  const db = await fixture();
  try {
    const { id, code } = await challenge(db);
    await asUser(db, friend);
    await db.query("select ah_join_challenge($1,true)", [code]);
    await asUser(db, host);
    await db.query("select ah_start_challenge($1)", [id]);
    await db.query(
      "select ah_submit_checkin($1,'Meals logged','Walked','',null)",
      [id],
    );
    await db.exec("reset role");
    // Move the fixture across a closed day without exposing a clock argument to clients.
    await db.query(
      "update ah_challenges set start_date=current_date-1,end_date=current_date+1 where id=$1",
      [id],
    );
    await db.query(
      "update ah_checkins set day=current_date-1 where challenge_id=$1",
      [id],
    );
    await asUser(db, friend);
    await assert.rejects(
      () =>
        db.query(
          "select ah_submit_checkin($1,'Late meals','Late workout','',null)",
          [id],
        ),
      /missed a previous deadline/,
    );
    await db.query("select ah_get_challenge($1)", [id]);
    await db.query("select ah_get_challenge($1)", [id]);
    const members = await db.query<{
      user_id: string;
      eliminated_on: string | null;
    }>("select user_id,eliminated_on::text from ah_members");
    assert.ok(members.rows.find((m) => m.user_id === friend)?.eliminated_on);
    assert.equal(
      members.rows.find((m) => m.user_id === host)?.eliminated_on,
      null,
    );
    assert.equal(
      (await db.query("select * from ah_events where kind='eliminated'")).rows
        .length,
      1,
    );
    await asUser(db, host);
    await db.query(
      "select ah_submit_checkin($1,'Today meals','Today movement','',null)",
      [id],
    );
    assert.equal((await db.query("select * from ah_checkins")).rows.length, 2);
  } finally {
    await db.close();
  }
});

test("no late edits, spoofed evidence, or one-person starts; future check-ins stay closed", async () => {
  const db = await fixture();
  try {
    const { id, code } = await challenge(db);
    await assert.rejects(
      () => db.query("select ah_start_challenge($1)", [id]),
      /at least one other/,
    );
    await asUser(db, friend);
    await db.query("select ah_join_challenge($1,true)", [code]);
    await asUser(db, host);
    await db.query("select ah_start_challenge($1)", [id]);
    await assert.rejects(
      () => db.query("select ah_submit_checkin($1,'','Walked','',null)", [id]),
      /diet log/,
    );
    await assert.rejects(
      () =>
        db.query("select ah_submit_checkin($1,'Meals','Walked','',$2)", [
          id,
          `${id}/${friend}/stolen.jpg`,
        ]),
      /own proof/,
    );
    await db.exec("reset role");
    await db.query(
      "update ah_challenges set start_date=current_date+1,end_date=current_date+2 where id=$1",
      [id],
    );
    await asUser(db, host);
    await assert.rejects(
      () =>
        db.query("select ah_submit_checkin($1,'Meals','Walked','',null)", [id]),
      /not open/,
    );
    await db.exec("reset role");
    await db.query(
      "update ah_challenges set start_date=current_date-2,end_date=current_date-1 where id=$1",
      [id],
    );
    await asUser(db, host);
    await assert.rejects(
      () =>
        db.query(
          "select ah_submit_checkin($1,'Late meals','Late workout','',null)",
          [id],
        ),
      /not open/,
    );
    await db.query("select ah_get_challenge($1)", [id]);
    assert.equal(
      (await db.query<{ status: string }>("select status from ah_challenges"))
        .rows[0].status,
      "completed",
    );
  } finally {
    await db.close();
  }
});

test("private photos become group-readable only with submitted proof and cannot be deleted afterward", async () => {
  const db = await fixture();
  try {
    await storageFixture(db);
    const { id, code } = await challenge(db);
    await asUser(db, friend);
    await db.query("select ah_join_challenge($1,true)", [code]);
    await asUser(db, host);
    await db.query("select ah_start_challenge($1)", [id]);
    const path = `${id}/${host}/proof.jpg`;
    await db.query(
      "insert into storage.objects(bucket_id,name) values('antehabit-proof',$1)",
      [path],
    );
    await assert.rejects(
      () =>
        db.query(
          "insert into storage.objects(bucket_id,name) values('antehabit-proof',$1)",
          [`${id}/${friend}/spoof.jpg`],
        ),
      /row-level security/,
    );
    await asUser(db, friend);
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      0,
    );
    await asUser(db, host);
    await db.query("select ah_submit_checkin($1,'Meals','Walking','',$2)", [
      id,
      path,
    ]);
    await asUser(db, friend);
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      1,
    );
    await assert.rejects(
      () =>
        db.query("select ah_submit_checkin($1,'Meals','Walking','',$2)", [
          id,
          path,
        ]),
      /own proof/,
    );
    await asUser(db, outsider);
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      0,
    );
    await asUser(db, host);
    await db.query("delete from storage.objects where name=$1", [path]);
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      1,
    );
  } finally {
    await db.close();
  }
});
