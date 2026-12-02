-- =========================================================
-- 006: site-owner admin page (/admin/bhishi) and deleting Bhishis
--  * site_admins: the people who run numnesthub.com. Separate from Bhishi
--    group admins (members.is_admin), which only manage their own group.
--  * Getting in takes three steps, all checked here on the server:
--      1. an email login code (only sent to site_admins emails, see
--         functions/api/admin-code.js),
--      2. that verified email must be in site_admins,
--      3. the admin's secret key, stored only as a bcrypt hash.
--    A correct key unlocks only the current login session, for 2 hours.
--  * site_admin_bhishis() returns every Bhishi with member emails and phones
--    masked (a***@g***.com, ******1234).
--  * Clients can never read these tables; everything goes through the
--    functions below.
--  * Deleting a Bhishi is a soft delete (groups.deleted_at). A deleted Bhishi
--    is gone for its members at once (my_member_id() ignores it, so every
--    policy and function does too). The site admin sees it under "Deleted"
--    for 30 days and can restore it; a daily pg_cron job then removes it.
--      - the group's creator: delete_my_group(), only within 10 minutes of
--        a fresh email login code (the app asks for one first),
--      - a site admin: site_admin_delete / _restore / _purge.
--
-- Set or change your key in the Supabase SQL Editor (never commit it):
--   update public.site_admins
--      set key_hash = extensions.crypt('YOUR-LONG-KEY', extensions.gen_salt('bf', 10))
--    where email = 'you@example.com';
-- =========================================================

create table if not exists public.site_admins (
  email      text primary key check (email = lower(email)),
  key_hash   text,                          -- bcrypt; null = no key set yet, so no access
  created_at timestamptz not null default now()
);

-- Sessions that passed the key check (bound to the Supabase login session)
create table if not exists public.site_admin_unlocks (
  session_id  uuid primary key,
  email       text not null references public.site_admins(email) on delete cascade,
  unlocked_at timestamptz not null default now(),
  expires_at  timestamptz not null
);

-- Key attempts, for rate limiting
create table if not exists public.site_admin_attempts (
  email        text not null,
  ok           boolean not null,
  attempted_at timestamptz not null default now()
);
create index if not exists idx_site_admin_attempts on public.site_admin_attempts (email, attempted_at);

alter table public.site_admins         enable row level security;
alter table public.site_admin_unlocks  enable row level security;
alter table public.site_admin_attempts enable row level security;
revoke all on public.site_admins, public.site_admin_unlocks, public.site_admin_attempts from anon, authenticated;

insert into public.site_admins (email) values ('chalkeavi@gmail.com') on conflict do nothing;

-- ── Soft delete ────────────────────────────────────────

alter table public.groups add column if not exists deleted_at timestamptz;
alter table public.groups add column if not exists deleted_by text check (deleted_by in ('creator', 'site_admin'));
create index if not exists idx_groups_deleted_at on public.groups (deleted_at) where deleted_at is not null;

-- Same as 001, plus: a deleted group has no members as far as the app is concerned
create or replace function public.my_member_id(p_group uuid)
returns uuid language sql stable security definer set search_path = public, extensions as $$
  select m.id from public.members m
  join public.groups g on g.id = m.group_id and g.deleted_at is null
  where m.group_id = p_group
    and (
      (coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'true'
        and m.email = lower(auth.jwt() ->> 'email'))
      or exists (select 1 from public.member_users mu where mu.member_id = m.id and mu.user_id = auth.uid())
    )
  order by m.is_admin desc
  limit 1
$$;

-- Same as 001, but a deleted group shows nothing
create or replace function public.group_preview(p_group uuid, p_token text default null)
returns table (name text, greet_name text)
language sql stable security definer set search_path = public, extensions as $$
  select g.name,
         (select split_part(m.name, ' ', 1) from public.members m
            join public.member_secrets s on s.member_id = m.id
           where m.group_id = g.id and p_token is not null and s.token = p_token)
  from public.groups g where g.id = p_group and g.deleted_at is null
$$;

