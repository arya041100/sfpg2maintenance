-- SFPG2 Maintenance Report (F/FS/MT/219) — Skema Database Supabase
-- Jalankan seluruh skrip ini di Supabase Dashboard -> SQL Editor -> New query -> Run

-- 1. Tabel profil pengguna (terhubung ke Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'Foreman' check (role in ('Foreman', 'Supervisor', 'Mekanik', 'Admin')),
  seksi text not null default 'Smart Farm · Plantation Group 2',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Tabel laporan maintenance (F/FS/MT/219)
create table if not exists public.reports (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  no_doc text not null default 'F/FS/MT/219',
  revisi text not null default '3',
  tanggal_dokumen text not null default '02 November 2015',

  seksi text not null default '',
  regu text not null default '',
  tanggal text not null default '',
  kode_unit text not null default '',
  lokasi text not null default '',
  nama_unit text not null default '',
  no_spk text not null default '',
  type_unit text not null default '',
  hm_km text not null default '',
  customer text not null default '',
  group_code text not null default 'A' check (group_code in ('A','B','C','D','E','F','G','H','I','J','K')),
  status_biaya text not null default 'Reguler' check (status_biaya in ('Investasi', 'Reguler')),

  pelaksanaan_kerja jsonb not null default '{}'::jsonb,
  jam_orang jsonb not null default '{}'::jsonb,
  down_time_unit jsonb not null default '{}'::jsonb,
  down_time_non_unit jsonb not null default '{}'::jsonb,

  pekerjaan_diminta jsonb not null default '[]'::jsonb,
  pekerjaan_dilakukan jsonb not null default '[]'::jsonb,
  pekerjaan_tambahan jsonb not null default '[]'::jsonb,

  status_section jsonb not null default '{}'::jsonb,
  dugaan_penyebab integer not null default 1 check (dugaan_penyebab between 1 and 8),
  jenis_pekerjaan integer not null default 3 check (jenis_pekerjaan between 1 and 8),
  pengesahan jsonb not null default '{}'::jsonb
);

create index if not exists reports_owner_tanggal_idx
  on public.reports (owner_id, tanggal desc);

-- 3. Trigger otomatis updated_at
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists set_reports_updated_at on public.reports;
create trigger set_reports_updated_at
  before update on public.reports
  for each row execute function public.handle_updated_at();

-- 4. Aktifkan Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.reports enable row level security;

-- Helper cek email admin
create or replace function public.is_admin()
returns boolean as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'arya041100@gmail.com';
$$ language sql stable;

-- Policies untuk profiles
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id and role = 'Foreman');

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Policies untuk reports
drop policy if exists "reports_select_own_or_admin" on public.reports;
create policy "reports_select_own_or_admin"
  on public.reports for select
  using (auth.uid() = owner_id or public.is_admin());

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own"
  on public.reports for insert
  with check (auth.uid() = owner_id);

drop policy if exists "reports_update_own_or_admin" on public.reports;
create policy "reports_update_own_or_admin"
  on public.reports for update
  using (auth.uid() = owner_id or public.is_admin())
  with check (auth.uid() = owner_id or public.is_admin());

drop policy if exists "reports_delete_own_or_admin" on public.reports;
create policy "reports_delete_own_or_admin"
  on public.reports for delete
  using (auth.uid() = owner_id or public.is_admin());
