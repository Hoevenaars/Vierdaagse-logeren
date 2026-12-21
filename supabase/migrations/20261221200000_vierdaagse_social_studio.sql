-- Isolated studio persistence on the existing Vierdaagse database.
-- No anonymous reads. Access uses the same admin header as vierdaagse_aanmeldingen.

create table if not exists public.vierdaagse_social_studio (
  id text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.vierdaagse_social_media (
  id text primary key,
  kind text not null check (kind in ('originals', 'renders')),
  name text not null,
  mime text not null,
  payload text not null,
  updated_at timestamptz not null default now()
);

alter table public.vierdaagse_social_studio enable row level security;
alter table public.vierdaagse_social_media enable row level security;

revoke all on public.vierdaagse_social_studio from anon, authenticated;
revoke all on public.vierdaagse_social_media from anon, authenticated;

grant select, insert, update on public.vierdaagse_social_studio to anon;
grant select, insert, update on public.vierdaagse_social_media to anon;

drop policy if exists vierdaagse_social_studio_admin on public.vierdaagse_social_studio;
create policy vierdaagse_social_studio_admin
  on public.vierdaagse_social_studio
  for all
  to anon
  using (
    encode(sha256(convert_to(((coalesce(nullif(current_setting('request.headers', true), ''), '{}'))::jsonb ->> 'x-vierdaagse-admin-key'), 'UTF8')), 'hex')
    = 'fbc4854b5c2170b0f319d12d4a9ccf9e1a11d7908d688f4f091e2c7915099802'
  )
  with check (
    encode(sha256(convert_to(((coalesce(nullif(current_setting('request.headers', true), ''), '{}'))::jsonb ->> 'x-vierdaagse-admin-key'), 'UTF8')), 'hex')
    = 'fbc4854b5c2170b0f319d12d4a9ccf9e1a11d7908d688f4f091e2c7915099802'
  );

drop policy if exists vierdaagse_social_media_admin on public.vierdaagse_social_media;
create policy vierdaagse_social_media_admin
  on public.vierdaagse_social_media
  for all
  to anon
  using (
    encode(sha256(convert_to(((coalesce(nullif(current_setting('request.headers', true), ''), '{}'))::jsonb ->> 'x-vierdaagse-admin-key'), 'UTF8')), 'hex')
    = 'fbc4854b5c2170b0f319d12d4a9ccf9e1a11d7908d688f4f091e2c7915099802'
  )
  with check (
    encode(sha256(convert_to(((coalesce(nullif(current_setting('request.headers', true), ''), '{}'))::jsonb ->> 'x-vierdaagse-admin-key'), 'UTF8')), 'hex')
    = 'fbc4854b5c2170b0f319d12d4a9ccf9e1a11d7908d688f4f091e2c7915099802'
  );

notify pgrst, 'reload schema';
