-- =========================================================
-- BhishiPay Supabase schema (secure version)
-- Run this in the Supabase SQL Editor on a new project.
--
-- Security model
--  * Everyone signs in through Supabase Auth:
--      - email one-time code (supabase.auth.signInWithOtp), or
--      - personal Bhishi code: an anonymous session that redeem_code() links to a member.
--  * A user can READ only the groups they belong to (RLS below).
--  * Nobody writes tables directly. All changes go through the functions
--    at the bottom, which check who is calling (admin, draw date, eligibility).
--  * Link tokens and Bhishi codes live in member_secrets, which clients can never
--    select. A member gets only their own keys, from my_member().
--
-- Supabase dashboard settings this relies on:
--  * Authentication → Providers → Email: enabled. "Confirm email" on.
--  * Authentication → Providers → Anonymous sign-ins: enabled (for Bhishi codes).
--  * Authentication → Email templates → Magic link AND Confirm signup: include {{ .Token }} so the
--    email carries the 6-digit code.
--  * Authentication → SMTP: your Brevo SMTP login, so codes come from your sender.
--  * Authentication → Rate limits: keep the defaults or lower them.
-- =========================================================

create extension if not exists "pgcrypto";

-- ── Tables ─────────────────────────────────────────────

create table if not exists public.groups (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  admin_name    text not null,
  amount        integer not null check (amount > 0 and amount <= 10000000),
  draw_day      integer not null default 15 check (draw_day between 1 and 28),
  start_date    date not null default current_date,
  current_month integer not null default 0,
  created_by    uuid not null references auth.users(id) on delete cascade,
  created_at    timestamptz not null default now()
);

create table if not exists public.members (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups(id) on delete cascade,
  name       text not null,
  email      text not null,               -- lower-case
  phone      text not null default '',
  is_admin   boolean not null default false,
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  unique (group_id, email)
);

-- Secrets: never readable by clients (RLS on, no policies, no grants)
create table if not exists public.member_secrets (
  member_id uuid primary key references public.members(id) on delete cascade,
  token     text not null unique,         -- secret in the member's personal link
  code      text not null unique          -- personal Bhishi code, e.g. K7MQ-3XPA
);

