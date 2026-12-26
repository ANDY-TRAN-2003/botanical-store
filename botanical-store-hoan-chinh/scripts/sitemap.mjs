// Chạy sau build: tạo sitemap.xml khi có biến SITE_URL (gồm cả sản phẩm nếu đã cấu hình Supabase)
import { writeFileSync, appendFileSync } from 'fs'
const site = (process.env.SITE_URL || process.env.URL || '').replace(/\/$/, '')
if (!site) { console.log('Bỏ qua sitemap: chưa đặt SITE_URL'); process.exit(0) }
const paths = ['/', '/cua-hang', '/gioi-thieu', '/lien-he', '/cam-nang', ...['plants', 'seeds', 'kits', 'accessories'].map((s) => '/danh-muc/' + s)]
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = process.env
if (url && key) {
  const r = await fetch(`${url}/rest/v1/products?select=slug&is_visible=eq.true`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
  if (r.ok) paths.push(...(await r.json()).map((p) => '/san-pham/' + p.slug))
}
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${site}${p}</loc></url>`).join('\n')}\n</urlset>\n`)
appendFileSync('dist/robots.txt', `Sitemap: ${site}/sitemap.xml\n`)
