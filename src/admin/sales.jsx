import { useState } from 'react'
import { db, run, flushEmails } from '../lib/supabase'
import { vnd } from '../lib/store'
import OrderView, { STATUS, PAY, METHOD, INVOICE, date } from '../components/Order'
import { useRows, Title, Msg, Table, Act, Form, Bars, csv } from './kit'

const SELECT = '*, order_items(*), payments(*), invoice_information(*)'
export const flat = (o) => ({ ...o, items: o.order_items, address: [o.address, o.ward, o.province].join(', '), payment: [o.payments].flat()[0] ?? {}, invoice: [o.invoice_information].flat()[0] ?? null, payment_status: [o.payments].flat()[0]?.status })
const useOrders = () => { const r = useRows(() => db.from('orders').select(SELECT).order('created_at', { ascending: false }).limit(1000)); return { ...r, rows: r.rows.map(flat) } }
const NEXT = { pending: ['confirmed', 'preparing', 'shipping', 'delivered', 'cancelled'], confirmed: ['preparing', 'shipping', 'delivered', 'cancelled'], preparing: ['shipping', 'delivered', 'cancelled'], shipping: ['delivered', 'cancelled', 'returned'], delivered: ['returned'], cancelled: [], returned: [] }
const day = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })

function Detail({ o, done, close }) {
  const [msg, setMsg] = useState('')
  const act = async (fn, ok) => { setMsg(''); try { await run(fn()); flushEmails(); await done(); setMsg(ok) } catch (e) { setMsg(e.message) } }
  return <div className="mb-6"><Msg>{msg}</Msg>
    <div className="mb-3 flex flex-wrap items-center gap-2">{NEXT[o.status].map((s) => <button key={s} className="btn-outline" onClick={() => { if ((s === 'cancelled' || s === 'returned') && !confirm(`${STATUS[s]} đơn ${o.code}? Tồn kho sẽ được hoàn lại.`)) return; act(() => db.rpc('admin_set_order_status', { p_order: o.id, p_status: s }), 'Đã cập nhật trạng thái') }}>{s === 'cancelled' ? 'Huỷ đơn' : STATUS[s]}</button>)}
      {o.payment_status !== 'paid' && <button className="btn-primary" onClick={() => confirm(`Xác nhận đã nhận ${vnd(o.total)} cho đơn ${o.code}?`) && act(() => db.rpc('admin_set_payment', { p_order: o.id, p_status: 'paid' }), 'Đã xác nhận thanh toán')}>Xác nhận đã thanh toán</button>}
      {o.payment_status === 'paid' && <button className="btn-outline" onClick={() => confirm('Ghi nhận đã hoàn tiền?') && act(() => db.rpc('admin_set_payment', { p_order: o.id, p_status: 'refunded' }), 'Đã ghi nhận hoàn tiền')}>Đã hoàn tiền</button>}
      <button className="btn-outline" onClick={close}>Đóng</button></div>
    <OrderView order={o} />
    <p className="my-2 text-sm">Ghi chú của khách: {o.note || '—'}</p>
    <Form fields={[['admin_note', 'Ghi chú nội bộ', 'textarea']]} initial={{ admin_note: o.admin_note }} onSave={async (f) => { await run(db.from('orders').update({ admin_note: f.admin_note }).eq('id', o.id)); await done() }} />
  </div>
}