-- The group's creator deletes it. The caller must be the creator, signed in
-- with their email (not a Bhishi code), with a login code verified in the last 10 minutes.
create or replace function public.delete_my_group(p_group uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_email text := lower(auth.jwt() ->> 'email');
  v_creator boolean;
begin
  if auth.uid() is null or v_email is null or coalesce(auth.jwt() ->> 'is_anonymous', 'false') = 'true' then
    raise exception 'Confirm with your email to delete this Bhishi' using errcode = '42501';
  end if;
  select g.created_by = auth.uid()
         or v_email = (select m.email from public.members m where m.group_id = g.id order by m.position limit 1)
    into v_creator
  from public.groups g where g.id = p_group and g.deleted_at is null;
  if not coalesce(v_creator, false) then
    raise exception 'Only the person who created this Bhishi can delete it' using errcode = '42501';
  end if;
  if not exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) a
    where a ->> 'method' = 'otp' and (a ->> 'timestamp')::bigint > extract(epoch from now()) - 600
  ) then
    raise exception 'Confirm with a fresh email code first' using errcode = '42501';
  end if;
  update public.groups set deleted_at = now(), deleted_by = 'creator' where id = p_group;
end $$;

-- Daily clean-up: Bhishis deleted more than 30 days ago are removed for good
create or replace function public.purge_deleted_groups()
returns integer language sql volatile security definer set search_path = public, extensions as $$
  with gone as (delete from public.groups where deleted_at < now() - interval '30 days' returning 1)
  select count(*)::int from gone
$$;

-- The caller's verified (non-anonymous) email if it is a site admin, else null
create or replace function public.site_admin_email()
returns text language sql stable security definer set search_path = public, extensions as $$
  select a.email from public.site_admins a
  where coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'true'
    and a.email = lower(auth.jwt() ->> 'email')
$$;

-- Masking helpers
create or replace function public.mask_email(p text)
returns text language sql immutable set search_path = public, extensions as $$
  select case
    when p is null or position('@' in p) = 0 then ''
    else left(split_part(p, '@', 1), 1) || '***@'
         || left(split_part(p, '@', 2), 1) || '***'
         || coalesce(substring(split_part(p, '@', 2) from '(\.[^.]+)$'), '')
  end
$$;

