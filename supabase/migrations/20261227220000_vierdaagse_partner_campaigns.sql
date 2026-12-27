-- Herbruikbare partnercampagnes. Geen persoonsgegevens, geen leadkoppeling.
-- Tellingen zijn geaggregeerde vertoningen en klikken per plaatsing.

create table if not exists public.vierdaagse_partner_campaigns (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  name text not null check (char_length(name) between 1 and 80),
  image_path text check (image_path is null or image_path ~ '^/[a-zA-Z0-9/_.,-]+\.(webp|jpg|jpeg|png)$'),
  image_alt text check (image_alt is null or char_length(image_alt) <= 140),
  label text check (label is null or char_length(label) <= 60),
  title text not null check (char_length(title) between 1 and 120),
  description text check (description is null or char_length(description) <= 400),
  date_label text check (date_label is null or char_length(date_label) <= 80),
  cta_text text not null check (char_length(cta_text) between 1 and 60),
  destination_url text not null check (destination_url ~ '^https://'),
  confirmation_title text check (confirmation_title is null or char_length(confirmation_title) <= 120),
  confirmation_description text check (confirmation_description is null or char_length(confirmation_description) <= 400),
  confirmation_cta text check (confirmation_cta is null or char_length(confirmation_cta) <= 60),
  confirmation_url text check (confirmation_url is null or confirmation_url ~ '^https://'),
  starts_at timestamptz,
  ends_at timestamptz,
  placement_homepage boolean not null default false,
  placement_confirmation boolean not null default false,
  enabled boolean not null default false,
  impressions_homepage integer not null default 0 check (impressions_homepage >= 0),
  clicks_homepage integer not null default 0 check (clicks_homepage >= 0),
  impressions_confirmation integer not null default 0 check (impressions_confirmation >= 0),
  clicks_confirmation integer not null default 0 check (clicks_confirmation >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vierdaagse_partner_campaigns_placement_chk check (placement_homepage or placement_confirmation),
  constraint vierdaagse_partner_campaigns_window_chk check (starts_at is null or ends_at is null or starts_at <= ends_at)
);

alter table public.vierdaagse_partner_campaigns enable row level security;
revoke all on public.vierdaagse_partner_campaigns from anon, authenticated;
grant select, insert, update on public.vierdaagse_partner_campaigns to anon;

drop policy if exists vierdaagse_partner_campaigns_admin on public.vierdaagse_partner_campaigns;
create policy vierdaagse_partner_campaigns_admin
  on public.vierdaagse_partner_campaigns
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

create or replace function public.vierdaagse_partner_campaign_hit(p_id text, p_placement text, p_kind text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_id is null or p_placement not in ('homepage', 'confirmation') or p_kind not in ('impression', 'click') then
    return;
  end if;
  update public.vierdaagse_partner_campaigns
     set impressions_homepage = impressions_homepage + case when p_placement = 'homepage' and p_kind = 'impression' then 1 else 0 end,
         clicks_homepage = clicks_homepage + case when p_placement = 'homepage' and p_kind = 'click' then 1 else 0 end,
         impressions_confirmation = impressions_confirmation + case when p_placement = 'confirmation' and p_kind = 'impression' then 1 else 0 end,
         clicks_confirmation = clicks_confirmation + case when p_placement = 'confirmation' and p_kind = 'click' then 1 else 0 end,
         updated_at = now()
   where id = p_id
     and enabled = true
     and (starts_at is null or starts_at <= now())
     and (ends_at is null or ends_at >= now())
     and ((p_placement = 'homepage' and placement_homepage) or (p_placement = 'confirmation' and placement_confirmation));
end
$$;

revoke all on function public.vierdaagse_partner_campaign_hit(text, text, text) from public, authenticated;
grant execute on function public.vierdaagse_partner_campaign_hit(text, text, text) to anon;

insert into public.vierdaagse_partner_campaigns (
  id, name, image_path, image_alt, label, title, description, date_label, cta_text, destination_url,
  confirmation_title, confirmation_description, confirmation_cta, confirmation_url,
  starts_at, ends_at, placement_homepage, placement_confirmation, enabled
) values (
  'kerklicht-2027',
  'Kerklicht 2027',
  '/partner-campaigns/kerklicht-kaarslicht.webp',
  'Kaarslichtconcert van Kerklicht in het Kerkje van Persingen',
  'Beleving in de regio',
  'Dit wil ik met jou beleven.',
  'Duizenden kaarsen, live muziek en een bijzondere avond in het historische Kerkje van Persingen.',
  '12, 13 & 14 februari 2027',
  'Ontdek Kerklicht',
  'https://kerklicht.nl/?utm_source=vierdaagselogeren&utm_medium=referral&utm_campaign=kerklicht_2027&utm_content=homepage_banner',
  'Ontdek meer in de regio Nijmegen.',
  'Beleef samen een bijzondere avond tijdens Kerklicht. Een intiem kaarslichtconcert in het historische Kerkje van Persingen.',
  'Bekijk Kerklicht',
  'https://kerklicht.nl/?utm_source=vierdaagselogeren&utm_medium=referral&utm_campaign=kerklicht_2027&utm_content=confirmation_banner',
  null,
  '2027-02-14 23:59:59+01',
  true,
  true,
  true
) on conflict (id) do nothing;

notify pgrst, 'reload schema';