-- Sessions that signed in with a Bhishi code (anonymous auth users)
create table if not exists public.member_users (
  member_id uuid not null references public.members(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  linked_at timestamptz not null default now(),
  primary key (member_id, user_id)
);

create table if not exists public.draws (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.groups(id) on delete cascade,
  month_index integer not null,
  member_id   uuid not null references public.members(id) on delete cascade,
  drawn_by    uuid references auth.users(id) on delete set null,
  drawn_at    timestamptz not null default now(),
  unique (group_id, month_index),
  unique (group_id, member_id)            -- nobody wins twice in a cycle
);

create table if not exists public.withdrawals (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references public.groups(id) on delete cascade,
  month_index  integer not null,
  member_id    uuid not null references public.members(id) on delete cascade,
  withdrawn_at timestamptz not null default now(),
  unique (group_id, month_index, member_id)
);

-- Failed and successful Bhishi-code attempts, for rate limiting
create table if not exists public.code_attempts (
  user_id      uuid not null,
  attempted_at timestamptz not null default now()
);

-- Emails sent by the /api/send-email function (service role only), for limits
create table if not exists public.email_log (
  id        bigint generated always as identity primary key,
  group_id  uuid not null references public.groups(id) on delete cascade,
  kind      text not null,                -- invite | reminder | winner
  recipient text not null,
  ref       text not null default '',     -- e.g. month index for winner emails
  sent_at   timestamptz not null default now()
);

create index if not exists idx_members_group_id   on public.members (group_id);
create index if not exists idx_members_email      on public.members (email);
create index if not exists idx_member_users_user  on public.member_users (user_id);
create index if not exists idx_draws_group_id     on public.draws (group_id);
create index if not exists idx_withdrawals_group  on public.withdrawals (group_id);
create index if not exists idx_code_attempts_user on public.code_attempts (user_id, attempted_at);
create index if not exists idx_email_log_group    on public.email_log (group_id, sent_at);
create index if not exists idx_groups_created_by  on public.groups (created_by, created_at);

-- ── Row Level Security: read your own groups, write nothing directly ──

alter table public.groups         enable row level security;
alter table public.members        enable row level security;
alter table public.member_secrets enable row level security;
alter table public.member_users   enable row level security;
alter table public.draws          enable row level security;
alter table public.withdrawals    enable row level security;
alter table public.code_attempts  enable row level security;
alter table public.email_log      enable row level security;

revoke all on public.member_secrets, public.member_users, public.code_attempts, public.email_log from anon, authenticated;
revoke insert, update, delete on public.groups, public.members, public.draws, public.withdrawals from anon, authenticated;

-- The signed-in user's member row in a group (by verified email, or by a redeemed Bhishi code)
create or replace function public.my_member_id(p_group uuid)
returns uuid language sql stable security definer set search_path = public, extensions as $$
  select m.id from public.members m
  where m.group_id = p_group
    and (
      (coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'true'
        and m.email = lower(auth.jwt() ->> 'email'))
      or exists (select 1 from public.member_users mu where mu.member_id = m.id and mu.user_id = auth.uid())
    )
  order by m.is_admin desc
  limit 1
$$;

create or replace function public.is_member(p_group uuid)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select public.my_member_id(p_group) is not null
$$;

create or replace function public.is_admin(p_group uuid)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select coalesce((select m.is_admin from public.members m where m.id = public.my_member_id(p_group)), false)
$$;

drop policy if exists "Members read their groups"      on public.groups;
drop policy if exists "Members read their members"     on public.members;
drop policy if exists "Members read their draws"       on public.draws;
drop policy if exists "Members read their withdrawals" on public.withdrawals;
create policy "Members read their groups"      on public.groups      for select to authenticated using (public.is_member(id));
create policy "Members read their members"     on public.members     for select to authenticated using (public.is_member(group_id));
create policy "Members read their draws"       on public.draws       for select to authenticated using (public.is_member(group_id));
create policy "Members read their withdrawals" on public.withdrawals for select to authenticated using (public.is_member(group_id));

-- ── Helpers ────────────────────────────────────────────

-- Draw date for month i: first draw day on or after the start date, then monthly (same as format.js)
create or replace function public.draw_date(p_start date, p_day int, p_month int)
returns date language sql immutable set search_path = public, extensions as $$
  select (
    case when make_date(extract(year from p_start)::int, extract(month from p_start)::int, p_day) < p_start
      then make_date(extract(year from p_start)::int, extract(month from p_start)::int, p_day) + interval '1 month'
      else make_date(extract(year from p_start)::int, extract(month from p_start)::int, p_day)::timestamp
    end + make_interval(months => p_month)
  )::date
$$;

-- Names go into emails, so keep them short and free of links and phone numbers
create or replace function public.clean_label(p text, p_what text)
returns text language plpgsql immutable set search_path = public, extensions as $$
declare v text := btrim(regexp_replace(coalesce(p, ''), '[[:cntrl:]]', ' ', 'g'));
begin
  if length(v) = 0 or length(v) > 60 then
    raise exception '% must be 1 to 60 characters', p_what using errcode = '22023';
  end if;
  if v ~* '(https?:|www\.|[a-z0-9-]+\.(com|net|org|in|io|co|ly|me|xyz|info|link|app|site)\M)' or length(regexp_replace(v, '[^0-9]', '', 'g')) >= 9 then
    raise exception '% cannot contain links or phone numbers', p_what using errcode = '22023';
  end if;
  return v;
end $$;

create or replace function public.gen_bhishi_code()
returns text language sql volatile set search_path = public, extensions as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', (get_byte(b, i) % 31) + 1, 1), '' order by i)
  from (select gen_random_bytes(8) as b) r, generate_series(0, 7) i
$$;

-- ── Functions the app calls (each checks the caller) ──

-- Create a group. The caller must have signed in with the creator's email.
create or replace function public.create_group(
  p_name text, p_amount int, p_draw_day int, p_start_date date, p_members jsonb
) returns uuid language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_email text := lower(auth.jwt() ->> 'email');
  v_group uuid;
  v_member uuid;
  v_code text;
  m jsonb;
  i int := 0;
  v_mail text;
  seen text[] := '{}';
begin
  if auth.uid() is null or v_email is null or coalesce(auth.jwt() ->> 'is_anonymous', 'false') = 'true' then
    raise exception 'Sign in with your email to create a Bhishi' using errcode = '42501';
  end if;
  if jsonb_typeof(p_members) <> 'array' or jsonb_array_length(p_members) < 2 or jsonb_array_length(p_members) > 50 then
    raise exception 'A Bhishi needs 2 to 50 members' using errcode = '22023';
  end if;
  if lower(btrim(p_members -> 0 ->> 'email')) <> v_email then
    raise exception 'The first member must be you (%)', v_email using errcode = '42501';
  end if;
  if p_amount is null or p_amount < 1 or p_amount > 10000000 then
    raise exception 'Amount must be between 1 and 1,00,00,000' using errcode = '22023';
  end if;
  if p_draw_day is null or p_draw_day not between 1 and 28 then
    raise exception 'Draw day must be between 1 and 28' using errcode = '22023';
  end if;
  if p_start_date is null or p_start_date < current_date - 400 or p_start_date > current_date + 400 then
    raise exception 'Start date must be within a year of today' using errcode = '22023';
  end if;
  if (select count(*) from public.groups where created_by = auth.uid() and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You can create up to 5 Bhishis a day' using errcode = '54000';
  end if;

  insert into public.groups (name, admin_name, amount, draw_day, start_date, created_by)
  values (public.clean_label(p_name, 'Bhishi name'), public.clean_label(p_members -> 0 ->> 'name', 'Your name'),
          p_amount, p_draw_day, p_start_date, auth.uid())
  returning id into v_group;

  for m in select * from jsonb_array_elements(p_members) loop
    v_mail := lower(btrim(m ->> 'email'));
    if v_mail !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(v_mail) > 254 then
      raise exception 'Invalid email: %', v_mail using errcode = '22023';
    end if;
    if v_mail = any(seen) then
      raise exception '% is added twice', v_mail using errcode = '22023';
    end if;
    seen := seen || v_mail;

    insert into public.members (group_id, name, email, phone, is_admin, position)
    values (v_group, public.clean_label(m ->> 'name', 'Member name'), v_mail,
            left(regexp_replace(coalesce(m ->> 'phone', ''), '[^0-9+ -]', '', 'g'), 20),
            i = 0 or coalesce((m ->> 'isAdmin')::boolean, false), i)
    returning id into v_member;

    loop
      v_code := public.gen_bhishi_code();
      begin
        insert into public.member_secrets (member_id, token, code)
        values (v_member, encode(gen_random_bytes(16), 'hex'), left(v_code, 4) || '-' || right(v_code, 4));
        exit;
      exception when unique_violation then
        null; -- astronomically rare: try another code
      end;
    end loop;
    i := i + 1;
  end loop;

  return v_group;
end $$;

-- What a locked-out visitor may see: the group name, and the invited member's
-- first name when the personal link token matches. Group ids are random UUIDs.
create or replace function public.group_preview(p_group uuid, p_token text default null)
returns table (name text, greet_name text)
language sql stable security definer set search_path = public, extensions as $$
  select g.name,
         (select split_part(m.name, ' ', 1) from public.members m
            join public.member_secrets s on s.member_id = m.id
           where m.group_id = g.id and p_token is not null and s.token = p_token)
  from public.groups g where g.id = p_group
$$;

-- Sign in with a personal Bhishi code. The app first starts an anonymous session.
-- Limited to 10 tries per session per hour (anonymous sign-ins are rate limited per IP too).
create or replace function public.redeem_code(p_code text)
returns uuid language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_member uuid;
  v_group uuid;
begin
  if auth.uid() is null then raise exception 'No session' using errcode = '42501'; end if;
  if (select count(*) from public.code_attempts where user_id = auth.uid() and attempted_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Wait an hour, or log in with your email.' using errcode = '54000';
  end if;
  insert into public.code_attempts (user_id) values (auth.uid());
  if length(v_code) <> 8 then return null; end if;

  select s.member_id, m.group_id into v_member, v_group
  from public.member_secrets s join public.members m on m.id = s.member_id
  where s.code = left(v_code, 4) || '-' || right(v_code, 4);
  if v_member is null then return null; end if;

  insert into public.member_users (member_id, user_id) values (v_member, auth.uid()) on conflict do nothing;
  return v_group;
end $$;

-- The caller's own member row in a group, with their own link token and code
create or replace function public.my_member(p_group uuid)
returns table (member_id uuid, token text, code text)
language sql stable security definer set search_path = public, extensions as $$
  select s.member_id, s.token, s.code from public.member_secrets s
  where s.member_id = public.my_member_id(p_group)
$$;

-- Admin records this month's winner (from the wheel, or chosen manually)
create or replace function public.record_draw(p_group uuid, p_member uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions as $$
declare g public.groups;
begin
  if not public.is_admin(p_group) then raise exception 'Only an admin can run the draw' using errcode = '42501'; end if;
  select * into g from public.groups where id = p_group for update;
  if g.current_month >= (select count(*) from public.members where group_id = p_group) then
    raise exception 'Every member has already won' using errcode = '22023';
  end if;
  if (now() at time zone 'Asia/Kolkata')::date < public.draw_date(g.start_date, g.draw_day, g.current_month) then
    raise exception 'The draw opens on %', public.draw_date(g.start_date, g.draw_day, g.current_month) using errcode = '22023';
  end if;
  if not exists (select 1 from public.members where id = p_member and group_id = p_group)
     or exists (select 1 from public.draws where group_id = p_group and member_id = p_member) then
    raise exception 'That member cannot win this month' using errcode = '22023';
  end if;
  insert into public.draws (group_id, month_index, member_id, drawn_by) values (p_group, g.current_month, p_member, auth.uid());
  update public.groups set current_month = current_month + 1 where id = p_group;
end $$;

-- Admin takes the picked member off this month's wheel ("not this month")
create or replace function public.withdraw_member(p_group uuid, p_member uuid)
returns void language plpgsql volatile security definer set search_path = public, extensions as $$
declare v_month int;
begin
  if not public.is_admin(p_group) then raise exception 'Only an admin can do this' using errcode = '42501'; end if;
  select current_month into v_month from public.groups where id = p_group;
  if not exists (select 1 from public.members where id = p_member and group_id = p_group)
     or exists (select 1 from public.draws where group_id = p_group and member_id = p_member) then
    raise exception 'That member is not on the wheel' using errcode = '22023';
  end if;
  insert into public.withdrawals (group_id, month_index, member_id) values (p_group, v_month, p_member)
  on conflict do nothing;
end $$;

-- Only signed-in users may call the app functions; helpers stay internal
revoke execute on all functions in schema public from public, anon;
grant execute on function public.create_group(text, int, int, date, jsonb) to authenticated;
grant execute on function public.group_preview(uuid, text)                to anon, authenticated;
grant execute on function public.redeem_code(text)                        to authenticated;
grant execute on function public.my_member(uuid)                          to authenticated;
grant execute on function public.record_draw(uuid, uuid)                  to authenticated;
grant execute on function public.withdraw_member(uuid, uuid)              to authenticated;
grant execute on function public.is_admin(uuid)                           to authenticated;
grant execute on function public.is_member(uuid)                          to authenticated;
grant execute on function public.my_member_id(uuid)                       to authenticated;
