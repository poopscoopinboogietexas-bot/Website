-- Arrival windows: each booking gets a start time on its day, at least 30 minutes from
-- every other booking that day. Customers see a 2-hour window starting then
-- ("between 9 and 11 AM"); staff can change the time. Safe to run more than once.
-- Keep in step with WORK_DAY (start, end, slotMinutes, windowMinutes) in src/lib/business.ts.

-- Minutes after midnight (540 = 9:00 AM). Null = no time set yet.
alter table public.clients add column if not exists service_time smallint;
alter table public.signups add column if not exists assigned_time smallint;

-- First free half-hour start on a day, from 9:00 to 4:30, skipping one client or open sign-up.
create or replace function public.free_slot(p_day smallint, p_skip_client uuid default null)
returns smallint
language sql
stable
security definer
set search_path = public
as $$
  select t::smallint
  from generate_series(540, 990, 30) as t
  where not exists (
      select 1 from public.clients c
      where c.service_day = p_day and c.status in ('active', 'payment_issue')
        and c.service_time is not null and abs(c.service_time - t) < 30
        and (p_skip_client is null or c.id <> p_skip_client))
    and not exists (
      select 1 from public.signups s
      where s.assigned_day = p_day and s.handled = false and s.cancelled_at is null
        and s.assigned_time is not null and abs(s.assigned_time - t) < 30)
  order by t
  limit 1;
$$;
revoke execute on function public.free_slot(smallint, uuid) from public, anon;
grant execute on function public.free_slot(smallint, uuid) to authenticated;

create or replace function public.book_signup_day()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  picked smallint;
begin
  new.assigned_day := null;
  new.assigned_time := null;
  new.cancelled_at := null;
  new.stripe_customer_id := null;
  new.stripe_subscription_id := null;
  new.paid_through := null;
  if new.plan = 'one_time' then
    return new;
  end if;

  select d.day into picked
  from (values
    (1::smallint, 1, 2, 1),
    (3::smallint, 2, 1, 1),
    (2::smallint, 3, 3, 2),
    (4::smallint, 3, 3, 2),
    (5::smallint, 3, 3, 2)
  ) as d(day, north_tier, south_tier, unknown_tier)
  cross join lateral (
    select
      (select count(*) from public.clients c
        where c.service_day = d.day and c.status in ('active', 'payment_issue'))
      + (select count(*) from public.signups s
        where s.assigned_day = d.day and s.handled = false and s.cancelled_at is null) as booked
  ) b
  where not (d.day = any (coalesce(new.blocked_days, '{}'::smallint[])))
    and b.booked < 12
    and public.free_slot(d.day) is not null
  order by
    case when new.lat is null then d.unknown_tier when new.lat >= 32.3513 then d.north_tier else d.south_tier end,
    b.booked,
    d.day
  limit 1;

  new.assigned_day := picked; -- null when every open day is full; staff picks by hand
  if picked is not null then
    new.assigned_time := public.free_slot(picked);
  end if;
  return new;
end;
$$;

-- The sign-up page asks which time was booked, right after saving (same rules as signup_day).
create or replace function public.signup_time(p_id uuid)
returns smallint
language sql
stable
security definer
set search_path = public
as $$
  select assigned_time from public.signups
  where id = p_id and created_at > now() - interval '1 hour';
$$;
revoke execute on function public.signup_time(uuid) from public;
grant execute on function public.signup_time(uuid) to anon, authenticated;
