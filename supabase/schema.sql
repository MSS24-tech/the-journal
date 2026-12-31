create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table if not exists public.site_content (
  id integer primary key check (id = 1),
  posts jsonb not null default '[]'::jsonb,
  settings jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  email text not null check (char_length(trim(email)) between 3 and 320),
  message text not null check (char_length(trim(message)) between 1 and 10000),
  created_at timestamptz not null default now(),
  read boolean not null default false
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.admin_users enable row level security;
alter table public.site_content enable row level security;
alter table public.contact_messages enable row level security;

create policy "Admins can read their own membership"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Public can read site content"
  on public.site_content for select to anon, authenticated
  using (true);

create policy "Admins can manage site content"
  on public.site_content for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Public can submit contact messages"
  on public.contact_messages for insert to anon, authenticated
  with check (read = false);

create policy "Admins can read contact messages"
  on public.contact_messages for select to authenticated
  using ((select public.is_admin()));

create policy "Admins can update contact messages"
  on public.contact_messages for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete contact messages"
  on public.contact_messages for delete to authenticated
  using ((select public.is_admin()));

grant select on public.site_content to anon, authenticated;
grant insert, select, update, delete on public.site_content to authenticated;
grant select on public.admin_users to authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;

alter publication supabase_realtime add table public.site_content;
alter publication supabase_realtime add table public.contact_messages;
