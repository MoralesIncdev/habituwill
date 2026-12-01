begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('antehabit-proof','antehabit-proof',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;

create or replace function public.ah_photo_exists(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from storage.objects where bucket_id='antehabit-proof' and name=p_path and owner_id=auth.uid()::text);
$$;

create function public.ah_can_read_photo(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.ah_checkins where photo_path=p_path and public.ah_is_member(challenge_id));
$$;
revoke all on function public.ah_can_read_photo(text) from public,anon;
grant execute on function public.ah_can_read_photo(text) to authenticated;

create policy ah_photo_upload on storage.objects for insert to authenticated with check (
  bucket_id='antehabit-proof' and (storage.foldername(storage.objects.name))[2]=auth.uid()::text
  and exists(select 1 from public.ah_challenges c where c.id::text=(storage.foldername(storage.objects.name))[1]
    and public.ah_is_member(c.id) and c.status='active'
    and (now() at time zone c.timezone)::date between c.start_date and c.end_date)
);
create policy ah_photo_read on storage.objects for select to authenticated using (
  bucket_id='antehabit-proof' and (owner_id=auth.uid()::text or public.ah_can_read_photo(name))
);
-- Submitted evidence is immutable in Storage, including after a deadline.
create policy ah_photo_discard on storage.objects for delete to authenticated using (
  bucket_id='antehabit-proof' and owner_id=auth.uid()::text
  and not exists(select 1 from public.ah_checkins where photo_path=name)
);
commit;
