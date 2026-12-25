-- Review and referral email: sent once, after a customer's 2nd completed visit.
-- Safe to run more than once.
alter table public.clients add column if not exists review_asked_at timestamptz;
