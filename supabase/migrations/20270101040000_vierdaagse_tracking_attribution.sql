-- Cookieloze bezoekersmeting, funnel-events en first/last-touch attributie.
-- Additief. Niet toepassen zonder expliciet akkoord. Geen persoonsgegevens in events.
-- Bestaande aanmeldingen blijven leesbaar; oude attributie-objecten blijven geldig.

alter table public.vierdaagse_aanmeldingen add column if not exists attribution_capture text;

do $$
begin
  if exists (select 1 from pg_constraint where conname = 'vierdaagse_attribution_object') then
    alter table public.vierdaagse_aanmeldingen drop constraint vierdaagse_attribution_object;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'vierdaagse_attribution_object') then
    alter table public.vierdaagse_aanmeldingen
      add constraint vierdaagse_attribution_object
      check (attribution is null or (jsonb_typeof(attribution) = 'object' and octet_length(attribution::text) <= 3500));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'vierdaagse_attribution_capture_chk') then
    alter table public.vierdaagse_aanmeldingen
      add constraint vierdaagse_attribution_capture_chk
      check (attribution_capture is null or attribution_capture in ('recorded', 'unavailable', 'rejected'));
  end if;
end $$;

comment on column public.vierdaagse_aanmeldingen.attribution is
  'First- en last-touch bij aanmelding. Oude platte objecten blijven geldig. Geen bezoekers-ID.';
comment on column public.vierdaagse_aanmeldingen.attribution_capture is
  'recorded, unavailable of rejected. NULL bij oudere rijen.';

grant select (attribution_capture), insert (attribution_capture) on public.vierdaagse_aanmeldingen to anon;

create table if not exists public.vierdaagse_track_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  event text not null check (event in (
    'landing', 'page_view', 'form_started', 'form_submitted', 'signup_completed',
    'impression', 'result_click', 'provider_view', 'outbound_booking_click', 'lead', 'alert',
    'provider_page_view', 'provider_cta_click', 'provider_form_start', 'provider_form_error',
    'provider_form_submit', 'provider_verified', 'provider_activated',
    'match_created', 'match_accepted', 'match_completed', 'cta_click'
  )),
  path text check (path is null or char_length(path) <= 180),
  kind text check (kind is null or kind in ('walker', 'provider')),
  attribution jsonb,
  constraint vierdaagse_track_events_attr_chk check (
    attribution is null or (jsonb_typeof(attribution) = 'object' and octet_length(attribution::text) <= 3500)
  )
);

create index if not exists vierdaagse_track_events_created_idx on public.vierdaagse_track_events (created_at);
create index if not exists vierdaagse_track_events_event_idx on public.vierdaagse_track_events (event, created_at);

alter table public.vierdaagse_track_events enable row level security;
revoke all on public.vierdaagse_track_events from public, anon, authenticated;
grant select, insert on public.vierdaagse_track_events to anon;

drop policy if exists vierdaagse_track_events_insert on public.vierdaagse_track_events;
create policy vierdaagse_track_events_insert
  on public.vierdaagse_track_events
  for insert
  to anon
  with check (
    encode(sha256(convert_to(((coalesce(nullif(current_setting('request.headers', true), ''), '{}'))::jsonb ->> 'x-vierdaagse-write-key'), 'UTF8')), 'hex')
    = '4cfc465bf6ba09d5c9e76359b9cedd28af7e2377ea5132e46de2731ccf6debd3'
  );

drop policy if exists vierdaagse_track_events_admin on public.vierdaagse_track_events;
create policy vierdaagse_track_events_admin
  on public.vierdaagse_track_events
  for select
  to anon
  using (
    encode(sha256(convert_to(((coalesce(nullif(current_setting('request.headers', true), ''), '{}'))::jsonb ->> 'x-vierdaagse-admin-key'), 'UTF8')), 'hex')
    = 'fbc4854b5c2170b0f319d12d4a9ccf9e1a11d7908d688f4f091e2c7915099802'
  );

notify pgrst, 'reload schema';
