# Cần: PostgreSQL, PostgREST (biến PGRST), Node 22+, Python Playwright
set -e
cd "$(dirname "$0")/.."
pkill -f tests/gateway.mjs || true; pkill -x postgrest || true; pkill -f "vite preview" || true
bash tests/db.sh
${PGRST:-postgrest} tests/postgrest.conf > /tmp/pgrst.log 2>&1 &
node tests/gateway.mjs > /tmp/anon 2>/tmp/gw.log &
sleep 3
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=$(cat /tmp/anon) npx vite build --outDir /tmp/bs-test-dist --emptyOutDir > /dev/null
npx vite preview --outDir /tmp/bs-test-dist --port 4173 --strictPort > /tmp/preview.log 2>&1 &
sleep 3
python3 tests/e2e.py
bash tests/security.sh
