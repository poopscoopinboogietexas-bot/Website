-- One-time cleanups pay online at sign-up. Safe to run more than once.
-- When Stripe says a one-time cleanup was paid, the payment system sets one_time_paid_at.

alter table public.signups add column if not exists one_time_paid_at timestamptz;

-- Same booking as 0013, and the sign-up form can never mark itself paid.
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
  new.one_time_paid_at := null;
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

