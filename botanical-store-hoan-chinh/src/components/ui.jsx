import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Heart, ShoppingBag, Star, Minus, Plus, Leaf } from 'lucide-react'
import Art from './Art'
import { useStore, vnd } from '../lib/store'
import { useData } from '../lib/data'

export function useSeo(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | BOTANICAL STORE` : 'BOTANICAL STORE — Grow Your Own Little World.'
    if (description) document.querySelector('meta[name=description]')?.setAttribute('content', description)
  }, [title, description])
}

export const Page = ({ title, intro, children, narrow }) => {
  useSeo(title, intro)
  return (<div className={`wrap py-10 ${narrow ? '!max-w-3xl' : ''}`}><h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>{intro && <p className="mt-2 text-ink/65">{intro}</p>}<div className="mt-8">{children}</div></div>)
}

export const Empty = ({ title, children }) => (
  <div className="rounded-2xl bg-paper px-6 py-14 text-center"><Leaf className="mx-auto text-sage" size={34} /><p className="mt-3 font-display text-lg font-bold">{title}</p><div className="mt-4 flex flex-col items-center gap-3 text-sm text-ink/65">{children}</div></div>
)

export const Price = ({ p, className = '' }) => (
  <p className={`flex flex-wrap items-baseline gap-x-2 ${className}`}><span className="font-bold text-leaf">{vnd(p.salePrice ?? p.price)}</span>{p.salePrice && <s className="text-[.75em] text-ink/45">{vnd(p.price)}</s>}</p>
)

export const stockText = (n) => (n === 0 ? 'Hết hàng' : n <= 5 ? `Sắp hết (còn ${n})` : 'Còn hàng')
export function Rating({ id }) {
  const r = useData().rating(id)
  return <p className="flex items-center gap-1 text-xs text-ink/60"><Star size={13} className={r ? 'fill-amber-400 text-amber-400' : ''} />{r ? `${r.avg.toFixed(1)} (${r.n})` : 'Chưa có đánh giá'}</p>
}

export const Picture = ({ p, className = '' }) => p.images?.[0]
  ? <img src={p.images[0].url} alt={p.name} loading="lazy" className={`object-cover ${className}`} />
  : <Art type={p.art} label={p.name} className={className} />

export function WishButton({ id, className = '' }) {
  const { wishlist, toggleWish } = useStore()
  const on = wishlist.includes(id)
  return (<button onClick={() => toggleWish(id)} aria-pressed={on} aria-label={on ? 'Bỏ yêu thích' : 'Thêm yêu thích'} className={`grid size-11 place-items-center rounded-full bg-white shadow-sm ${className}`}><Heart size={18} className={on ? 'fill-leaf text-leaf' : 'text-forest'} /></button>)
}

export function QtyInput({ value, max, onChange }) {
  const b = 'grid size-11 place-items-center disabled:opacity-30'
  return (<div className="inline-flex items-center rounded-full border border-sage/50">
    <button type="button" className={b} aria-label="Giảm số lượng" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={15} /></button>
    <input aria-label="Số lượng" inputMode="numeric" className="w-10 text-center text-sm font-semibold" value={value} onChange={(e) => onChange(Math.min(max, Math.max(1, parseInt(e.target.value, 10) || 1)))} />
    <button type="button" className={b} aria-label="Tăng số lượng" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={15} /></button>
  </div>)
}

export function ProductCard({ p }) {
  const { add } = useStore()
  return (<article className="card group flex flex-col overflow-hidden transition hover:shadow-lg hover:shadow-forest/5">
    <div className="relative bg-paper">
      <Link to={`/san-pham/${p.slug}`} aria-label={p.name}><Picture p={p} className="aspect-square w-full transition group-hover:scale-105" /></Link>
      {p.salePrice && <span className="absolute left-2 top-2 rounded-full bg-leaf px-2.5 py-1 text-xs font-bold text-white">-{Math.round((1 - p.salePrice / p.price) * 100)}%</span>}
      <WishButton id={p.id} className="absolute right-2 top-2" />
    </div>
    <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
      <Link to={`/san-pham/${p.slug}`} className="font-display text-sm font-bold hover:text-leaf sm:text-base">{p.name}</Link>
      <Rating id={p.id} />
      <Price p={p} />
      <p className={`text-xs ${p.stock <= 5 ? 'text-amber-700' : 'text-olive'}`}>{stockText(p.stock)}</p>
      <button className="btn-outline mt-auto !px-3" disabled={!p.stock} onClick={() => add(p.id)}><ShoppingBag size={16} />{p.stock ? 'Thêm vào giỏ' : 'Hết hàng'}</button>
    </div>
  </article>)
}

export const Grid = ({ products }) => (<div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>)
