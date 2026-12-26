import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { useData } from '../lib/data'
import { useAuth } from '../lib/auth'
import { db, live, run } from '../lib/supabase'
import { Price, QtyInput, WishButton, Grid, Empty, Rating, Page, Picture, stockText, useSeo } from '../components/ui'
import { useStore } from '../lib/store'

function ReviewForm({ id }) {
  const { user, profile } = useAuth()
  const [f, setF] = useState({ rating: 5, comment: '' })
  const [msg, setMsg] = useState('')
  if (!user) return <p className="notice"><Link className="underline" to="/tai-khoan">Đăng nhập</Link> để gửi đánh giá.</p>
  const send = async (e) => {
    e.preventDefault()
    try { await run(db.from('reviews').insert({ product_id: id, author: (profile?.full_name || 'Khách hàng').slice(0, 60), ...f })); setMsg('Đã gửi. Đánh giá sẽ hiện sau khi shop duyệt.') }
    catch (err) { setMsg(err.message.includes('duplicate') ? 'Bạn đã đánh giá sản phẩm này.' : err.message) }
  }
  return <form onSubmit={send} className="card space-y-3 p-5"><select className="field" aria-label="Số sao" value={f.rating} onChange={(e) => setF({ ...f, rating: +e.target.value })}>{[5,4,3,2,1].map((n) => <option key={n} value={n}>{n} sao</option>)}</select>
    <textarea className="field" aria-label="Nhận xét" placeholder="Nhận xét của bạn" maxLength="1000" value={f.comment} onChange={(e) => setF({ ...f, comment: e.target.value })} /><button className="btn-primary">Gửi đánh giá</button>{msg && <p className="text-sm">{msg}</p>}</form>
}

function Detail({ p }) {
  useSeo(p.name, p.description)
  const [qty, setQty] = useState(1)
  const [img, setImg] = useState(0)
  const { add, items } = useStore()
  const { categories, products, reviews } = useData()
  const nav = useNavigate()
  const cat = categories.find((c) => c.slug === p.category)
  const inCart = items.find((i) => i.product.id === p.id)?.qty ?? 0
  const left = p.stock - inCart
  const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4)
  const mine = reviews.filter((r) => r.product_id === p.id)
  return (<div className="wrap py-8">
    <nav className="mb-5 text-sm text-ink/55"><Link to="/cua-hang">Cửa hàng</Link> / <Link to={`/danh-muc/${cat?.slug}`}>{cat?.name}</Link> / {p.name}</nav>
    <div className="grid gap-8 lg:grid-cols-2">
      <div><div className="overflow-hidden rounded-3xl bg-paper"><Picture p={{ ...p, images: p.images.slice(img) }} className="mx-auto aspect-square w-full max-w-lg" /></div>
        {p.images.length > 1 && <div className="mt-3 flex flex-wrap gap-2">{p.images.map((x, i) => <button key={x.url} onClick={() => setImg(i)} aria-label={`Ảnh ${i + 1}`}><img src={x.url} alt="" className={`size-16 rounded-lg object-cover ${i === img ? 'ring-2 ring-leaf' : ''}`} /></button>)}</div>}</div>
      <div>
        <h1 className="text-3xl font-extrabold">{p.name}</h1>
        <div className="mt-2"><Rating id={p.id} /></div>
        <Price p={p} className="mt-4 text-2xl" />
        <p className="mt-4 whitespace-pre-line text-ink/70">{p.description}</p>
        <p className="mt-4 text-sm text-ink/60">SKU: {p.sku} · Danh mục: {p.sub}</p>
        <p className="text-sm text-olive">{stockText(p.stock)} · Tồn kho: {p.stock}{inCart > 0 && ` · Trong giỏ: ${inCart}`}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <QtyInput value={Math.min(qty, Math.max(left, 1))} max={Math.max(left, 1)} onChange={setQty} />
          <button className="btn-primary" disabled={left <= 0} onClick={() => add(p.id, Math.min(qty, left))}>Thêm vào giỏ</button>
          <button className="btn-outline" disabled={!p.stock} onClick={() => { if (left > 0) add(p.id, Math.min(qty, left)); nav('/thanh-toan') }}>Mua ngay</button>
          <WishButton id={p.id} className="border border-mist" />
        </div>
        <dl className="card mt-8 divide-y divide-mist px-5">{Object.entries(p.specs).map(([k, v]) => <div key={k} className="grid gap-1 py-3 text-sm sm:grid-cols-[11rem_1fr]"><dt className="font-semibold text-forest">{k}</dt><dd className="text-ink/70">{v}</dd></div>)}</dl>
      </div>
    </div>
    <h2 className="mb-5 mt-14 text-2xl font-extrabold">Đánh giá của khách hàng</h2>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3">{mine.length ? mine.map((r) => <figure key={r.id} className="card p-4 text-sm"><p className="text-amber-500">{'★'.repeat(r.rating)}</p><p>{r.comment}</p><figcaption className="mt-1 text-xs text-ink/55">{r.author}</figcaption></figure>) : <Empty title="Chưa có đánh giá" />}</div>
      {live ? <ReviewForm id={p.id} /> : <p className="notice">Gửi đánh giá mở khi website kết nối máy chủ.</p>}
    </div>
    {related.length > 0 && <><h2 className="mb-5 mt-14 text-2xl font-extrabold">Sản phẩm liên quan</h2><Grid products={related} /></>}
  </div>)
}

export default function Product() {
  const p = useData().findProduct(useParams().slug)
  return p ? <Detail key={p.id} p={p} /> : <Page title="Không tìm thấy sản phẩm"><Link className="btn-primary" to="/cua-hang">Về cửa hàng</Link></Page>
}
