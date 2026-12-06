-- How a weekly / every-other-week customer chose to pay at sign-up:
-- monthly autopay, 1 month only (paid once), or 3 months up front at 10% off (paid once).
alter table public.signups
  add column if not exists pay_term text not null default 'monthly';

do $p$
begin
  if not exists (select 1 from pg_constraint where conname = 'signups_pay_term_check') then
    alter table public.signups
      add constraint signups_pay_term_check check (pay_term in ('monthly', 'one_month', 'three_months'));
  end if;
end
$p$;
