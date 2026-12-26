import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useData } from '../lib/data'
import { Page } from '../components/ui'
import { Social } from '../components/Layout'
import Art from '../components/Art'

const Lines = ({ text }) => String(text).split('\n').filter(Boolean).map((t, i) => <p key={i} className="mb-4 text-ink/75">{t}</p>)

export function About() {
  const { content } = useData()
  return <Page title="Giới thiệu" intro="Grow Your Own Little World." narrow>
    <div className="mb-6 rounded-3xl bg-soft"><Art type="terrarium" label="Vườn mini" className="mx-auto h-64" /></div><Lines text={content.about.text} />
  </Page>
}

export function Contact() {
  const { settings } = useData()
  const STORE = { name: 'BOTANICAL STORE', ...settings.contact }
  const [f, setF] = useState({ name: '', message: '' })
  const send = (e) => { e.preventDefault(); location.href = `mailto:${STORE.email}?subject=${encodeURIComponent('Liên hệ từ ' + f.name)}&body=${encodeURIComponent(f.message)}` }
  return <Page title="Liên hệ" intro="Chúng tôi sẵn sàng tư vấn cho bạn.">
    <div className="grid gap-8 lg:grid-cols-2">
      <dl className="space-y-4 text-sm"><div><dt className="font-bold">Cửa hàng</dt><dd>{STORE.name}</dd></div>
        <div><dt className="font-bold">Điện thoại</dt><dd><a className="text-leaf underline" href={`tel:${STORE.phone}`}>{STORE.phone}</a></dd></div>
        <div><dt className="font-bold">Email</dt><dd><a className="break-all text-leaf underline" href={`mailto:${STORE.email}`}>{STORE.email}</a></dd></div>
        <div><dt className="font-bold">Giờ làm việc</dt><dd>{STORE.hours || 'Đang cập nhật'}</dd></div>
        {STORE.address && <div><dt className="font-bold">Địa chỉ</dt><dd>{STORE.address}</dd></div>}
        <Social /></dl>
      <form onSubmit={send} className="card space-y-4 p-6">
        <input required className="field" aria-label="Họ tên" placeholder="Họ tên" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <textarea required className="field" rows="5" aria-label="Nội dung" placeholder="Nội dung" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
        <button className="btn-primary">Soạn email gửi shop</button>
        <p className="text-xs text-ink/55">Nút này mở ứng dụng email trên máy bạn với nội dung đã điền.</p>
      </form>
    </div>
  </Page>
}

export function Blog() {
  const { articles } = useData().content
  return <Page title="Cẩm nang chăm cây">{!articles.length && <p>Chưa có bài viết.</p>}<div className="grid gap-5 sm:grid-cols-3">{articles.map((a) => <Link key={a.slug} to={`/cam-nang/${a.slug}`} className="card overflow-hidden hover:shadow-lg"><div className="bg-paper"><Art type={a.art} label="" className="mx-auto h-44" /></div><div className="p-4"><h2 className="font-bold">{a.title}</h2><p className="text-sm text-ink/60">{a.excerpt}</p></div></Link>)}</div></Page>
}

export function Article() {
  const { slug } = useParams()
  const a = useData().content.articles.find((x) => x.slug === slug)
  if (!a) return <NotFound />
  return <Page title={a.title} intro={a.excerpt} narrow>{a.body.map((t, i) => <p key={i} className="mb-4 text-ink/75">{t}</p>)}<Link to="/cam-nang" className="text-leaf underline">Về cẩm nang</Link></Page>
}

const Policy = ({ title, k }) => { const { content } = useData(); return <Page title={title} narrow><Lines text={content[k].text} /></Page> }
export const Privacy = () => <Policy title="Chính sách bảo mật" k="privacy" />
export const Terms = () => <Policy title="Điều khoản sử dụng" k="terms" />
export const Shipping = () => <Policy title="Giao hàng & đổi trả" k="shipping" />
export const NotFound = () => <Page title="Không tìm thấy trang"><Link className="btn-primary" to="/">Về trang chủ</Link></Page>
