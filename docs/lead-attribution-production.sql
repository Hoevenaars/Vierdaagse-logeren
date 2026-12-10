-- Apply only after explicit production database approval; target: Vierdaagse Logeren table.
alter table public.vierdaagse_aanmeldingen add column if not exists attribution jsonb;
alter table public.vierdaagse_aanmeldingen add constraint vierdaagse_attribution_object check (attribution is null or (jsonb_typeof(attribution)='object' and octet_length(attribution::text)<=1000));
grant select (attribution), insert (attribution) on public.vierdaagse_aanmeldingen to anon;
notify pgrst, 'reload schema';
