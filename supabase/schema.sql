-- ============================================================
-- LiftLive — Supabase Database Schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ── Profiles ────────────────────────────────────────────────
-- Extends auth.users with app-specific profile data.

create table if not exists public.profiles (
  id                    uuid references auth.users on delete cascade primary key,
  email                 text not null,
  full_name             text not null default '',
  phone                 text,
  avatar_url            text,
  plan_id               text,
  plan_name             text,
  plan_expiry           timestamptz,
  stripe_customer_id    text,
  stripe_subscription_id text,
  created_at            timestamptz default now() not null,
  updated_at            timestamptz default now() not null
);

-- ── Services ─────────────────────────────────────────────────

create table if not exists public.services (
  id               text primary key,
  name             text not null,
  duration_minutes integer not null,
  description      text,
  is_active        boolean default true not null,
  created_at       timestamptz default now() not null
);

insert into public.services (id, name, duration_minutes, description) values
  ('spinal-adjustment', 'Spinal Adjustment',  45, 'Full spinal evaluation and adjustment for optimal alignment'),
  ('deep-tissue',       'Deep Tissue Massage', 60, 'Targeted muscle tension relief and deep recovery'),
  ('posture-correction','Posture Correction',  30, 'Assessment and corrective exercises for posture issues'),
  ('sports-recovery',   'Sports Recovery',     60, 'Specialized care for athletic performance and injury recovery'),
  ('cervical-care',     'Cervical Care',        30, 'Focused neck and cervical spine treatment'),
  ('online-coaching',   'Online Coaching',      30, 'Virtual health coaching session with Dr. Tonymon')
on conflict (id) do nothing;

-- ── Bookings ──────────────────────────────────────────────────

create table if not exists public.bookings (
  id               uuid default uuid_generate_v4() primary key,
  user_id          uuid references public.profiles(id) on delete cascade not null,
  service_id       text references public.services(id) not null,
  service_name     text not null,
  appointment_date date not null,
  appointment_time time not null,
  patient_name     text not null,
  patient_phone    text not null,
  notes            text,
  status           text default 'pending'
                     check (status in ('pending', 'confirmed', 'cancelled', 'completed'))
                     not null,
  created_at       timestamptz default now() not null,
  updated_at       timestamptz default now() not null
);

-- Index for fast user booking lookups
create index if not exists bookings_user_id_date_idx
  on public.bookings (user_id, appointment_date);

-- ── Availability ──────────────────────────────────────────────
-- Admin blocks time slots via this table.
-- A missing row means available; a row with is_available=false blocks it.

create table if not exists public.availability (
  id           uuid default uuid_generate_v4() primary key,
  date         date not null,
  time_slot    time not null,
  is_available boolean default false not null, -- false = blocked
  created_at   timestamptz default now() not null,
  unique (date, time_slot)
);

-- ── RLS Policies ──────────────────────────────────────────────

alter table public.profiles     enable row level security;
alter table public.bookings      enable row level security;
alter table public.services      enable row level security;
alter table public.availability  enable row level security;

-- Profiles
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Bookings
create policy "Users can view own bookings"
  on public.bookings for select
  using (auth.uid() = user_id);

create policy "Users can create bookings"
  on public.bookings for insert
  with check (auth.uid() = user_id);

create policy "Users can update own bookings"
  on public.bookings for update
  using (auth.uid() = user_id);

-- Services — public read
create policy "Anyone can view active services"
  on public.services for select
  using (is_active = true);

-- Availability — public read
create policy "Anyone can view availability"
  on public.availability for select
  using (true);

-- ── Triggers ──────────────────────────────────────────────────

-- Auto-create profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-update updated_at column
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

create trigger bookings_set_updated_at
  before update on public.bookings
  for each row execute procedure public.set_updated_at();
