-- Additive AnteHabit schema. Do not overwrite unidentified legacy tables.
begin;

create table public.ah_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) between 1 and 60)
);
create table public.ah_challenges (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id),
  name text not null check (length(btrim(name)) between 3 and 80),
  description text not null default '' check (length(description) <= 1000),
  start_date date not null,
  end_date date not null,
  timezone text not null,
  status text not null default 'draft' check (status in ('draft','active','completed')),
  requires_reflection boolean not null default false,
  invite_code text not null unique default replace(gen_random_uuid()::text,'-',''),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  check (end_date >= start_date and end_date - start_date < 90)
);
create table public.ah_members (
  challenge_id uuid not null references public.ah_challenges(id) on delete cascade,
  user_id uuid not null references public.ah_profiles(user_id),
  joined_at timestamptz not null default now(),
  rules_accepted_at timestamptz not null default now(),
  eliminated_on date,
  primary key (challenge_id,user_id)
);
create table public.ah_checkins (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null,
  user_id uuid not null,
  day date not null,
  diet_log text not null check (length(btrim(diet_log)) between 1 and 3000),
  workout_log text not null check (length(btrim(workout_log)) between 1 and 3000),
  reflection text not null default '' check (length(reflection) <= 3000),
  photo_path text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (challenge_id,user_id) references public.ah_members(challenge_id,user_id),
  unique (challenge_id,user_id,day)
);
create table public.ah_events (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.ah_challenges(id) on delete cascade,
  user_id uuid references auth.users(id),
  kind text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index ah_members_user on public.ah_members(user_id);
create index ah_checkins_feed on public.ah_checkins(challenge_id,day desc,submitted_at desc);

create function public.ah_is_member(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.ah_members where challenge_id=p_id and user_id=auth.uid());
$$;

alter table public.ah_profiles enable row level security;
alter table public.ah_challenges enable row level security;
alter table public.ah_members enable row level security;
alter table public.ah_checkins enable row level security;
alter table public.ah_events enable row level security;
create policy ah_profile_self on public.ah_profiles for select to authenticated using (user_id=auth.uid());
create policy ah_challenge_members on public.ah_challenges for select to authenticated using (public.ah_is_member(id));
create policy ah_roster_members on public.ah_members for select to authenticated using (public.ah_is_member(challenge_id));
create policy ah_proof_members on public.ah_checkins for select to authenticated using (public.ah_is_member(challenge_id));
create policy ah_event_members on public.ah_events for select to authenticated using (public.ah_is_member(challenge_id));
revoke all on public.ah_profiles,public.ah_challenges,public.ah_members,public.ah_checkins,public.ah_events from anon,authenticated;
grant select on public.ah_profiles,public.ah_challenges,public.ah_members,public.ah_checkins,public.ah_events to authenticated;

create function public.ah_ensure_profile(p_name text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in to continue.'; end if;
  insert into public.ah_profiles(user_id,display_name)
  values(auth.uid(),left(coalesce(nullif(btrim(p_name),''),nullif(auth.jwt()->'user_metadata'->>'name',''),'Member'),60))
  on conflict (user_id) do nothing;
end;
$$;

create function public.ah_create_challenge(p_name text,p_description text,p_start date,p_end date,p_timezone text,p_reflection boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform public.ah_ensure_profile();
  if not exists(select 1 from pg_catalog.pg_timezone_names where name=p_timezone) then
    raise exception 'Choose a valid challenge timezone.';
  end if;
  if p_start < (now() at time zone p_timezone)::date then raise exception 'Choose today or a future start date.'; end if;
  if p_end < p_start or p_end-p_start >= 90 then raise exception 'Choose a challenge lasting 1 to 90 days.'; end if;
  insert into public.ah_challenges(creator_id,name,description,start_date,end_date,timezone,requires_reflection)
  values(auth.uid(),btrim(p_name),btrim(p_description),p_start,p_end,p_timezone,p_reflection) returning id into v_id;
  insert into public.ah_members(challenge_id,user_id) values(v_id,auth.uid());
  insert into public.ah_events(challenge_id,user_id,kind) values(v_id,auth.uid(),'created');
  return v_id;
end;
$$;

-- The unguessable invite exposes rules, not proof, roster, emails, or account IDs.
create function public.ah_invite_preview(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name',name,'description',description,'start_date',start_date,
    'end_date',end_date,'timezone',timezone,'status',status,'requires_reflection',requires_reflection)
  from public.ah_challenges where invite_code=p_code and length(p_code)=32;
$$;

create function public.ah_join_challenge(p_code text,p_accept_rules boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c public.ah_challenges;
begin
  perform public.ah_ensure_profile();
  if not coalesce(p_accept_rules,false) then raise exception 'Accept the challenge rules before joining.'; end if;
  select * into c from public.ah_challenges where invite_code=p_code for update;
  if not found then raise exception 'This invite is unavailable.'; end if;
  if exists(select 1 from public.ah_members where challenge_id=c.id and user_id=auth.uid()) then return c.id; end if;
  if c.status <> 'draft' then raise exception 'This challenge has started. Ask the host about the next one.'; end if;
  if (select count(*) from public.ah_members where challenge_id=c.id) >= 20 then raise exception 'This group is full.'; end if;
  insert into public.ah_members(challenge_id,user_id) values(c.id,auth.uid());
  insert into public.ah_events(challenge_id,user_id,kind) values(c.id,auth.uid(),'joined');
  return c.id;
end;
$$;

create function public.ah_start_challenge(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.ah_challenges;
begin
  select * into c from public.ah_challenges where id=p_id for update;
  if c.creator_id is distinct from auth.uid() or auth.uid() is null then raise exception 'Only the host can start this challenge.'; end if;
  if c.status <> 'draft' then raise exception 'This challenge has already started.'; end if;
  if c.start_date < (now() at time zone c.timezone)::date then raise exception 'The planned start date has passed. Create a new challenge.'; end if;
  if (select count(*) from public.ah_members where challenge_id=p_id) < 2 then raise exception 'Invite at least one other person before starting.'; end if;
  update public.ah_challenges set status='active',started_at=now() where id=p_id;
  insert into public.ah_events(challenge_id,user_id,kind) values(p_id,auth.uid(),'started');
end;
$$;

-- Private engine. The date comes from Postgres, never a browser or request argument.
create function public.ah_reconcile(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.ah_challenges; v_today date; m record; v_missed date;
begin
  select * into c from public.ah_challenges where id=p_id for update;
  if not found or c.status='draft' then return; end if;
  v_today := (now() at time zone c.timezone)::date;
  for m in select * from public.ah_members where challenge_id=p_id and eliminated_on is null loop
    select min(d::date) into v_missed
    from generate_series(c.start_date::timestamp,least(c.end_date,v_today-1)::timestamp,interval '1 day') d
    where not exists(select 1 from public.ah_checkins ci where ci.challenge_id=p_id and ci.user_id=m.user_id and ci.day=d::date);
    if v_missed is not null then
      update public.ah_members set eliminated_on=v_missed where challenge_id=p_id and user_id=m.user_id;
      insert into public.ah_events(challenge_id,user_id,kind,detail) values(p_id,m.user_id,'eliminated',jsonb_build_object('missed_day',v_missed));
    end if;
  end loop;
  if v_today > c.end_date and c.status='active' then
    update public.ah_challenges set status='completed' where id=p_id;
    insert into public.ah_events(challenge_id,kind) values(p_id,'completed');
  end if;
end;
$$;

create function public.ah_get_challenge(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.ah_is_member(p_id) then raise exception 'This challenge is private. Join through an invite.'; end if;
  perform public.ah_reconcile(p_id);
  return jsonb_build_object(
    'challenge',(select to_jsonb(c) from public.ah_challenges c where id=p_id),
    'members',(select coalesce(jsonb_agg(jsonb_build_object('user_id',m.user_id,'display_name',p.display_name,'joined_at',m.joined_at,'eliminated_on',m.eliminated_on) order by m.joined_at),'[]')
      from public.ah_members m join public.ah_profiles p using(user_id) where m.challenge_id=p_id),
    'checkIns',(select coalesce(jsonb_agg(to_jsonb(ci) order by ci.day desc,ci.submitted_at desc),'[]') from public.ah_checkins ci where ci.challenge_id=p_id),
    'viewerId',auth.uid(),'now',now());
end;
$$;

create function public.ah_submit_checkin(p_id uuid,p_diet text,p_workout text,p_reflection text default '',p_photo text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.ah_challenges; v_day date; v_id uuid;
begin
  if not public.ah_is_member(p_id) then raise exception 'Join this challenge before posting.'; end if;
  perform public.ah_reconcile(p_id);
  select * into c from public.ah_challenges where id=p_id for update;
  v_day := (now() at time zone c.timezone)::date;
  if c.status <> 'active' or v_day not between c.start_date and c.end_date then raise exception 'Check-ins are not open for this challenge today.'; end if;
  if exists(select 1 from public.ah_members where challenge_id=p_id and user_id=auth.uid() and eliminated_on is not null) then
    raise exception 'You missed a previous deadline and are no longer eligible for this challenge.';
  end if;
  if coalesce(length(btrim(p_diet)),0)=0 or coalesce(length(btrim(p_workout)),0)=0 then raise exception 'Add your diet log and workout log.'; end if;
  if c.requires_reflection and coalesce(length(btrim(p_reflection)),0)=0 then raise exception 'A reflection is required.'; end if;
  -- Photos are validated by the storage migration. Text-only is fully supported.
  if p_photo is not null then
    if split_part(p_photo,'/',1) <> p_id::text or split_part(p_photo,'/',2) <> auth.uid()::text then raise exception 'Choose your own proof photo.'; end if;
    if not public.ah_photo_exists(p_photo) then raise exception 'The proof photo has not finished uploading.'; end if;
  end if;
  insert into public.ah_checkins(challenge_id,user_id,day,diet_log,workout_log,reflection,photo_path)
  values(p_id,auth.uid(),v_day,btrim(p_diet),btrim(p_workout),coalesce(btrim(p_reflection),''),p_photo)
  on conflict (challenge_id,user_id,day) do update set diet_log=excluded.diet_log,workout_log=excluded.workout_log,
    reflection=excluded.reflection,photo_path=excluded.photo_path,updated_at=now()
  returning id into v_id;
  return v_id;
end;
$$;

-- Replaced by migration 002 when Storage is available; cannot claim a missing upload.
create function public.ah_photo_exists(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$ select false; $$;

create function public.ah_process_deadlines() returns void
language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  for c in select id from public.ah_challenges where status='active' loop perform public.ah_reconcile(c.id); end loop;
end;
$$;

-- No direct mutation grants. Every write goes through an authenticated, scoped RPC.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'ah_%' loop
    execute format('revoke all on function %s from public, anon, authenticated',f.signature);
  end loop;
end $$;
grant execute on function public.ah_is_member(uuid),public.ah_ensure_profile(text),
  public.ah_create_challenge(text,text,date,date,text,boolean),public.ah_join_challenge(text,boolean),
  public.ah_start_challenge(uuid),public.ah_get_challenge(uuid),public.ah_submit_checkin(uuid,text,text,text,text) to authenticated;
grant execute on function public.ah_invite_preview(text) to anon,authenticated;
grant execute on function public.ah_process_deadlines() to service_role;
commit;
