-- Persistente bewaking van de GitHub-beheerlogin.
-- Blokkade geldt per IP-hash, niet per account, zodat een aanvaller de eigenaar niet kan buitensluiten.
-- Toegang alleen met dezelfde admin-header als de bestaande beheer-tabellen.
-- Niet toepassen op productie vóór Nick's akkoord.

create table if not exists public.vierdaagse_admin_login_state (
  ip_hash text primary key check (ip_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null default now(),
  failures integer not null default 0 check (failures >= 0 and failures <= 100),
  locked_until timestamptz,
  lockout_id text,
  updated_at timestamptz not null default now()
);

create table if not exists public.vierdaagse_admin_auth_audit (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  ip_hash text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  ip text not null,
  event text not null check (event in ('fail', 'success', 'logout', 'lockout', 'blocked')),
  detail text
);

alter table public.vierdaagse_admin_login_state enable row level security;
alter table public.vierdaagse_admin_auth_audit enable row level security;
revoke all on public.vierdaagse_admin_login_state from anon, authenticated;
revoke all on public.vierdaagse_admin_auth_audit from anon, authenticated;
grant select, insert, update, delete on public.vierdaagse_admin_login_state to anon;
grant select, insert on public.vierdaagse_admin_auth_audit to anon;

drop policy if exists vierdaagse_admin_login_state_admin on public.vierdaagse_admin_login_state;
create policy vierdaagse_admin_login_state_admin
  on public.vierdaagse_admin_login_state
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

drop policy if exists vierdaagse_admin_auth_audit_admin on public.vierdaagse_admin_auth_audit;
create policy vierdaagse_admin_auth_audit_admin
  on public.vierdaagse_admin_auth_audit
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

create or replace function public.vierdaagse_admin_key_ok()
returns boolean
language sql
stable
set search_path = public
as $$
  select encode(sha256(convert_to(((coalesce(nullif(current_setting('request.headers', true), ''), '{}'))::jsonb ->> 'x-vierdaagse-admin-key'), 'UTF8')), 'hex')
    = 'fbc4854b5c2170b0f319d12d4a9ccf9e1a11d7908d688f4f091e2c7915099802';
$$;

create or replace function public.vierdaagse_admin_login_inspect(p_ip_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.vierdaagse_admin_login_state%rowtype;
  v_now timestamptz := now();
begin
  if not public.vierdaagse_admin_key_ok() or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'niet beschikbaar';
  end if;
  select * into v_row from public.vierdaagse_admin_login_state where ip_hash = p_ip_hash for update;
  if not found then
    return jsonb_build_object('locked', false, 'failures', 0, 'locked_until', null);
  end if;
  if v_row.locked_until is not null and v_row.locked_until <= v_now then
    update public.vierdaagse_admin_login_state
      set failures = 0, locked_until = null, lockout_id = null, window_started_at = v_now, updated_at = v_now
      where ip_hash = p_ip_hash;
    return jsonb_build_object('locked', false, 'failures', 0, 'locked_until', null);
  end if;
  if v_row.window_started_at <= v_now - interval '15 minutes' and (v_row.locked_until is null or v_row.locked_until <= v_now) then
    update public.vierdaagse_admin_login_state
      set failures = 0, window_started_at = v_now, updated_at = v_now
      where ip_hash = p_ip_hash;
    return jsonb_build_object('locked', false, 'failures', 0, 'locked_until', null);
  end if;
  return jsonb_build_object(
    'locked', v_row.locked_until is not null and v_row.locked_until > v_now,
    'failures', v_row.failures,
    'locked_until', v_row.locked_until
  );
end $$;

create or replace function public.vierdaagse_admin_login_event(p_ip_hash text, p_ip text, p_event text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.vierdaagse_admin_login_state%rowtype;
  v_now timestamptz := now();
  v_lockout_started boolean := false;
  v_lockout_id text;
begin
  if not public.vierdaagse_admin_key_ok()
     or p_ip_hash !~ '^[0-9a-f]{64}$'
     or p_event not in ('fail', 'success', 'logout', 'blocked')
     or length(coalesce(p_ip, '')) > 64
  then
    raise exception 'niet beschikbaar';
  end if;

  insert into public.vierdaagse_admin_auth_audit (ip_hash, ip, event)
  values (p_ip_hash, coalesce(nullif(p_ip, ''), 'onbekend'), p_event);

  if p_event = 'logout' or p_event = 'blocked' then
    return public.vierdaagse_admin_login_inspect(p_ip_hash);
  end if;

  insert into public.vierdaagse_admin_login_state (ip_hash, window_started_at, failures, updated_at)
  values (p_ip_hash, v_now, 0, v_now)
  on conflict (ip_hash) do nothing;

  select * into v_row from public.vierdaagse_admin_login_state where ip_hash = p_ip_hash for update;

  if v_row.locked_until is not null and v_row.locked_until <= v_now then
    v_row.failures := 0;
    v_row.locked_until := null;
    v_row.lockout_id := null;
    v_row.window_started_at := v_now;
  elsif v_row.window_started_at <= v_now - interval '15 minutes' and v_row.locked_until is null then
    v_row.failures := 0;
    v_row.window_started_at := v_now;
  end if;

  if p_event = 'success' then
    update public.vierdaagse_admin_login_state
      set failures = 0, locked_until = null, lockout_id = null, window_started_at = v_now, updated_at = v_now
      where ip_hash = p_ip_hash;
    return jsonb_build_object('locked', false, 'failures', 0, 'locked_until', null, 'lockout_started', false, 'lockout_id', null);
  end if;

  if v_row.locked_until is not null and v_row.locked_until > v_now then
    update public.vierdaagse_admin_login_state set updated_at = v_now where ip_hash = p_ip_hash;
    return jsonb_build_object('locked', true, 'failures', v_row.failures, 'locked_until', v_row.locked_until, 'lockout_started', false, 'lockout_id', v_row.lockout_id);
  end if;

  v_row.failures := v_row.failures + 1;
  if v_row.failures >= 3 then
    v_lockout_started := true;
    v_lockout_id := encode(sha256(convert_to(p_ip_hash || ':' || extract(epoch from v_now)::text, 'UTF8')), 'hex');
    v_row.locked_until := v_now + interval '60 minutes';
    insert into public.vierdaagse_admin_auth_audit (ip_hash, ip, event, detail)
    values (p_ip_hash, coalesce(nullif(p_ip, ''), 'onbekend'), 'lockout', v_lockout_id);
  end if;

  update public.vierdaagse_admin_login_state
    set failures = v_row.failures,
        window_started_at = v_row.window_started_at,
        locked_until = v_row.locked_until,
        lockout_id = coalesce(v_lockout_id, v_row.lockout_id),
        updated_at = v_now
    where ip_hash = p_ip_hash;

  return jsonb_build_object(
    'locked', v_row.locked_until is not null and v_row.locked_until > v_now,
    'failures', v_row.failures,
    'locked_until', v_row.locked_until,
    'lockout_started', v_lockout_started,
    'lockout_id', v_lockout_id
  );
end $$;

revoke all on function public.vierdaagse_admin_key_ok() from public, anon, authenticated;
revoke all on function public.vierdaagse_admin_login_inspect(text) from public, anon, authenticated;
revoke all on function public.vierdaagse_admin_login_event(text, text, text) from public, anon, authenticated;
grant execute on function public.vierdaagse_admin_login_inspect(text) to anon;
grant execute on function public.vierdaagse_admin_login_event(text, text, text) to anon;

notify pgrst, 'reload schema';
