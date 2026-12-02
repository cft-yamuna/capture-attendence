-- Run once in the Supabase SQL editor.
create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 48),
  company text not null check (char_length(company) between 1 and 48),
  attending boolean not null,
  created_at timestamptz not null default now()
);

alter table public.rsvps enable row level security;

-- Visitors may add an RSVP. Signed-in dashboard admins may also submit one.
drop policy if exists "Anyone can submit an RSVP" on public.rsvps;
create policy "Anyone can submit an RSVP"
  on public.rsvps for insert
  to anon, authenticated
  with check (true);

grant insert on public.rsvps to anon;
grant insert, select on public.rsvps to authenticated;

-- Add admin users by their Supabase Auth user ID in the SQL editor.
create table if not exists public.dashboard_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.dashboard_users enable row level security;
drop policy if exists "Admins can see their own access" on public.dashboard_users;
create policy "Admins can see their own access"
  on public.dashboard_users for select
  to authenticated
  using (user_id = (select auth.uid()));

grant select on public.dashboard_users to authenticated;

drop policy if exists "Dashboard admins can read RSVPs" on public.rsvps;
create policy "Dashboard admins can read RSVPs"
  on public.rsvps for select
  to authenticated
  using (exists (
    select 1 from public.dashboard_users
    where user_id = (select auth.uid())
  ));
