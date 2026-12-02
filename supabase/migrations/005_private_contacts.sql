-- =========================================================
-- 005: member emails and phone numbers are private
--  * Members can still read every member's name, admin flag and position
--    (for the members list, winners and the wheel), but no longer their
--    email or phone: those columns are no longer granted to signed-in users.
--  * member_contacts(): admins get the email and phone of everyone in their
--    groups; everyone else gets only their own.
--  * update_my_profile(): any member edits their own name, email and phone.
--    The admin flag stays as it is.
-- Run in the Supabase SQL Editor after 004. Deploy the app that calls
-- member_contacts() first, or the old app's member list stops loading.
-- =========================================================

revoke select on public.members from anon, authenticated;
grant  select (id, group_id, name, is_admin, position, created_at) on public.members to authenticated;

-- Contacts the caller may see, across every group they belong to
create or replace function public.member_contacts()
returns table (member_id uuid, email text, phone text)
language sql stable security definer set search_path = public, extensions as $$
  select m.id, m.email, m.phone
  from public.members m
  where public.is_admin(m.group_id) or m.id = public.my_member_id(m.group_id)
$$;

-- A member edits their own details in one group
create or replace function public.update_my_profile(
  p_group uuid, p_name text, p_email text, p_phone text default ''
) returns void language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_me    uuid := public.my_member_id(p_group);
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_pos   int;
begin
  if v_me is null then raise exception 'You are not in this Bhishi' using errcode = '42501'; end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(v_email) > 254 then
    raise exception 'Enter a valid email address' using errcode = '22023';
  end if;
  if exists (select 1 from public.members where group_id = p_group and email = v_email and id <> v_me) then
    raise exception 'That email is already used by another member of this Bhishi' using errcode = '22023';
  end if;

  update public.members set
    name  = public.clean_label(p_name, 'Name'),
    email = v_email,
    phone = left(regexp_replace(coalesce(p_phone, ''), '[^0-9+ -]', '', 'g'), 20)
  where id = v_me
  returning position into v_pos;

  -- Keep the "started by" name in step with the creator's row
  if v_pos = (select min(position) from public.members where group_id = p_group) then
    update public.groups set admin_name = public.clean_label(p_name, 'Name') where id = p_group;
  end if;
end $$;

revoke execute on function public.member_contacts()                          from public, anon;
revoke execute on function public.update_my_profile(uuid, text, text, text)  from public, anon;
grant  execute on function public.member_contacts()                          to authenticated;
grant  execute on function public.update_my_profile(uuid, text, text, text)  to authenticated;
