import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useData } from '../lib/data'
import { useAuth } from '../lib/auth'
import { db, live, run, flushEmails } from '../lib/supabase'
import { useStore } from '../lib/store'
import { validateOrder } from '../lib/validate'
import { PROVINCES } from '../config'
import { Page, Empty } from '../components/ui'
import { Summary } from './Cart'

export default function Checkout() {
  const { items, coupon, couponError, clearCart } = useStore()
  const { settings, reload } = useData()
  const { user, profile } = useAuth()
  const STORE = settings.contact
  const nav = useNavigate()
  const requestId = useRef(crypto.randomUUID())
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const saved = profile?.addresses ?? []
  const [f, setF] = useState(() => ({ invoice: false, payment: 'cod', name: profile?.full_name ?? '', phone: profile?.phone ?? '', email: user?.email ?? '', ...saved[0] }))
  const [errors, setErrors] = useState({})
  const [ok, setOk] = useState(false)
  const set = (k, v) => { setF((s) => ({ ...s, [k]: v })); setOk(false) }
  const submit = async (e) => {
    e.preventDefault()
    const err = validateOrder(f); setErrors(err); setOk(!Object.keys(err).length)
    const first = Object.keys(err)[0]; if (first) document.getElementById(first)?.focus()
    if (first || !live || busy) return
    setBusy(true); setFailure('')
    try {
      const order = await run(db.rpc('place_order', { payload: {
        request_id: requestId.current, name: f.name, phone: f.phone, email: f.email, province: f.province, ward: f.ward, address: f.address, note: f.note, payment: f.payment,
        coupon: couponError ? '' : coupon, items: items.map((i) => ({ id: i.product.id, qty: i.qty })),
        invoice: f.invoice ? { company: f.company, tax_id: f.taxId, address: f.invoiceAddress, email: f.invoiceEmail } : null,
      } }))
      try { sessionStorage.setItem('bs_order', JSON.stringify(order)) } catch { /* vẫn chuyển trang qua state */ }
      flushEmails(); reload()
      nav('/dat-hang-thanh-cong', { state: order }); clearCart()
    } catch (ex) { setFailure(ex.message); reload() } finally { setBusy(false) }
  }
  // Hàm thường (không phải component) để ô nhập không mất focus khi gõ
  const field = (k, label, props = {}) => (<label className={`block text-sm ${props.wide ? 'sm:col-span-2' : ''}`}><span className="mb-1 block font-medium">{label}</span>
    <input id={k} className="field" type={props.type ?? 'text'} autoComplete={props.auto} value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} />{errors[k] && <span className="mt-1 block text-xs text-red-700">{errors[k]}</span>}</label>)
  const radio = (name, value, current, label, onChange) => (<label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${current === value ? 'border-leaf bg-soft' : 'border-mist'}`}><input type="radio" name={name} checked={current === value} onChange={() => onChange(value)} className="accent-leaf" />{label}</label>)

  if (!items.length) return <Page title="Thanh toán"><Empty title="Chưa có sản phẩm để đặt"><Link className="btn-primary" to="/cua-hang">Đến cửa hàng</Link></Empty></Page>
  return (<Page title="Thanh toán" intro="Không cần tài khoản để mua hàng.">
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <form id="checkout" noValidate onSubmit={submit} className="space-y-6">
        <fieldset className="card grid gap-4 p-5 sm:grid-cols-2"><legend className="px-1 font-display font-bold">Thông tin nhận hàng</legend>
          {field('name', 'Họ và tên *', { auto: 'name' })}{field('phone', 'Số điện thoại *', { type: 'tel', auto: 'tel' })}{field('email', 'Email *', { type: 'email', auto: 'email', wide: true })}
          <label className="block text-sm"><span className="mb-1 block font-medium">Tỉnh / Thành phố *</span><select id="province" className="field" value={f.province ?? ''} onChange={(e) => set('province', e.target.value)}><option value="">Chọn…</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select>{errors.province && <span className="mt-1 block text-xs text-red-700">{errors.province}</span>}</label>
          {field('ward', 'Phường / Xã *')}{field('address', 'Địa chỉ chi tiết *', { auto: 'street-address', wide: true })}
          <label className="text-sm sm:col-span-2"><span className="mb-1 block font-medium">Ghi chú đơn hàng</span><textarea className="field" rows="3" value={f.note ?? ''} onChange={(e) => set('note', e.target.value)} /></label>
        </fieldset>
        <fieldset className="card grid gap-3 p-5 sm:grid-cols-2"><legend className="px-1 font-display font-bold">Bạn có cần xuất hóa đơn không?</legend>
          {radio('invoice', false, f.invoice, 'Không cần xuất hóa đơn', (v) => set('invoice', v))}{radio('invoice', true, f.invoice, 'Tôi cần xuất hóa đơn', (v) => set('invoice', v))}
          {f.invoice && <>{field('company', 'Tên công ty / tổ chức *', { wide: true })}{field('taxId', 'Mã số thuế *')}{field('invoiceEmail', 'Email nhận hóa đơn *', { type: 'email' })}{field('invoiceAddress', 'Địa chỉ xuất hóa đơn *', { wide: true })}</>}
        </fieldset>
        <fieldset className="card space-y-3 p-5"><legend className="px-1 font-display font-bold">Phương thức thanh toán</legend>
          {radio('payment', 'cod', f.payment, 'Thanh toán khi nhận hàng (COD)', (v) => set('payment', v))}{radio('payment', 'bank', f.payment, 'Chuyển khoản ngân hàng / VietQR', (v) => set('payment', v))}
          {f.payment === 'bank' && <p className="notice">Số tài khoản, mã VietQR, số tiền và nội dung chuyển khoản theo mã đơn sẽ hiện ngay sau khi đặt đơn.</p>}
        </fieldset>
      </form>
      <Summary>
        <ul className="space-y-1 text-xs text-ink/60">{items.map((i) => <li key={i.product.id}>{i.qty} × {i.product.name}</li>)}</ul>
        <button form="checkout" className="btn-primary w-full" disabled={busy}>{busy ? 'Đang đặt hàng…' : live ? 'Đặt hàng' : 'Kiểm tra thông tin'}</button>
        {failure && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{failure}</p>}
        {ok && !live && <p className="notice" role="status">Thông tin hợp lệ. Đây là bản xem thử: <b>chưa có đơn hàng nào được tạo</b>. Để đặt ngay, vui lòng gọi <a className="underline" href={`tel:${STORE.phone}`}>{STORE.phone}</a>.</p>}
      </Summary>
    </div>
  </Page>)
}
