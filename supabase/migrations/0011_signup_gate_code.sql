-- Gate code box on the sign-up page. Copied onto the client when staff add them. Safe to run more than once.
alter table public.signups add column if not exists gate_code text not null default ''
  check (length(gate_code) <= 60);
