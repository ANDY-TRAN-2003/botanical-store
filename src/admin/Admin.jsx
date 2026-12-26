import { useEffect, useState } from 'react'
import { Link, NavLink, Routes, Route, useLocation } from 'react-router-dom'
import * as I from 'lucide-react'
import { useAuth } from '../lib/auth'
import { db, live } from '../lib/supabase'
import { useSeo } from '../components/ui'
import { Login } from '../pages/Account'
import { Products, Categories, Inventory } from './catalog'
import { Dashboard, Orders, Customers, Payments, Invoices, Reports } from './sales'
import { Reviews, Coupons, Emails, Homepage, Content, Contact, SocialMedia, Settings } from './site'

const MENU = [['', 'Tổng quan', I.LayoutDashboard, Dashboard], ['san-pham', 'Sản phẩm', I.Sprout, Products], ['danh-muc', 'Danh mục', I.FolderTree, Categories], ['don-hang', 'Đơn hàng', I.ShoppingBag, Orders], ['khach-hang', 'Khách hàng', I.Users, Customers], ['kho', 'Kho hàng', I.Boxes, Inventory], ['thanh-toan', 'Thanh toán', I.Wallet, Payments], ['hoa-don', 'Hóa đơn', I.FileText, Invoices], ['danh-gia', 'Đánh giá', I.Star, Reviews], ['ma-giam-gia', 'Mã giảm giá', I.Ticket, Coupons], ['email', 'Email', I.Mail, Emails], ['trang-chu', 'Trang chủ', I.Home, Homepage], ['noi-dung', 'Nội dung', I.PenLine, Content], ['lien-he', 'Liên hệ', I.Phone, Contact], ['mang-xa-hoi', 'Mạng xã hội', I.Share2, SocialMedia], ['bao-cao', 'Báo cáo', I.BarChart3, Reports], ['cai-dat', 'Cài đặt', I.Settings, Settings]]

// Thông báo đơn chờ xác nhận, kiểm tra lại mỗi 30 giây
function usePending() {
  const [n, setN] = useState(0)
  const { pathname } = useLocation()
  useEffect(() => {
    const check = () => db.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending').then(({ count }) => setN(count ?? 0))
    check(); const t = setInterval(check, 30000); return () => clearInterval(t)
  }, [pathname])
  return n
}

function Shell() {
  const [menu, setMenu] = useState(false)
  const pending = usePending()
  const { pathname } = useLocation()
  useEffect(() => setMenu(false), [pathname])
  return <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[15rem_1fr]">
    <aside className="border-b border-mist bg-white lg:min-h-screen lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between p-4"><Link to="/" className="font-display font-extrabold text-forest">BOTANICAL · Admin</Link><button className="lg:hidden" aria-label="Menu quản trị" onClick={() => setMenu(!menu)}><I.Menu /></button></div>
      <nav className={`${menu ? 'grid' : 'hidden'} gap-1 px-3 pb-4 lg:grid`}>{MENU.map(([path, label, Icon]) => <NavLink key={path} end to={`/quan-tri${path && '/' + path}`} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${isActive ? 'bg-sage/35 font-semibold text-forest' : 'hover:bg-soft'}`}><Icon size={17} className="text-leaf" />{label}{path === 'don-hang' && pending > 0 && <span className="ml-auto rounded-full bg-leaf px-2 text-xs text-white">{pending}</span>}</NavLink>)}
        <button className="flex items-center gap-3 px-3 py-2.5 text-sm" onClick={() => db.auth.signOut()}><I.LogOut size={17} />Đăng xuất</button></nav>
    </aside>
    <main className="min-w-0 p-4 sm:p-6">
      {pending > 0 && <Link to="/quan-tri/don-hang" className="notice mb-4 block">🔔 Có {pending} đơn hàng đang chờ xác nhận</Link>}
      <Routes>{MENU.map(([path, , , Page]) => <Route key={path} path={path || '/'} element={<Page />} />)}</Routes>
    </main>
  </div>
}

export default function Admin() {
  useSeo('Quản trị')
  const { ready, user, isAdmin } = useAuth()
  if (!live) return <p className="p-10">Trang quản trị cần kết nối Supabase. <Link className="underline" to="/">Về trang chủ</Link></p>
  if (!ready) return <p className="p-10">Đang tải…</p>
  if (!user) return <Login />
  // Đây chỉ là ẩn giao diện; quyền thật được chặn bằng RLS trong database
  if (!isAdmin) return <div className="p-10"><p>Tài khoản này không có quyền quản trị.</p><Link className="underline" to="/">Về trang chủ</Link></div>
  return <Shell />
}
