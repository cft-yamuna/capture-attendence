-- Run in the Supabase SQL editor to set up or update the RSVP policies.
create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 48),
  company text not null check (char_length(company) between 1 and 48),
  attending boolean not null,
  created_at timestamptz not null default now()
);

alter table public.rsvps enable row level security;

-- Anyone may submit and view RSVPs, including through the public dashboard.
drop policy if exists "Anyone can submit an RSVP" on public.rsvps;
create policy "Anyone can submit an RSVP"
  on public.rsvps for insert
  to anon, authenticated
  with check (true);

grant insert on public.rsvps to anon;
grant insert, select on public.rsvps to authenticated;
grant select on public.rsvps to anon;

drop policy if exists "Dashboard admins can read RSVPs" on public.rsvps;
drop policy if exists "Anyone can view RSVPs" on public.rsvps;
create policy "Anyone can view RSVPs"
  on public.rsvps for select
  to anon, authenticated
  using (true);
