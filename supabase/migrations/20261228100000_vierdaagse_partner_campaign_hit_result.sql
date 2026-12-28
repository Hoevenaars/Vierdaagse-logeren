-- Tellingen geven terug of er echt een rij is bijgewerkt.
-- Een uitgeschakelde, verlopen of onbekende campagne telt niet als succes.

drop function if exists public.vierdaagse_partner_campaign_hit(text, text, text);

create function public.vierdaagse_partner_campaign_hit(p_id text, p_placement text, p_kind text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_id is null or p_placement not in ('homepage', 'confirmation') or p_kind not in ('impression', 'click') then
    return false;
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
  return found;
end
$$;

revoke all on function public.vierdaagse_partner_campaign_hit(text, text, text) from public, authenticated;
grant execute on function public.vierdaagse_partner_campaign_hit(text, text, text) to anon;

notify pgrst, 'reload schema';
