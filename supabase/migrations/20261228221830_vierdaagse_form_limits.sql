-- Migration candidate. Generate migration with supabase migration new before applying.
-- Reuse the server-only existing admin-header RLS convention, no SECURITY DEFINER.
create table public.vierdaagse_form_limits (
  scope text not null check (scope in ('signup','contact','lead','alert','location')),
  ip_hash text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null default now(),
  attempts integer not null check (attempts between 1 and 20),
  primary key(scope, ip_hash)
);
create index vierdaagse_form_limits_expiry on public.vierdaagse_form_limits(window_started_at);
alter table public.vierdaagse_form_limits enable row level security;
revoke all on public.vierdaagse_form_limits from public, anon, authenticated;
grant select,insert,update,delete on public.vierdaagse_form_limits to anon;
create policy vierdaagse_form_limit_server on public.vierdaagse_form_limits for all to anon
using (encode(sha256(convert_to(((coalesce(nullif(current_setting('request.headers',true),''),'{}'))::jsonb ->> 'x-vierdaagse-admin-key'),'UTF8')),'hex') = 'fbc4854b5c2170b0f319d12d4a9ccf9e1a11d7908d688f4f091e2c7915099802')
with check (encode(sha256(convert_to(((coalesce(nullif(current_setting('request.headers',true),''),'{}'))::jsonb ->> 'x-vierdaagse-admin-key'),'UTF8')),'hex') = 'fbc4854b5c2170b0f319d12d4a9ccf9e1a11d7908d688f4f091e2c7915099802');

create function public.vierdaagse_form_limit_take(p_scope text,p_ip_hash text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_now timestamptz := clock_timestamp();
  v_limit integer;
  v_row public.vierdaagse_form_limits%rowtype;
begin
  if p_scope is null or p_scope not in ('signup','contact','lead','alert','location') or p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid request';
  end if;
  v_limit := case when p_scope = 'signup' then 8 else 20 end;
  -- Fixed ten-minute window; lock-safe, saturating increment at limit.
  -- Denied calls update no counter; retry_after is relative to the original window.
  insert into public.vierdaagse_form_limits as lim(scope,ip_hash,window_started_at,attempts)
  values(p_scope,p_ip_hash,v_now,1)
  on conflict(scope,ip_hash) do update set
    window_started_at = case when lim.window_started_at <= v_now - interval '10 minutes' then v_now else lim.window_started_at end,
    attempts = case when lim.window_started_at <= v_now - interval '10 minutes' then 1 else lim.attempts+1 end
  where lim.window_started_at <= v_now - interval '10 minutes' or lim.attempts < v_limit
  returning * into v_row;
  if not found then
    select * into v_row from public.vierdaagse_form_limits where scope=p_scope and ip_hash=p_ip_hash;
    return jsonb_build_object('allowed',false,'retry_after',greatest(1,least(600,ceil(extract(epoch from (v_row.window_started_at + interval '10 minutes'-clock_timestamp())))::int)));
  end if;
  -- Expire old hashed counters, bounded with SKIP LOCKED to avoid cross-request deadlock.
  delete from public.vierdaagse_form_limits
  where (scope,ip_hash) in (
    select scope,ip_hash from public.vierdaagse_form_limits where window_started_at < v_now - interval '1 day'
    order by window_started_at limit 64 for update skip locked
  );
  return jsonb_build_object('allowed',true,'retry_after',600);
end $$;
revoke all on function public.vierdaagse_form_limit_take(text,text) from public,anon,authenticated;
grant execute on function public.vierdaagse_form_limit_take(text,text) to anon;
notify pgrst,'reload schema';
