import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { useStore, vnd, priceOf } from '../lib/store'
import { Page, Empty, QtyInput, Picture } from '../components/ui'

export function Summary({ children }) {
  const { subtotal, discount, shipping, total, coupon, setCoupon, couponError } = useStore()
  const [code, setCode] = useState('')
  const apply = (e) => { e.preventDefault(); setCoupon(code.trim().toUpperCase()); setCode('') }
  const Row = ({ k, v }) => <div className="flex justify-between text-sm"><span className="text-ink/65">{k}</span><span>{v}</span></div>
  return (<aside className="card h-fit space-y-3 bg-paper p-5">
    <form onSubmit={apply} className="flex gap-2"><input className="field" aria-label="Mã giảm giá" placeholder="Mã giảm giá" value={code} onChange={(e) => setCode(e.target.value)} /><button className="btn-outline shrink-0 whitespace-nowrap">Áp dụng</button></form>
    {coupon && <p className={`text-xs ${couponError ? 'text-red-700' : 'text-leaf'}`}>{couponError || `Đã áp dụng ${coupon}`} <button className="underline" onClick={() => setCoupon('')}>Bỏ mã</button></p>}
    <Row k="Tạm tính" v={vnd(subtotal)} />{discount > 0 && <Row k="Giảm giá" v={'-' + vnd(discount)} />}<Row k="Phí giao hàng" v={shipping ? vnd(shipping) : 'Miễn phí'} />
    <div className="flex justify-between border-t border-sage/40 pt-3 font-display text-lg font-extrabold"><span>Tổng cộng</span><span className="text-leaf" data-testid="total">{vnd(total)}</span></div>
    {children}
  </aside>)
}

export default function Cart() {
  const { items, setQty } = useStore()
  return (<Page title="Giỏ hàng">{!items.length ? <Empty title="Giỏ hàng đang trống"><Link className="btn-primary" to="/cua-hang">Tiếp tục mua sắm</Link></Empty> :
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <ul className="space-y-3">{items.map(({ product: p, qty }) => (<li key={p.id} className="card flex gap-3 p-3">
        <Picture p={p} className="size-20 shrink-0 rounded-xl bg-paper sm:size-24" />
        <div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><Link to={`/san-pham/${p.slug}`} className="font-bold">{p.name}</Link><button aria-label={`Xoá ${p.name}`} className="grid size-9 shrink-0 place-items-center text-ink/50 hover:text-red-700" onClick={() => setQty(p.id, 0)}><Trash2 size={17} /></button></div>
          <p className="text-sm text-ink/60">{vnd(priceOf(p))} · kho còn {p.stock}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><QtyInput value={qty} max={p.stock} onChange={(n) => setQty(p.id, n)} /><strong className="text-leaf">{vnd(priceOf(p) * qty)}</strong></div></div></li>))}
        <li><Link className="btn-outline" to="/cua-hang">Tiếp tục mua sắm</Link></li></ul>
      <Summary><Link className="btn-primary w-full" to="/thanh-toan">Tiến hành đặt hàng</Link></Summary>
    </div>}</Page>)
}
