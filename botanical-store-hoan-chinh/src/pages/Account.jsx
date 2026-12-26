import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useStore } from '../lib/store'
import { useData } from '../lib/data'
import { useAuth } from '../lib/auth'
import { db, live, run } from '../lib/supabase'
import { Page, Grid, Empty } from '../components/ui'
import OrderView, { STATUS, date } from '../components/Order'
import { vnd } from '../lib/store'
import { PROVINCES } from '../config'

export function Wishlist() {
  const { wishlist } = useStore()
  const { findProduct } = useData()
  const list = wishlist.map(findProduct).filter(Boolean)
  return <Page title="Sản phẩm yêu thích">{list.length ? <Grid products={list} /> : <Empty title="Chưa có sản phẩm yêu thích"><Link className="btn-primary" to="/cua-hang">Khám phá sản phẩm</Link></Empty>}</Page>
}

const Offline = ({ title }) => <Page title={title} narrow><p className="notice">Chức năng này hoạt động khi website được kết nối máy chủ (xem hướng dẫn cài đặt). Bạn vẫn xem sản phẩm và dùng giỏ hàng được.</p></Page>

// Form đơn giản: fields = [name, label, type]
function AuthForm({ fields, action, onSubmit, children }) {
  const [f, setF] = useState({}), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const submit = async (e) => { e.preventDefault(); setBusy(true); setMsg(''); try { setMsg((await onSubmit(f)) ?? '') } catch (x) { setMsg(x.message) } setBusy(false) }
  return <><form onSubmit={submit} className="card space-y-4 p-6">{fields.map(([k, label, type = 'text']) => <label key={k} className="block text-sm font-medium">{label}<input required type={type} minLength={type === 'password' ? 8 : undefined} className="field mt-1" value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}<button className="btn-primary w-full" disabled={busy}>{action}</button>{msg && <p className="notice" role="status">{msg}</p>}</form>
    <div className="mt-4 flex flex-wrap gap-4 text-sm text-leaf">{children}</div></>
}
const auth = async (p) => { const { data, error } = await p; if (error) throw new Error(error.message); return data }

export function Register() {
  const { user } = useAuth()
  if (!live) return <Offline title="Đăng ký" />
  return <Page title="Đăng ký" intro="Không bắt buộc. Tài khoản giúp lưu địa chỉ và xem lịch sử đơn." narrow>{user ? <Link className="btn-primary" to="/tai-khoan">Vào tài khoản</Link> :
    <AuthForm action="Đăng ký" fields={[['name', 'Họ và tên'], ['email', 'Email', 'email'], ['password', 'Mật khẩu (từ 8 ký tự)', 'password']]} onSubmit={async (f) => {
      const d = await auth(db.auth.signUp({ email: f.email, password: f.password, options: { data: { full_name: f.name }, emailRedirectTo: location.origin + '/tai-khoan' } }))
      return d.session ? '' : 'Hãy mở email để xác nhận tài khoản.'
    }}><Link to="/tai-khoan">Đã có tài khoản? Đăng nhập</Link></AuthForm>}</Page>
}

function Profile() {
  const { user, profile, reload, isAdmin } = useAuth()
  const [p, setP] = useState({ full_name: profile?.full_name ?? '', phone: profile?.phone ?? '', addresses: profile?.addresses ?? [] })
  const [orders, setOrders] = useState([]), [open, setOpen] = useState(null), [msg, setMsg] = useState(''), [a, setA] = useState({})
  useEffect(() => { run(db.from('orders').select('*, order_items(*), payments(*), invoice_information(*)').eq('user_id', user.id).order('created_at', { ascending: false })).then(setOrders).catch((e) => setMsg(e.message)) }, [user.id])
  const save = async (next) => { setP(next); try { await run(db.from('profiles').update(next).eq('id', user.id)); setMsg('Đã lưu'); reload() } catch (e) { setMsg(e.message) } }
  const view = (o) => ({ ...o, address: [o.address, o.ward, o.province].join(', '), items: o.order_items, payment_status: [o.payments].flat()[0]?.status, invoice: [o.invoice_information].flat()[0] })
  const input = (obj, set, k, label) => <input className="field" aria-label={label} placeholder={label} value={obj[k] ?? ''} onChange={(e) => set({ ...obj, [k]: e.target.value })} />
  return <Page title="Tài khoản của tôi" intro={user.email}>
    <div className="mb-6 flex flex-wrap gap-3">{isAdmin && <Link className="btn-primary" to="/quan-tri">Trang quản trị</Link>}<Link className="btn-outline" to="/yeu-thich">Yêu thích</Link><button className="btn-outline" onClick={() => db.auth.signOut()}>Đăng xuất</button></div>
    {msg && <p className="notice mb-4" role="status">{msg}</p>}
    <div className="grid gap-6 lg:grid-cols-2">
      <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); save(p) }}><h2 className="font-bold">Hồ sơ</h2>{input(p, setP, 'full_name', 'Họ và tên')}{input(p, setP, 'phone', 'Số điện thoại')}<button className="btn-primary">Lưu hồ sơ</button></form>
      <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); save({ ...p, addresses: [...p.addresses, a] }); setA({}) }}><h2 className="font-bold">Địa chỉ đã lưu</h2>
        {p.addresses.map((x, i) => <p key={i} className="flex justify-between gap-2 text-sm"><span>{x.address}, {x.ward}, {x.province}</span><button type="button" className="text-red-700" onClick={() => save({ ...p, addresses: p.addresses.filter((_, k) => k !== i) })}>Xoá</button></p>)}
        <select required className="field" aria-label="Tỉnh" value={a.province ?? ''} onChange={(e) => setA({ ...a, province: e.target.value })}><option value="">Tỉnh / Thành phố</option>{PROVINCES.map((x) => <option key={x}>{x}</option>)}</select>{input(a, setA, 'ward', 'Phường / Xã')}{input(a, setA, 'address', 'Địa chỉ chi tiết')}<button className="btn-outline">Thêm địa chỉ</button></form>
    </div>
    <h2 className="mb-3 mt-10 text-xl font-extrabold">Lịch sử đơn hàng</h2>
    {!orders.length && <Empty title="Chưa có đơn hàng nào" />}
    <div className="space-y-3">{orders.map((o) => <div key={o.id}><button className="card flex w-full flex-wrap justify-between gap-2 p-4 text-sm" onClick={() => setOpen(open === o.id ? null : o.id)}><b>{o.code}</b><span>{date(o.created_at)}</span><span>{STATUS[o.status]}</span><span className="text-leaf">{vnd(o.total)}</span></button>{open === o.id && <div className="mt-2"><OrderView order={view(o)} /></div>}</div>)}</div>
  </Page>
}

