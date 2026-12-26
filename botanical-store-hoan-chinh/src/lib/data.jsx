import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { db, live, run } from './supabase'
import { DEFAULTS } from '../data/defaults'
import { CATEGORIES, PRODUCTS, ARTICLES } from '../data/catalog'

const sample = () => ({
  categories: CATEGORIES.map((c, i) => ({ ...c, id: c.slug, sort_order: i, parent_id: null, description: c.desc })),
  products: PRODUCTS.map((p) => ({ ...p, slug: p.id, images: [] })),
  settings: DEFAULTS.settings, content: { ...DEFAULTS.content, articles: ARTICLES }, reviews: [],
})

export const mapProduct = (p, categories) => {
  const own = categories.find((c) => c.id === p.category_id)
  const root = categories.find((c) => c.id === own?.parent_id) ?? own
  return { ...p, salePrice: p.sale_price, createdAt: p.created_at, popularity: p.sold_count, category: root?.slug ?? '', sub: own?.name ?? '',
    images: (p.product_images ?? []).sort((a, b) => a.sort_order - b.sort_order) }
}

async function load() {
  const [cats, products, settings, content, reviews] = await Promise.all([
    run(db.from('categories').select('*').eq('is_visible', true).order('sort_order')),
    run(db.from('products').select('*, product_images(*)').eq('is_visible', true)),
    run(db.from('store_settings').select('*').eq('is_public', true)),
    run(db.from('website_content').select('*')),
    run(db.from('reviews').select('*').eq('approved', true).order('created_at', { ascending: false })),
  ])
  const categories = cats.filter((c) => !c.parent_id).map((c) => ({ ...c, desc: c.description, subs: cats.filter((s) => s.parent_id === c.id).map((s) => s.name) }))
  const kv = (rows) => Object.fromEntries(rows.map((r) => [r.key, r.value]))
  return { categories, products: products.map((p) => mapProduct(p, cats)).filter((p) => p.category),
    settings: { ...DEFAULTS.settings, ...kv(settings) }, content: { ...DEFAULTS.content, articles: [], ...kv(content) }, reviews }
}

const Ctx = createContext(null)
export const useData = () => useContext(Ctx)

export function DataProvider({ children }) {
  const [data, setData] = useState(live ? null : sample)
  const [error, setError] = useState('')
  const reload = useCallback(async () => { if (!live) return; try { setData(await load()); setError('') } catch (e) { setError(e.message) } }, [])
  useEffect(() => {
    reload()
    const onShow = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [reload])
  if (!data) return <p className="p-10 text-center text-forest">{error ? <>Không tải được dữ liệu: {error} <button className="underline" onClick={reload}>Thử lại</button></> : 'Đang tải…'}</p>
  const findProduct = (key) => data.products.find((p) => p.id === key || p.slug === key)
  const rating = (id) => { const r = data.reviews.filter((x) => x.product_id === id); return r.length ? { avg: r.reduce((s, x) => s + x.rating, 0) / r.length, n: r.length } : null }
  return <Ctx.Provider value={{ ...data, findProduct, rating, reload }}>{children}</Ctx.Provider>
}
