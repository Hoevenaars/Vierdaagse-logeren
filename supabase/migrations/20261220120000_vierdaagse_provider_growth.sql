-- Backward-compatible growth tables. Do not apply to production without explicit approval.
-- Existing public.vierdaagse_aanmeldingen rows stay unchanged.

alter table public.vierdaagse_aanmeldingen
  add column if not exists accommodation_name text,
  add column if not exists email_verified_at timestamptz,
  add column if not exists activated_at timestamptz,
  add column if not exists availability_status text default 'unknown';

create table if not exists public.vierdaagse_matches (
  id uuid primary key default gen_random_uuid(),
  walker_id uuid not null references public.vierdaagse_aanmeldingen(id),
  provider_id uuid not null references public.vierdaagse_aanmeldingen(id),
  score numeric not null,
  kind text not null check (kind in ('potential', 'confirmed')),
  status text not null default 'created' check (status in ('created', 'accepted', 'declined', 'completed')),
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (walker_id, provider_id)
);

create table if not exists public.vierdaagse_prospects (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  website text,
  accommodation_type text,
  town text,
  distance_km numeric,
  business_email text,
  source text,
  relevance text,
  capacity integer,
  last_contact_at timestamptz,
  status text not null default 'nieuw',
  do_not_contact boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.vierdaagse_matches enable row level security;
alter table public.vierdaagse_prospects enable row level security;

revoke all on public.vierdaagse_matches from anon, authenticated;
revoke all on public.vierdaagse_prospects from anon, authenticated;
