#!/usr/bin/env bash
set -euo pipefail
export PGCONNECT_TIMEOUT=5
psql -v ON_ERROR_STOP=1 -c 'create role anon; create role authenticated;'
# Substitute only the policy hash with a fixture key; do not require any production secret.
fixture_hash=$(printf '%s' 'local-limiter-key' | sha256sum | cut -d' ' -f1)
sed "s/fbc4854b5c2170b0f319d12d4a9ccf9e1a11d7908d688f4f091e2c7915099802/$fixture_hash/g" supabase/migrations/20261228221449_vierdaagse_form_limits.sql | psql -v ON_ERROR_STOP=1
ip=$(printf 'a%.0s' {1..64})
# Without the scoped admin header, anon cannot create a rate-limit row.
if psql -v ON_ERROR_STOP=1 -c "set role anon; select public.vierdaagse_form_limit_take('signup','$ip');"; then
  echo 'unauthorized RPC unexpectedly passed' >&2
  exit 1
fi
if psql -v ON_ERROR_STOP=1 -c "set role authenticated; select public.vierdaagse_form_limit_take('signup','$ip');"; then
  echo 'authenticated role RPC unexpectedly passed' >&2
  exit 1
fi
call_limit() {
  psql -v ON_ERROR_STOP=1 -qAt -c "set role anon; set request.headers = '{\"x-vierdaagse-admin-key\":\"local-limiter-key\"}'; select public.vierdaagse_form_limit_take('$1','$2')->>'allowed';"
}
# Concurrent hits on a new key: exactly 8 of 24 must pass, the rest denied.
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
pids=()
for i in {1..24}; do call_limit signup "$ip" > "$tmp/$i" & pids+=("$!"); done
for pid in "${pids[@]}"; do wait "$pid"; done
[[ "$(grep -hxc true "$tmp/"* | awk '{s+=$1} END{print s}')" = 8 ]]
[[ "$(grep -hxc false "$tmp/"* | awk '{s+=$1} END{print s}')" = 16 ]]
[[ "$(call_limit contact "$ip")" = true ]]
for i in {1..19}; do [[ "$(call_limit contact "$ip")" = true ]]; done
[[ "$(call_limit contact "$ip")" = false ]]
psql -v ON_ERROR_STOP=1 -c "update public.vierdaagse_form_limits set window_started_at=now()-interval '11 minutes' where scope='signup' and ip_hash='$ip';"
[[ "$(call_limit signup "$ip")" = true ]]
# Expired counters pruned on successful requests.
psql -v ON_ERROR_STOP=1 -c "update public.vierdaagse_form_limits set window_started_at=now()-interval '2 days' where scope='contact' and ip_hash='$ip';"
[[ "$(call_limit signup "$ip")" = true ]]
[[ "$(psql -qAt -c "select count(*) from public.vierdaagse_form_limits where scope='contact';")" = 0 ]]
echo 'SQL rate limits, concurrency, scope isolation, expiry and permissions passed'
