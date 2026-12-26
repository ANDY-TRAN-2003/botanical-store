import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Search, Heart, User, ShoppingBag, Menu, X, Phone, Mail, Leaf } from 'lucide-react'
import { useStore } from '../lib/store'
import { useData } from '../lib/data'
import { useAuth } from '../lib/auth'
import { live } from '../lib/supabase'

const NAV = [['/', 'Trang chủ'], ['/cua-hang', 'Cửa hàng'], ['/danh-muc/plants', 'Cây cảnh'], ['/danh-muc/seeds', 'Hạt giống'], ['/danh-muc/kits', 'DIY Kits'], ['/danh-muc/accessories', 'Phụ kiện'], ['/gioi-thieu', 'Giới thiệu'], ['/cam-nang', 'Cẩm nang'], ['/lien-he', 'Liên hệ']]

const Logo = () => {
  const { logo } = useData().settings.branding
  if (logo) return <Link to="/" className="shrink-0"><img src={logo} alt="BOTANICAL STORE" className="h-10 max-w-44 object-contain" /></Link>
  return (<Link to="/" className="flex shrink-0 items-center gap-2 font-display text-base font-extrabold text-forest sm:text-lg"><span className="grid size-9 place-items-center rounded-full bg-leaf text-white"><Leaf size={18} /></span><span className="leading-none">BOTANICAL<span className="block text-[10px] font-semibold tracking-[.45em] text-olive">STORE</span></span></Link>)
}

export const Social = () => {
  const { social } = useData().settings
  return (<ul className="flex flex-wrap gap-2">{Object.entries(social).map(([k, url]) => (<li key={k}>{/^https?:\/\//i.test(url)
    ? <a href={url} target="_blank" rel="noreferrer" className="btn-outline capitalize">{k}</a>
    : <span className="inline-flex rounded-full bg-mist px-4 py-2 text-xs capitalize text-ink/50">{k}: chưa cập nhật</span>}</li>))}</ul>)
}

export default function Layout() {
  const { count, wishlist } = useStore()
  const { categories: CATEGORIES, settings, content, reload } = useData()
  const { isAdmin } = useAuth()
  const STORE = settings.contact
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => { setMenu(false); setSearch(false); scrollTo(0, 0); reload() }, [pathname])
  const icon = 'relative grid size-10 place-items-center rounded-full hover:bg-soft sm:size-11'
  const Badge = ({ n }) => n > 0 && <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-leaf px-1 text-[11px] font-bold text-white">{n}</span>
  const link = ({ isActive }) => `whitespace-nowrap rounded-full px-3 py-2 text-sm ${isActive ? 'bg-soft font-semibold text-leaf' : 'hover:text-leaf'}`
  return (<>
    <header className="sticky top-0 z-40 border-b border-mist bg-white/95 backdrop-blur">
      <div className="wrap flex h-18 items-center gap-2">
        <button className={`${icon} -ml-2 xl:hidden`} aria-label="Mở menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        <Logo />
        <nav className="mx-auto hidden xl:flex">{NAV.map(([to, t]) => <NavLink key={to} to={to} end className={link}>{t}</NavLink>)}</nav>
        <div className="ml-auto flex xl:ml-0">
          <button className={icon} aria-label="Tìm kiếm" onClick={() => setSearch(!search)}><Search size={20} /></button>
          <Link className={`${icon} max-[379px]:hidden`} to="/yeu-thich" aria-label="Yêu thích"><Heart size={20} /><Badge n={wishlist.length} /></Link>
          <Link className={icon} to="/tai-khoan" aria-label="Tài khoản"><User size={20} /></Link>
          <Link className={icon} to="/gio-hang" aria-label={`Giỏ hàng, ${count} sản phẩm`} data-testid="cart"><ShoppingBag size={20} /><Badge n={count} /></Link>
        </div>
      </div>
      {search && <form className="wrap flex gap-2 pb-3" onSubmit={(e) => { e.preventDefault(); setSearch(false); nav(`/cua-hang?q=${encodeURIComponent(q)}`) }}>
        <input autoFocus className="field" placeholder="Tìm cây, hạt giống, dụng cụ…" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn-primary">Tìm</button></form>}
      {/* Menu đẩy nội dung xuống, không che trang */}
      {menu && <nav className="wrap grid max-h-[70vh] gap-1 overflow-y-auto pb-4 xl:hidden">{[...NAV, ['/yeu-thich', 'Yêu thích'], ['/tra-cuu', 'Tra cứu đơn hàng']].map(([to, t]) => <NavLink key={to} to={to} end className={link}>{t}</NavLink>)}</nav>}
    </header>
    <main className="min-h-[60vh]"><Outlet /></main>
    <footer className="mt-16 border-t border-mist bg-paper py-12 text-sm">
      <div className="wrap grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div><Logo /><p className="mt-4 text-ink/65">{content.footer.text}</p></div>
        <div><h3 className="mb-3 font-bold">Danh mục</h3>{CATEGORIES.map((c) => <Link key={c.slug} to={`/danh-muc/${c.slug}`} className="block py-1 hover:text-leaf">{c.name}</Link>)}</div>
        <div><h3 className="mb-3 font-bold">Hỗ trợ</h3>{[['/tra-cuu','Tra cứu đơn hàng'],['/giao-hang-doi-tra','Giao hàng & đổi trả'],['/bao-mat','Chính sách bảo mật'],['/dieu-khoan','Điều khoản sử dụng']].map(([to,t]) => <Link key={to} to={to} className="block py-1 hover:text-leaf">{t}</Link>)}</div>
        <div><h3 className="mb-3 font-bold">Liên hệ</h3>
          <a className="flex items-center gap-2 py-1 hover:text-leaf" href={`tel:${STORE.phone}`}><Phone size={15} />{STORE.phone}</a>
          <a className="flex items-center gap-2 break-all py-1 hover:text-leaf" href={`mailto:${STORE.email}`}><Mail size={15} className="shrink-0" />{STORE.email}</a>
          <div className="mt-3"><Social /></div></div>
      </div>
      {!live && <p className="wrap mt-10 text-xs text-ink/50">Bản xem thử chưa kết nối máy chủ: sản phẩm, giá và tồn kho là dữ liệu mẫu; hình là minh hoạ.</p>}
      {isAdmin && <p className="wrap mt-6"><Link className="btn-outline" to="/quan-tri">Vào trang quản trị</Link></p>}
    </footer>
  </>)
}