create or replace function public.mask_phone(p text)
returns text language sql immutable set search_path = public, extensions as $$
  select case
    when length(regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g')) < 4 then ''
    else '******' || right(regexp_replace(p, '[^0-9]', '', 'g'), 4)
  end
$$;

-- Where the caller stands: { admin, has_key, unlocked, expires_at }
create or replace function public.site_admin_status()
returns jsonb language sql stable security definer set search_path = public, extensions as $$
  select jsonb_build_object(
    'admin',      a.email is not null,
    'has_key',    a.key_hash is not null,
    'unlocked',   u.session_id is not null,
    'expires_at', u.expires_at)
  from (select public.site_admin_email() as e) me
  left join public.site_admins a on a.email = me.e
  left join public.site_admin_unlocks u
         on u.email = a.email
        and u.session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
        and u.expires_at > now()
$$;

-- Step 3: check the secret key and unlock this login session for 2 hours
create or replace function public.site_admin_unlock(p_key text)
returns boolean language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_email   text := public.site_admin_email();
  v_hash    text;
  v_session uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  v_ok      boolean;
begin
  if v_email is null or v_session is null then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if (select count(*) from public.site_admin_attempts
       where email = v_email and not ok and attempted_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many wrong keys. Try again in an hour.' using errcode = '54000';
  end if;

  select key_hash into v_hash from public.site_admins where email = v_email;
  v_ok := v_hash is not null and length(coalesce(p_key, '')) between 1 and 200
          and crypt(p_key, v_hash) = v_hash;
  insert into public.site_admin_attempts (email, ok) values (v_email, v_ok);
  delete from public.site_admin_attempts where attempted_at < now() - interval '7 days';

  if v_ok then
    delete from public.site_admin_unlocks where expires_at < now();
    insert into public.site_admin_unlocks (session_id, email, expires_at)
    values (v_session, v_email, now() + interval '2 hours')
    on conflict (session_id) do update set email = excluded.email, unlocked_at = now(), expires_at = excluded.expires_at;
  end if;
  return v_ok;
end $$;

-- Lock this session again (sign out)
create or replace function public.site_admin_lock()
returns void language sql volatile security definer set search_path = public, extensions as $$
  delete from public.site_admin_unlocks
  where session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
$$;

-- Raises unless the caller is a site admin with an unlocked session
create or replace function public.site_admin_require()
returns void language plpgsql stable security definer set search_path = public, extensions as $$
begin
  if not coalesce((public.site_admin_status() ->> 'unlocked')::boolean, false) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
end $$;

-- Site admin: soft delete any Bhishi (restorable for 30 days)
create or replace function public.site_admin_delete(p_group uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions as $$
begin
  perform public.site_admin_require();
  update public.groups set deleted_at = now(), deleted_by = 'site_admin' where id = p_group and deleted_at is null;
end $$;

-- Site admin: bring a deleted Bhishi back
create or replace function public.site_admin_restore(p_group uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions as $$
begin
  perform public.site_admin_require();
  update public.groups set deleted_at = null, deleted_by = null where id = p_group;
end $$;

-- Site admin: remove a deleted Bhishi for good now (only one that is already deleted)
create or replace function public.site_admin_purge(p_group uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions as $$
begin
  perform public.site_admin_require();
  delete from public.groups where id = p_group and deleted_at is not null;
end $$;

-- Every Bhishi, newest first, with masked member contacts. Unlocked sessions only.
create or replace function public.site_admin_bhishis()
returns jsonb language plpgsql stable security definer set search_path = public, extensions as $$
begin
  perform public.site_admin_require();

  return coalesce((
    select jsonb_agg(row order by (row ->> 'created_at') desc)
    from (
      select jsonb_build_object(
        'id',            g.id,
        'name',          g.name,
        'admin_name',    g.admin_name,
        'amount',        g.amount,
        'draw_day',      g.draw_day,
        'start_date',    g.start_date,
        'first_draw',    public.draw_date(g.start_date, g.draw_day, 0),
        'end_date',      public.draw_date(g.start_date, g.draw_day, greatest(mc.n - 1, 0)),
        'member_count',  mc.n,
        'months_done',   (select count(*) from public.draws d where d.group_id = g.id),
        'created_at',    g.created_at,
        'deleted_at',    g.deleted_at,
        'deleted_by',    g.deleted_by,
        'purge_at',      g.deleted_at + interval '30 days',
        'status',        case when g.deleted_at is not null then 'deleted'
                              when (select count(*) from public.draws d where d.group_id = g.id) >= mc.n then 'completed'
                              else 'active' end,
        'members', coalesce((
          select jsonb_agg(jsonb_build_object(
                   'name',      m.name,
                   'is_admin',  m.is_admin,
                   'email',     public.mask_email(m.email),
                   'phone',     public.mask_phone(m.phone),
                   'won_month', (select d.month_index + 1 from public.draws d where d.member_id = m.id),
                   'won_date',  (select public.draw_date(g.start_date, g.draw_day, d.month_index)
                                   from public.draws d where d.member_id = m.id))
                 order by m.position)
          from public.members m where m.group_id = g.id), '[]'::jsonb)
      ) as row
      from public.groups g
      cross join lateral (select count(*)::int as n from public.members m where m.group_id = g.id) mc
    ) t
  ), '[]'::jsonb);
end $$;

revoke execute on function public.site_admin_email()   from public, anon, authenticated;
revoke execute on function public.site_admin_require() from public, anon, authenticated;
revoke execute on function public.purge_deleted_groups() from public, anon, authenticated;
revoke execute on function public.site_admin_delete(uuid)  from public, anon;
revoke execute on function public.site_admin_restore(uuid) from public, anon;
revoke execute on function public.site_admin_purge(uuid)   from public, anon;
revoke execute on function public.delete_my_group(uuid)    from public, anon;
grant  execute on function public.site_admin_delete(uuid)  to authenticated;
grant  execute on function public.site_admin_restore(uuid) to authenticated;
grant  execute on function public.site_admin_purge(uuid)   to authenticated;
grant  execute on function public.delete_my_group(uuid)    to authenticated;
-- my_member_id and group_preview were replaced above; keep 001's grants
grant  execute on function public.my_member_id(uuid)       to authenticated;
grant  execute on function public.group_preview(uuid, text) to anon, authenticated;
revoke execute on function public.mask_email(text)     from public, anon, authenticated;
revoke execute on function public.mask_phone(text)     from public, anon, authenticated;
revoke execute on function public.site_admin_status()  from public, anon;
revoke execute on function public.site_admin_unlock(text) from public, anon;
revoke execute on function public.site_admin_lock()    from public, anon;
revoke execute on function public.site_admin_bhishis() from public, anon;
grant  execute on function public.site_admin_status()     to authenticated;
grant  execute on function public.site_admin_unlock(text) to authenticated;
grant  execute on function public.site_admin_lock()       to authenticated;
grant  execute on function public.site_admin_bhishis()    to authenticated;

-- Run the clean-up every day at 03:30 IST (22:00 UTC)
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'purge-deleted-bhishis';
select cron.schedule('purge-deleted-bhishis', '0 22 * * *', 'select public.purge_deleted_groups()');
