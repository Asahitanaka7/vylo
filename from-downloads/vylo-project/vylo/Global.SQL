-- VYLO Supabase setup and security policies
-- Review this script and back up your project before running it in Supabase SQL Editor.
-- It is safe to rerun for the objects managed below. It does not create a Founder
-- account, reset passwords, or enable public sign-up. For replacing a Founder,
-- follow the separate, manual instructions after COMMIT at the end of this file.

begin;

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.vlyo_records (
  collection text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);

create table if not exists public.vlyo_state (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.vlyo_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  full_name text,
  role text not null check (role in ('founder', 'admin', 'staff', 'support', 'viewer')),
  status text not null default 'active' check (status in ('active', 'invited', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.vlyo_admins add column if not exists display_name text;
alter table public.vlyo_admins add column if not exists full_name text;
do $$
begin
  update public.vlyo_admins
    set full_name = coalesce(nullif(full_name, ''), nullif(display_name, ''), email),
        display_name = coalesce(nullif(display_name, ''), nullif(full_name, ''), email);
end;
$$;
update public.vlyo_admins set full_name = coalesce(nullif(full_name, ''), email);
alter table public.vlyo_admins alter column full_name set not null;

create index if not exists vlyo_records_collection_idx
  on public.vlyo_records (collection);

create or replace function public.vlyo_role_rank(p_role text)
returns integer
language sql
immutable
set search_path = pg_catalog
as $$
  select case p_role
    when 'founder' then 5
    when 'admin' then 4
    when 'staff' then 3
    when 'support' then 2
    when 'viewer' then 1
    else 0
  end;
$$;

create or replace function public.vlyo_my_rank()
returns integer
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select coalesce((
    select public.vlyo_role_rank(a.role)
    from public.vlyo_admins a
    where a.user_id = auth.uid()
      and a.status = 'active'
  ), 0);
$$;

create or replace function public.vlyo_collection_module(p_collection text)
returns text
language sql
immutable
set search_path = pg_catalog
as $$
  select case p_collection
    when 'users' then 'users'
    when 'subscriptions' then 'memberships'
    when 'memberships' then 'memberships'
    when 'plans' then 'memberships'
    when 'orders' then 'orders'
    when 'payments' then 'payments'
    when 'storeProducts' then 'store'
    when 'coupons' then 'store'
    when 'clientProducts' then 'client'
    when 'releases' then 'releases'
    when 'features' then 'features'
    when 'devices' then 'devices'
    when 'servers' then 'servers'
    when 'esportsModes' then 'esports'
    when 'rankings' then 'esports'
    when 'matchResults' then 'esports'
    when 'teams' then 'tournaments'
    when 'tournaments' then 'tournaments'
    when 'communities' then 'social'
    when 'socialReports' then 'social'
    when 'cosmetics' then 'cosmetics'
    when 'modCases' then 'moderation'
    when 'bans' then 'bans'
    when 'appeals' then 'bans'
    when 'tickets' then 'support'
    when 'sitePages' then 'pages'
    when 'news' then 'news'
    when 'changelog' then 'changelog'
    when 'roadmap' then 'changelog'
    when 'faqs' then 'faq'
    when 'admins' then 'admins'
    when 'invites' then 'admins'
    when 'roles' then 'roles'
    when 'auditLogs' then 'audit'
    when 'services' then 'status'
    when 'alerts' then 'status'
    when 'maintenance' then 'status'
    when 'savedReports' then 'reports'
    when 'dailyMetrics' then 'analytics'
    when 'notifications' then 'dashboard'
    else null
  end;
$$;

create or replace function public.vlyo_role_can_access(p_module text, p_role text)
returns boolean
language sql
immutable
set search_path = pg_catalog, public
as $$
  select case public.vlyo_role_rank(p_role)
    when 5 then true
    when 4 then p_module is not null and p_module <> 'roles'
    when 3 then p_module is not null
      and p_module not in ('admins', 'roles', 'audit', 'settings')
    when 2 then p_module in (
      'dashboard', 'users', 'support', 'moderation', 'bans',
      'orders', 'payments', 'status'
    )
    when 1 then p_module in ('dashboard', 'analytics', 'reports', 'status')
    else false
  end;
$$;

create or replace function public.vlyo_can_read_collection(p_collection text)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.vlyo_admins a
    where a.user_id = auth.uid()
      and a.status = 'active'
      and public.vlyo_role_can_access(
        public.vlyo_collection_module(p_collection), a.role
      )
  );
$$;

create or replace function public.vlyo_can_write_collection(p_collection text)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.vlyo_admins a
    where a.user_id = auth.uid()
      and a.status = 'active'
      and public.vlyo_role_rank(a.role) >= 2
      and (
        (p_collection = 'auditLogs')
        or public.vlyo_role_can_access(
          public.vlyo_collection_module(p_collection), a.role
        )
      )
  );
$$;

create or replace function public.vlyo_can_read_state(p_key text)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.vlyo_admins a
    where a.user_id = auth.uid()
      and a.status = 'active'
      and (
        (p_key = 'homepage' and public.vlyo_role_can_access('homepage', a.role))
        or (p_key = 'settings' and public.vlyo_role_rank(a.role) >= 4)
      )
  );