export function Login() {
  const { ready, user, profile, recovery } = useAuth()
  const [forgot, setForgot] = useState(false)
  if (!live) return <Offline title="Tài khoản" />
  if (!ready) return <Page title="Tài khoản" />
  if (recovery) return <Page title="Đặt lại mật khẩu" narrow><AuthForm action="Lưu mật khẩu mới" fields={[['password', 'Mật khẩu mới', 'password']]} onSubmit={async (f) => { await auth(db.auth.updateUser({ password: f.password })); return 'Đã đổi mật khẩu.' }}><Link to="/">Về trang chủ</Link></AuthForm></Page>
  if (user) return <Profile key={profile?.id} />
  if (forgot) return <Page title="Quên mật khẩu" narrow><AuthForm action="Gửi liên kết đặt lại" fields={[['email', 'Email', 'email']]} onSubmit={async (f) => { await auth(db.auth.resetPasswordForEmail(f.email, { redirectTo: location.origin + '/tai-khoan' })); return 'Nếu email tồn tại, liên kết đặt lại đã được gửi.' }}><button onClick={() => setForgot(false)}>Quay lại đăng nhập</button></AuthForm></Page>
  return <Page title="Đăng nhập" narrow><AuthForm action="Đăng nhập" fields={[['email', 'Email', 'email'], ['password', 'Mật khẩu', 'password']]} onSubmit={async (f) => { await auth(db.auth.signInWithPassword(f)) }}>
    <button onClick={() => setForgot(true)}>Quên mật khẩu?</button><Link to="/dang-ky">Tạo tài khoản</Link><Link to="/cua-hang">Mua không cần tài khoản</Link></AuthForm></Page>
}

export function Tracking() {
  const [order, setOrder] = useState(null)
  if (!live) return <Offline title="Tra cứu đơn hàng" />
  return <Page title="Tra cứu đơn hàng" intro="Nhập mã đơn và số điện thoại hoặc email đã đặt." narrow>
    <AuthForm action="Tra cứu" fields={[['code', 'Mã đơn hàng'], ['contact', 'Số điện thoại hoặc email']]} onSubmit={async (f) => { setOrder(null); const o = await run(db.rpc('track_order', { p_code: f.code, p_contact: f.contact })); if (!o) return 'Không tìm thấy đơn khớp với thông tin đã nhập.'; setOrder(o) }} />
    {order && <div className="mt-6"><OrderView order={order} /></div>}
  </Page>
}

export function OrderSuccess() {
  const { state } = useLocation()
  let order = state
  try { order ??= JSON.parse(sessionStorage.getItem('bs_order')) } catch { /* không có đơn gần đây */ }
  return <Page title={order ? 'Đặt hàng thành công' : 'Xác nhận đơn hàng'} intro={order && 'Hãy lưu mã đơn để tra cứu.'} narrow>{order ? <><OrderView order={order} /><Link className="btn-primary mt-6" to="/cua-hang">Tiếp tục mua sắm</Link></> : <Empty title="Chưa có đơn hàng"><Link className="btn-primary" to="/cua-hang">Đến cửa hàng</Link></Empty>}</Page>
}
