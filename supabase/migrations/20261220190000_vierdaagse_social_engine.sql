-- Schema only. Do not apply to production from this change.
-- Dedicated Vierdaagse Supabase project is still unlinked.

create table if not exists vierdaagse_social_posts (
  id uuid primary key,
  brand_id text not null default 'vierdaagse-logeren',
  caption text not null,
  platforms text[] not null,
  media text[] not null,
  status text not null,
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