$$;

create or replace function public.vlyo_can_write_state(p_key text)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.vlyo_admins a
    where a.user_id = auth.uid()
      and a.status = 'active'
      and (
        (p_key = 'homepage' and public.vlyo_role_can_access('homepage', a.role)
          and public.vlyo_role_rank(a.role) >= 3)
        or (p_key = 'settings' and public.vlyo_role_rank(a.role) >= 4)
      )
  );
$$;

drop function if exists public.vlyo_admin_list();
create or replace function public.vlyo_admin_list()
returns table (
  user_id uuid,
  email text,
  full_name text,
  role text,
  status text,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if public.vlyo_my_rank() < 4 then
    raise exception 'Only Founder and Admin can view staff accounts';
  end if;

  return query
    select a.user_id, a.email, a.full_name, a.role, a.status, a.created_at,
      u.last_sign_in_at
    from public.vlyo_admins a
    left join auth.users u on u.id = a.user_id
    where a.status in ('active', 'suspended')
    order by a.created_at;
end;
$$;

drop function if exists public.vlyo_admin_create(text, text, text, text);
create or replace function public.vlyo_admin_create(
  p_email text,
  p_password text,
  p_full_name text,
  p_role text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth, extensions
as $$
declare
  v_user_id uuid;
  v_email text := lower(trim(p_email));
begin
  if public.vlyo_my_rank() < 4 then
    raise exception 'Only Founder and Admin can create staff accounts';
  end if;
  if v_email is null or v_email = '' or p_full_name is null
    or trim(p_full_name) = '' then
    raise exception 'Email and full name are required';
  end if;
  if p_role is null or p_role not in ('admin', 'staff', 'support', 'viewer') then
    raise exception 'Invalid staff role';
  end if;
  if public.vlyo_role_rank(p_role) >= public.vlyo_my_rank() then
    raise exception 'You can only create an account with a lower role than your own';
  end if;
  if p_password is null or length(p_password) < 12 then
    raise exception 'Initial password must be at least 12 characters';
  end if;
  if exists (select 1 from auth.users u where lower(u.email) = v_email) then
    raise exception 'An Auth account already uses this email; no password was changed';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token,
    email_change_token_new, email_change
  )
  values (
    '00000000-0000-0000-0000-000000000000', gen_random_uuid(),
    'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', trim(p_full_name)),
    now(), now(), '', '', '', ''
  )
  returning id into v_user_id;

  insert into public.vlyo_admins (
    user_id, email, display_name, full_name, role, status
  )
  values (
    v_user_id, v_email, trim(p_full_name), trim(p_full_name), p_role, 'active'
  );

  return v_user_id;
