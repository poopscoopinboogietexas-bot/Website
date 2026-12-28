-- Promo codes typed on the sign-up page. Safe to run more than once.
-- Codes are stored in capitals with no spaces; "no poop" and "NoPoop" both match NOPOOP.
-- Add a code:   insert into public.promo_codes (code, waive_cleanup_fee, note) values ('FRESHSTART', true, 'Launch promo');
-- Turn it off:  update public.promo_codes set active = false where code = 'FRESHSTART';
create table if not exists public.promo_codes (
  code text primary key check (code = upper(code) and length(code) between 3 and 30),
  waive_cleanup_fee boolean not null default false, -- weekly / every-other-week first-cleanup fee ($15/$30/$50) becomes $0
  active boolean not null default true,
  note text not null default '',
  created_at timestamptz not null default now()
);
alter table public.promo_codes enable row level security; -- no policies: only the payment system reads it

alter table public.signups add column if not exists promo_code text;

-- The sign-up page asks whether a code is good (without seeing the list of codes).
create or replace function public.check_promo(p_code text)
returns json
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select json_build_object('valid', true, 'waive_cleanup_fee', waive_cleanup_fee)
       from public.promo_codes where code = upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')) and active),
    json_build_object('valid', false, 'waive_cleanup_fee', false));
$$;
grant execute on function public.check_promo(text) to anon, authenticated;

-- First code (Riley, 2026-12-28): NOPOOP waives the first-cleanup fee.
insert into public.promo_codes (code, waive_cleanup_fee, note)
values ('NOPOOP', true, 'Waives the first-cleanup fee on weekly and every-other-week plans')
on conflict (code) do nothing;