export function Orders() {
  const { rows, error, reload } = useOrders()
  const [f, setF] = useState({ q: '', status: '', method: '', from: '', to: '' }), [open, setOpen] = useState(null)
  const list = rows.filter((o) => `${o.code} ${o.name} ${o.phone} ${o.email}`.toLowerCase().includes(f.q.toLowerCase()) && (!f.status || o.status === f.status) && (!f.method || o.payment_method === f.method) && (!f.from || day(o.created_at) >= f.from) && (!f.to || day(o.created_at) <= f.to))
  const cur = rows.find((o) => o.id === open)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return <><Title action={<button className="btn-outline" onClick={reload}>Làm mới</button>}>Đơn hàng</Title><Msg>{error}</Msg>
    {cur && <Detail key={cur.id} o={cur} done={reload} close={() => setOpen(null)} />}
    <div className="mb-4 grid gap-3 sm:grid-cols-5"><input className="field" placeholder="Mã đơn / khách hàng" value={f.q} onChange={set('q')} />
      <select className="field" aria-label="Trạng thái" value={f.status} onChange={set('status')}><option value="">Mọi trạng thái</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <select className="field" aria-label="Thanh toán" value={f.method} onChange={set('method')}><option value="">Mọi phương thức</option>{Object.entries(METHOD).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <input type="date" className="field" aria-label="Từ ngày" value={f.from} onChange={set('from')} /><input type="date" className="field" aria-label="Đến ngày" value={f.to} onChange={set('to')} /></div>
    <Table heads={['Mã đơn', 'Ngày', 'Khách', 'Tổng', 'Thanh toán', 'Trạng thái', '']} rows={list.map((o) => ({ key: o.id, cells: [<b>{o.code}</b>, date(o.created_at), <>{o.name}<br /><small>{o.phone}</small></>, vnd(o.total), <>{METHOD[o.payment_method]}<br /><small>{PAY[o.payment_status]}</small></>, STATUS[o.status], <Act onClick={() => { setOpen(o.id); scrollTo(0, 0) }}>Chi tiết</Act>] }))} /></>
}

export function Payments() {
  const { rows, error, reload } = useOrders()
  const [msg, setMsg] = useState('')
  const confirmPaid = async (o) => { if (!confirm(`Đã đối chiếu và nhận đủ ${vnd(o.total)} (${o.code})?`)) return; try { await run(db.rpc('admin_set_payment', { p_order: o.id, p_status: 'paid' })); flushEmails(); reload() } catch (e) { setMsg(e.message) } }
  return <><Title>Thanh toán</Title><Msg>{error || msg}</Msg>
    <Table heads={['Mã đơn', 'Phương thức', 'Số tiền', 'Trạng thái', 'Xác nhận lúc', '']} rows={rows.map((o) => ({ key: o.id, cells: [o.code, METHOD[o.payment_method], vnd(o.payment.amount), PAY[o.payment_status], o.payment.confirmed_at ? date(o.payment.confirmed_at) : '—', o.payment_status === 'pending' && !['cancelled', 'returned'].includes(o.status) && <Act onClick={() => confirmPaid(o)}>Xác nhận đã nhận tiền</Act>] }))} /></>
}

export function Invoices() {
  const { rows, error, reload } = useOrders()
  const [edit, setEdit] = useState(null), [all, setAll] = useState(false)
  const list = rows.filter((o) => all || o.invoice)
  const fields = [['company', 'Tên công ty / tổ chức'], ['tax_id', 'Mã số thuế'], ['address', 'Địa chỉ xuất hóa đơn'], ['email', 'Email nhận', 'email'], ['status', 'Trạng thái (chỉ chọn "Đã phát hành" khi hóa đơn thật đã xuất)', 'select', Object.entries(INVOICE)], ['note', 'Ghi chú', 'textarea']]
  const save = async (f) => { const { company, tax_id, address, email, status, note } = f; await run(db.from('invoice_information').update({ company, tax_id, address, email, status, note }).eq('id', edit.id)); await reload() }
  return <><Title action={<label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-leaf" checked={all} onChange={(e) => setAll(e.target.checked)} />Hiện cả đơn không yêu cầu</label>}>Hóa đơn</Title><Msg>{error}</Msg>
    {edit && <Form key={edit.id} fields={fields} initial={edit} onSave={save} onCancel={() => setEdit(null)} />}
    <Table heads={['Mã đơn', 'Công ty', 'MST', 'Địa chỉ / Email', 'Trạng thái', '']} rows={list.map((o) => ({ key: o.id, cells: [o.code, o.invoice?.company ?? '—', o.invoice?.tax_id ?? '—', o.invoice ? <>{o.invoice.address}<br /><small>{o.invoice.email}</small></> : '—', o.invoice ? INVOICE[o.invoice.status] : 'Không yêu cầu', o.invoice && <Act onClick={() => setEdit(o.invoice)}>Xử lý</Act>] }))} /></>
}

export function Customers() {
  const { rows, error } = useRows(() => db.from('customer_stats').select('*').order('created_at', { ascending: false }))
  const orders = useOrders()
  const [q, setQ] = useState(''), [open, setOpen] = useState(null)
  const cur = rows.find((c) => c.id === open)
  return <><Title>Khách hàng</Title><Msg>{error}</Msg>
    {cur && <div className="card mb-5 p-5 text-sm"><b>Lịch sử mua của {cur.name}</b>{orders.rows.filter((o) => o.customer_id === cur.id).map((o) => <p key={o.id}>{o.code} · {date(o.created_at)} · {STATUS[o.status]} · {vnd(o.total)} · {o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p>)}<Act onClick={() => setOpen(null)}>Đóng</Act></div>}
    <input className="field mb-4 max-w-sm" placeholder="Tìm tên, SĐT, email" value={q} onChange={(e) => setQ(e.target.value)} />
    <Table heads={['Họ tên', 'Liên hệ', 'Địa chỉ', 'Loại', 'Số đơn', 'Tổng mua', '']} rows={rows.filter((c) => `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(q.toLowerCase())).map((c) => ({ key: c.id, cells: [c.name, <>{c.phone}<br /><small>{c.email}</small></>, c.address, c.user_id ? 'Có tài khoản' : 'Khách vãng lai', c.order_count, vnd(c.total_spent), <Act onClick={() => setOpen(c.id)}>Lịch sử</Act>] }))} /></>
}

function useStats(from, to) {
  return useRows(() => db.rpc('admin_stats', from && to ? { p_from: from, p_to: to } : {}), [from, to])
}
const named = (list) => list?.map((d) => ({ ...d, label: STATUS[d.label] ?? d.label }))

export function Dashboard() {
  const r = useStats(), s = Array.isArray(r.rows) ? null : r.rows
  if (!s) return <><Title>Tổng quan</Title><Msg>{r.error || 'Đang tải…'}</Msg></>
  return <><Title action={<button className="btn-outline" onClick={r.reload}>Làm mới</button>}>Tổng quan</Title>
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{[['Doanh thu', vnd(s.revenue)], ['Tổng đơn', s.orders], ['Chờ xác nhận', s.pending], ['Đã giao', s.completed], ['Khách hàng', s.customers], ['Sản phẩm', s.products], ['Sắp hết hàng', s.low_stock.length], ['Bán chạy nhất', s.top[0]?.label ?? '—']].map(([k, v]) => <div key={k} className="card p-4 shadow-sm"><p className="text-xs text-ink/55">{k}</p><p className="mt-1 font-display text-xl font-extrabold text-leaf">{v}</p></div>)}</div>
    <p className="mb-3 text-xs text-ink/55">Doanh thu tính đơn đã giao hoặc đã thanh toán, không gồm đơn huỷ / trả.</p>
    <div className="grid gap-4 lg:grid-cols-2"><Bars title="Doanh thu theo ngày (30 ngày)" data={[...s.daily].reverse()} format={vnd} /><Bars title="Doanh thu theo tháng" data={s.monthly} format={vnd} /><Bars title="Đơn theo trạng thái" data={named(s.status)} /><Bars title="Sản phẩm bán nhiều" data={s.top} />
      <Bars title="Tồn kho thấp" data={s.low_stock.map((p) => ({ label: p.name, value: p.stock }))} /></div></>
}

export function Reports() {
  const today = day(new Date())
  const [from, setFrom] = useState(day(Date.now() - 29 * 864e5)), [to, setTo] = useState(today)
  const r = useStats(from, to), s = Array.isArray(r.rows) ? null : r.rows
  const orders = useOrders()
  const list = orders.rows.filter((o) => day(o.created_at) >= from && day(o.created_at) <= to)
  const download = () => csv(`don-hang_${from}_${to}.csv`, [['Mã đơn', 'Ngày', 'Khách', 'SĐT', 'Email', 'Địa chỉ', 'Trạng thái', 'Phương thức', 'Thanh toán', 'Tạm tính', 'Giảm', 'Phí giao', 'Tổng'], ...list.map((o) => [o.code, date(o.created_at), o.name, o.phone, o.email, o.address, STATUS[o.status], METHOD[o.payment_method], PAY[o.payment_status], o.subtotal, o.discount, o.shipping_fee, o.total])])
  return <><Title action={<button className="btn-primary" onClick={download} disabled={!list.length}>Tải CSV ({list.length} đơn)</button>}>Báo cáo</Title><Msg>{r.error}</Msg>
    <div className="mb-4 flex flex-wrap gap-3"><input type="date" className="field w-44" aria-label="Từ" value={from} onChange={(e) => setFrom(e.target.value)} /><input type="date" className="field w-44" aria-label="Đến" value={to} onChange={(e) => setTo(e.target.value)} /></div>
    {s && <div className="grid gap-4 lg:grid-cols-2"><Bars title="Doanh thu theo ngày" data={s.daily} format={vnd} /><Bars title="Sản phẩm bán nhiều" data={s.top} /><Bars title="Trạng thái đơn" data={named(s.status)} /></div>}</>
}
