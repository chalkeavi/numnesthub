-- =========================================================
-- 004: Bhishis that started before joining NumNestHub
--  * create_group accepts start dates up to 5 years back (was 1 year)
--  * import_past_winners(): an admin records the winners of months that were
--    drawn before the group came to NumNestHub, in one go, before any draw is
--    recorded here. Only months whose draw date has passed; each member once.
-- Run in the Supabase SQL Editor after 003.
-- =========================================================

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
  if p_start_date is null or p_start_date < current_date - 1830 or p_start_date > current_date + 400 then
    raise exception 'Start date must be within the last 5 years or the next year' using errcode = '22023';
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

create or replace function public.import_past_winners(p_group uuid, p_members uuid[])
returns void language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  g public.groups;
  n int := coalesce(array_length(p_members, 1), 0);
  v_total int;
  i int;
begin
  if not public.is_admin(p_group) then raise exception 'Only an admin can record earlier winners' using errcode = '42501'; end if;
  select * into g from public.groups where id = p_group for update;
  if exists (select 1 from public.draws where group_id = p_group) then
    raise exception 'Earlier winners can only be added before the first draw on NumNestHub' using errcode = '22023';
  end if;
  select count(*) into v_total from public.members where group_id = p_group;
  if n = 0 or n > v_total then
    raise exception 'Choose between 1 and % earlier winners', v_total using errcode = '22023';
  end if;
  if (select count(distinct m) from unnest(p_members) m) <> n then
    raise exception 'Each member can win only once' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(p_members) m where not exists (select 1 from public.members x where x.id = m and x.group_id = p_group)) then
    raise exception 'A chosen winner is not in this Bhishi' using errcode = '22023';
  end if;
  -- the last imported month must already have had its draw date
  if (now() at time zone 'Asia/Kolkata')::date < public.draw_date(g.start_date, g.draw_day, n - 1) then
    raise exception 'Month % has not had its draw yet (%)', n, public.draw_date(g.start_date, g.draw_day, n - 1) using errcode = '22023';
  end if;

  for i in 1..n loop
    insert into public.draws (group_id, month_index, member_id, drawn_by, drawn_at)
    values (p_group, i - 1, p_members[i], auth.uid(), public.draw_date(g.start_date, g.draw_day, i - 1)::timestamptz);
  end loop;
  update public.groups set current_month = n where id = p_group;
end $$;

revoke execute on function public.import_past_winners(uuid, uuid[]) from public, anon;
grant  execute on function public.import_past_winners(uuid, uuid[]) to authenticated;
