# Dựng database test cục bộ: bash tests/db.sh
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd); PG=$(ls -d /usr/lib/postgresql/*/bin | tail -1)
D=/tmp/bsdb; mkdir -p $D; chown postgres $D
su postgres -c "$PG/pg_ctl -D $D/data stop -m immediate" >/dev/null 2>&1 || true; rm -rf $D/data
su postgres -c "$PG/initdb -D $D/data -A trust -E UTF8 --locale=C.UTF-8" >/dev/null
su postgres -c "$PG/pg_ctl -D $D/data -o '-p 5499 -k $D' -l $D/log start" >/dev/null
for f in tests/supabase_stub.sql supabase/migrations/001_schema.sql supabase/migrations/002_seed.sql supabase/sample_products.sql; do
  psql -q -v ON_ERROR_STOP=1 -h $D -p 5499 -U postgres -f - < "$ROOT/$f" >/dev/null; echo "OK $f"; done
