#!/usr/bin/env bash
# Run only against a new local Supabase project. Requires Docker and the Supabase CLI.
set -euo pipefail
mode=${1:-watch}
case "$mode" in watch|enforce) ;; *) exit 2 ;; esac
source_dir=$(cd "$(dirname "$0")/.." && pwd)
node "$source_dir/tests/browser.mjs"
scratch=$(mktemp -d)
cd "$scratch"
supabase init
trap 'supabase stop --no-backup >/dev/null 2>&1 || true' EXIT
cp -R "$source_dir/supabase/functions" supabase/
export HOOK_SECRET="v1,whsec_$(openssl rand -base64 32)"
cat >> supabase/config.toml <<'CONFIG'

[auth.hook.before_user_created]
enabled = true
uri = "http://host.docker.internal:54321/functions/v1/screen-signup"
secrets = "env(HOOK_SECRET)"

[functions.screen-signup]
verify_jwt = false
CONFIG
umask 077
cat > supabase/functions/.env <<VARS
HOOK_SECRET=$HOOK_SECRET
MASKBREAK_API_KEY=sk_test_sandbox
MASKBREAK_MODE=$mode
VARS
supabase start -x studio,logflare,vector,realtime,imgproxy,storage-api,supavisor,postgres-meta >/dev/null
supabase status -o json > local-connection.json
# As the SQL Editor does it. A second run must change nothing.
for _ in 1 2; do psql "$(jq -r .DB_URL local-connection.json)" -q -v ON_ERROR_STOP=1 -f "$source_dir/supabase/clear-evidence.sql"; done
node "$source_dir/tests/signup.mjs" local-connection.json "$mode"