end;
$$;

drop function if exists public.vlyo_admin_update(uuid, text, text, text);
create or replace function public.vlyo_admin_update(
  p_user_id uuid,
  p_full_name text default null,
  p_role text default null,
  p_status text default null
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_target public.vlyo_admins%rowtype;
  v_actor_rank integer := public.vlyo_my_rank();
begin
  if v_actor_rank < 4 then
    raise exception 'Only Founder and Admin can update staff accounts';
  end if;
  select * into v_target
    from public.vlyo_admins
    where user_id = p_user_id
    for update;
  if not found then
    raise exception 'Staff account not found';
  end if;
  if v_target.role = 'founder' then
    raise exception 'Founder account cannot be changed here';
  end if;
  if v_actor_rank <= public.vlyo_role_rank(v_target.role) then
    raise exception 'You cannot manage an account at or above your role';
  end if;
  if p_role is not null and (
    p_role not in ('admin', 'staff', 'support', 'viewer')
    or public.vlyo_role_rank(p_role) >= v_actor_rank
  ) then
    raise exception 'Invalid or unauthorized role';
  end if;
  if p_status is not null and p_status not in ('active', 'invited', 'suspended') then
    raise exception 'Invalid account status';
  end if;
  update public.vlyo_admins
    set display_name = coalesce(nullif(trim(p_full_name), ''), display_name),
        full_name = coalesce(nullif(trim(p_full_name), ''), full_name),
        role = coalesce(p_role, role),
        status = coalesce(p_status, status),
        updated_at = now()
    where user_id = p_user_id;
end;
$$;

create or replace function public.vlyo_admin_set_password(
  p_user_id uuid,
  p_password text
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth, extensions
as $$
declare
  v_target public.vlyo_admins%rowtype;
begin
  if public.vlyo_my_rank() < 4 then
    raise exception 'Only Founder and Admin can reset staff passwords';
  end if;
  if p_password is null or length(p_password) < 12 then
    raise exception 'Password must be at least 12 characters';
  end if;
  select * into v_target
    from public.vlyo_admins
    where user_id = p_user_id;
  if not found or v_target.role = 'founder'
    or public.vlyo_my_rank() <= public.vlyo_role_rank(v_target.role) then
    raise exception 'You cannot reset this account password';
  end if;

  update auth.users
    set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
        updated_at = now()
    where id = p_user_id;
end;
$$;

create or replace function public.vlyo_admin_delete(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_target public.vlyo_admins%rowtype;
begin
  if public.vlyo_my_rank() < 5 then
    raise exception 'Only the Founder can delete staff accounts';
  end if;
  select * into v_target from public.vlyo_admins where user_id = p_user_id;
  if not found then
    raise exception 'Staff account not found';
  end if;
  if v_target.role = 'founder' then
    raise exception 'Founder accounts cannot be deleted here';
  end if;
  delete from auth.users where id = p_user_id;
end;
$$;

drop function if exists public.vlyo_public_settings();
drop function if exists public.vlyo_bootstrap_founder();
drop function if exists public.vlyo_bootstrap_founder(text, text);

alter table public.vlyo_records enable row level security;
alter table public.vlyo_state enable row level security;
alter table public.vlyo_admins enable row level security;

do $$
declare
  v_policy record;
begin
  for v_policy in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('vlyo_records', 'vlyo_state', 'vlyo_admins')
  loop
    execute format(
      'drop policy if exists %I on public.%I',
      v_policy.policyname,
      v_policy.tablename
    );
  end loop;
end;
$$;

drop policy if exists "public reads published content" on public.vlyo_records;
drop policy if exists "active staff reads authorized collections" on public.vlyo_records;
drop policy if exists "active staff inserts authorized collections" on public.vlyo_records;
drop policy if exists "active staff updates authorized collections" on public.vlyo_records;
drop policy if exists "active staff deletes authorized collections" on public.vlyo_records;
drop policy if exists "public reads homepage" on public.vlyo_state;
drop policy if exists "authorized staff reads state" on public.vlyo_state;
drop policy if exists "authorized staff inserts state" on public.vlyo_state;
drop policy if exists "authorized staff updates state" on public.vlyo_state;
drop policy if exists "authorized staff deletes state" on public.vlyo_state;
drop policy if exists "staff reads own account" on public.vlyo_admins;

create policy "public reads published content"
  on public.vlyo_records for select to anon, authenticated
  using (
    (collection = 'faqs'
      and coalesce((data ->> 'published')::boolean, false) = true)
    or collection = 'roadmap'
  );

create policy "active staff reads authorized collections"
  on public.vlyo_records for select to authenticated
  using (public.vlyo_can_read_collection(collection));

create policy "active staff inserts authorized collections"
  on public.vlyo_records for insert to authenticated
  with check (public.vlyo_can_write_collection(collection));

create policy "active staff updates authorized collections"
  on public.vlyo_records for update to authenticated
  using (public.vlyo_can_write_collection(collection))
  with check (public.vlyo_can_write_collection(collection));

create policy "active staff deletes authorized collections"
  on public.vlyo_records for delete to authenticated
  using (public.vlyo_can_write_collection(collection));

create policy "public reads homepage"
  on public.vlyo_state for select to anon, authenticated
  using (key = 'homepage');

create policy "authorized staff reads state"
  on public.vlyo_state for select to authenticated
  using (public.vlyo_can_read_state(key));

create policy "authorized staff inserts state"
  on public.vlyo_state for insert to authenticated
  with check (public.vlyo_can_write_state(key));

create policy "authorized staff updates state"
  on public.vlyo_state for update to authenticated
  using (public.vlyo_can_write_state(key))
  with check (public.vlyo_can_write_state(key));

create policy "authorized staff deletes state"
  on public.vlyo_state for delete to authenticated
  using (public.vlyo_can_write_state(key));

create policy "staff reads own account"
  on public.vlyo_admins for select to authenticated
  using (user_id = auth.uid() and status = 'active');

revoke all on public.vlyo_records, public.vlyo_state, public.vlyo_admins
  from public, anon, authenticated;
grant select on public.vlyo_records to anon, authenticated;
grant insert, update, delete on public.vlyo_records to authenticated;
grant select on public.vlyo_state to anon, authenticated;
grant insert, update, delete on public.vlyo_state to authenticated;
grant select on public.vlyo_admins to authenticated;

revoke all on function public.vlyo_role_rank(text) from public, anon, authenticated;
revoke all on function public.vlyo_my_rank() from public, anon, authenticated;
revoke all on function public.vlyo_collection_module(text) from public, anon, authenticated;
revoke all on function public.vlyo_role_can_access(text, text) from public, anon, authenticated;
revoke all on function public.vlyo_can_read_collection(text) from public, anon, authenticated;
revoke all on function public.vlyo_can_write_collection(text) from public, anon, authenticated;
revoke all on function public.vlyo_can_read_state(text) from public, anon, authenticated;
revoke all on function public.vlyo_can_write_state(text) from public, anon, authenticated;
revoke all on function public.vlyo_admin_list() from public, anon, authenticated;
revoke all on function public.vlyo_admin_create(text, text, text, text) from public, anon, authenticated;
revoke all on function public.vlyo_admin_update(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.vlyo_admin_set_password(uuid, text) from public, anon, authenticated;
revoke all on function public.vlyo_admin_delete(uuid) from public, anon, authenticated;

grant execute on function public.vlyo_role_rank(text) to authenticated;
grant execute on function public.vlyo_my_rank() to authenticated;
grant execute on function public.vlyo_collection_module(text) to authenticated;
grant execute on function public.vlyo_role_can_access(text, text) to authenticated;
grant execute on function public.vlyo_can_read_collection(text) to authenticated;
grant execute on function public.vlyo_can_write_collection(text) to authenticated;
grant execute on function public.vlyo_can_read_state(text) to authenticated;
grant execute on function public.vlyo_can_write_state(text) to authenticated;
grant execute on function public.vlyo_admin_list() to authenticated;
grant execute on function public.vlyo_admin_create(text, text, text, text) to authenticated;
grant execute on function public.vlyo_admin_update(uuid, text, text, text) to authenticated;
grant execute on function public.vlyo_admin_set_password(uuid, text) to authenticated;
grant execute on function public.vlyo_admin_delete(uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'vylo-wallpapers',
  'vylo-wallpapers',
  true,
  52428800,
  array['video/mp4']::text[]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public reads VYLO wallpaper objects" on storage.objects;
drop policy if exists "authorized staff uploads VYLO wallpaper objects" on storage.objects;
drop policy if exists "authorized staff updates VYLO wallpaper objects" on storage.objects;

create policy "public reads VYLO wallpaper objects"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'vylo-wallpapers' and name like 'wallpapers/%');

create policy "authorized staff uploads VYLO wallpaper objects"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'vylo-wallpapers'
    and name like 'wallpapers/%'
    and public.vlyo_can_write_state('homepage')
  );

create policy "authorized staff updates VYLO wallpaper objects"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'vylo-wallpapers'
    and name like 'wallpapers/%'
    and public.vlyo_can_write_state('homepage')
  )
  with check (
    bucket_id = 'vylo-wallpapers'
    and name like 'wallpapers/%'
    and public.vlyo_can_write_state('homepage')
  );

commit;

-- MANUAL FOUNDER REPLACEMENT (not part of the setup script; run separately)
-- 1. In Supabase Authentication -> Users, create a new Email provider user with
--    an inbox you control and a password you choose. Confirm the email first.
-- 2. Replace NEW_FOUNDER_EMAIL below with that exact address, then run only this
--    DO block in SQL Editor. It links/promotes the account but keeps the old
--    Founder intact so you can test the new login before deleting anything.
-- 3. Sign in at /admin with the new account. Only after confirming access,
--    delete the old Auth user from Authentication -> Users. Deleting the Auth
--    user also removes its public.vlyo_admins row. Never put a password here.
--
-- DO $$
-- DECLARE
--   v_email text := lower(trim('NEW_FOUNDER_EMAIL'));
--   v_user_id uuid;
-- BEGIN
--   IF v_email = '' OR v_email = 'new_founder_email' THEN
--     RAISE EXCEPTION 'Replace NEW_FOUNDER_EMAIL with the new account email';
--   END IF;
--
--   SELECT id INTO v_user_id
--   FROM auth.users
--   WHERE lower(email) = v_email
--     AND email_confirmed_at IS NOT NULL;
--
--   IF v_user_id IS NULL THEN
--     RAISE EXCEPTION 'No confirmed Supabase Auth user found for %', v_email;
--   END IF;
--
--   IF EXISTS (
--     SELECT 1
--     FROM public.vlyo_admins
--     WHERE lower(email) = v_email
--       AND user_id <> v_user_id
--   ) THEN
--     RAISE EXCEPTION 'This email is already linked to a different staff account';
--   END IF;
--
--   INSERT INTO public.vlyo_admins (
--     user_id, email, display_name, full_name, role, status
--   )
--   SELECT id, lower(email), 'VYLO Founder', 'VYLO Founder', 'founder', 'active'
--   FROM auth.users
--   WHERE id = v_user_id
--   ON CONFLICT (user_id) DO UPDATE
--     SET email = EXCLUDED.email,
--         display_name = EXCLUDED.display_name,
--         full_name = EXCLUDED.full_name,
--         role = 'founder',
--         status = 'active',
--         updated_at = now();
-- END
-- $$;
