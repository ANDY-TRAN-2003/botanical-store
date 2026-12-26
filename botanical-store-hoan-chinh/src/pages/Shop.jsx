import { useState } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { useData } from '../lib/data'
import { Page, Grid, Empty } from '../components/ui'
import { priceOf } from '../lib/store'

const SORTS = { popular: ['Phổ biến', (a, b) => b.popularity - a.popularity], newest: ['Mới nhất', (a, b) => b.createdAt.localeCompare(a.createdAt)], asc: ['Giá tăng dần', (a, b) => priceOf(a) - priceOf(b)], desc: ['Giá giảm dần', (a, b) => priceOf(b) - priceOf(a)] }
const RANGES = { '': ['Mọi mức giá', 0, Infinity], low: ['Dưới 100.000₫', 0, 99999], mid: ['100.000₫ – 250.000₫', 100000, 250000], high: ['Trên 250.000₫', 250001, Infinity] }
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
const PAGE = 8

export default function Shop() {
  const { slug } = useParams()
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const { categories: CATEGORIES, products: PRODUCTS } = useData()
  const [limit, setLimit] = useState(PAGE)
  const get = (k, d = '') => params.get(k) ?? d
  const set = (k, v) => { setLimit(PAGE); setParams((p) => { v ? p.set(k, v) : p.delete(k); return p }, { replace: true }) }
  const cat = CATEGORIES.find((c) => c.slug === slug)
  const q = get('q'), sub = get('sub'), price = get('price'), stock = get('stock'), sort = SORTS[get('sort')] ? get('sort') : 'popular'
  const [, min, max] = RANGES[price] ?? RANGES['']
  const list = PRODUCTS.filter((p) => (!cat || p.category === cat.slug) && (!sub || p.sub === sub) && priceOf(p) >= min && priceOf(p) <= max && (!stock || p.stock > 0) && fold(`${p.name} ${p.sub} ${p.sku}`).includes(fold(q))).sort(SORTS[sort][1])

  return (<Page title={cat?.name ?? 'Cửa hàng'} intro={cat?.desc ?? 'Tất cả sản phẩm cho khu vườn nhỏ của bạn.'}>
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
      <input className="field col-span-2 lg:col-span-1" aria-label="Tìm sản phẩm" placeholder="Tìm sản phẩm…" value={q} onChange={(e) => set('q', e.target.value)} />
      <select className="field" aria-label="Danh mục" value={slug ?? ''} onChange={(e) => nav(e.target.value ? `/danh-muc/${e.target.value}` : '/cua-hang')}><option value="">Mọi danh mục</option>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
      <select className="field" aria-label="Giá" value={price} onChange={(e) => set('price', e.target.value)}>{Object.entries(RANGES).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select>
      <select className="field" aria-label="Tình trạng" value={stock} onChange={(e) => set('stock', e.target.value)}><option value="">Mọi tình trạng</option><option value="in">Còn hàng</option></select>
      <select className="field" aria-label="Sắp xếp" value={sort} onChange={(e) => set('sort', e.target.value)}>{Object.entries(SORTS).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select>
    </div>
    {cat && <div className="mb-6 flex flex-wrap gap-2">{['', ...cat.subs].map((s) => <button key={s} onClick={() => set('sub', s)} className={`rounded-full px-4 py-2 text-xs ${sub === s ? 'bg-leaf text-white' : 'bg-mist'}`}>{s || 'Tất cả'}</button>)}</div>}
    <p className="mb-4 text-sm text-ink/55">{list.length} sản phẩm</p>
    {list.length ? <Grid products={list.slice(0, limit)} /> : <Empty title="Không tìm thấy sản phẩm">Thử đổi từ khoá hoặc bộ lọc.</Empty>}
    {limit < list.length && <div className="mt-8 text-center"><button className="btn-outline" onClick={() => setLimit(limit + PAGE)}>Xem thêm</button></div>}
  </Page>)
}
