-- =========================================================
-- 002: admins can add members until the first winner, and edit members any time
-- Run in the Supabase SQL Editor after 001_initial.sql.
-- =========================================================

-- Add a member. Only an admin, only before the first winner is recorded
-- (once the Bhishi has started, the number of months is fixed).
create or replace function public.add_member(
  p_group uuid, p_name text, p_email text, p_phone text default '', p_is_admin boolean default false
) returns uuid language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_email  text := lower(btrim(coalesce(p_email, '')));
  v_member uuid;
  v_code   text;
begin
  if not public.is_admin(p_group) then raise exception 'Only an admin can add members' using errcode = '42501'; end if;
  perform 1 from public.groups where id = p_group for update;
  if exists (select 1 from public.draws where group_id = p_group) then
    raise exception 'This Bhishi has started, so no new members can join. You can still edit existing members.' using errcode = '22023';
  end if;
  if (select count(*) from public.members where group_id = p_group) >= 50 then
    raise exception 'A Bhishi can have up to 50 members' using errcode = '22023';
  end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(v_email) > 254 then
    raise exception 'Enter a valid email address' using errcode = '22023';
  end if;
  if exists (select 1 from public.members where group_id = p_group and email = v_email) then
    raise exception '% is already in this Bhishi', v_email using errcode = '22023';
  end if;

  insert into public.members (group_id, name, email, phone, is_admin, position)
  values (p_group, public.clean_label(p_name, 'Member name'), v_email,
          left(regexp_replace(coalesce(p_phone, ''), '[^0-9+ -]', '', 'g'), 20),
          coalesce(p_is_admin, false),
          coalesce((select max(position) + 1 from public.members where group_id = p_group), 0))
  returning id into v_member;

  loop
    v_code := public.gen_bhishi_code();
    begin
      insert into public.member_secrets (member_id, token, code)
      values (v_member, encode(gen_random_bytes(16), 'hex'), left(v_code, 4) || '-' || right(v_code, 4));
      exit;
    exception when unique_violation then
      null;
    end;
  end loop;
  return v_member;
end $$;

-- Edit a member's name, email, phone or admin flag. Only an admin; allowed any time.
-- The creator (first member) always stays an admin.
create or replace function public.update_member(
  p_group uuid, p_member uuid, p_name text, p_email text, p_phone text default '', p_is_admin boolean default false
) returns void language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_pos   int;
begin
  if not public.is_admin(p_group) then raise exception 'Only an admin can edit members' using errcode = '42501'; end if;
  select position into v_pos from public.members where id = p_member and group_id = p_group;
  if v_pos is null then raise exception 'Member not found' using errcode = '22023'; end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(v_email) > 254 then
    raise exception 'Enter a valid email address' using errcode = '22023';
  end if;
  if exists (select 1 from public.members where group_id = p_group and email = v_email and id <> p_member) then
    raise exception '% is already in this Bhishi', v_email using errcode = '22023';
  end if;

  update public.members set
    name     = public.clean_label(p_name, 'Member name'),
    email    = v_email,
    phone    = left(regexp_replace(coalesce(p_phone, ''), '[^0-9+ -]', '', 'g'), 20),
    is_admin = v_pos = (select min(position) from public.members where group_id = p_group) or coalesce(p_is_admin, false)
  where id = p_member;

  -- Keep the "started by" name in step with the creator's row
  if v_pos = (select min(position) from public.members where group_id = p_group) then
    update public.groups set admin_name = public.clean_label(p_name, 'Member name') where id = p_group;
  end if;
end $$;

revoke execute on function public.add_member(uuid, text, text, text, boolean)          from public, anon;
revoke execute on function public.update_member(uuid, uuid, text, text, text, boolean) from public, anon;
grant  execute on function public.add_member(uuid, text, text, text, boolean)          to authenticated;
grant  execute on function public.update_member(uuid, uuid, text, text, text, boolean) to authenticated;
