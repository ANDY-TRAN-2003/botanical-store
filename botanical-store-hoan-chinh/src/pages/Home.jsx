import { Link } from 'react-router-dom'
import { ArrowRight, Truck, PackageCheck, Sprout } from 'lucide-react'
import Art from '../components/Art'
import { Grid, Empty, useSeo } from '../components/ui'
import { useData } from '../lib/data'
import { vnd } from '../lib/store'

const Section = ({ title, to, tint, children }) => (<section className={tint ? 'bg-paper py-14' : 'py-14'}><div className="wrap">
  <div className="mb-7 flex items-end justify-between gap-4"><h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>{to && <Link to={to} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-leaf">Xem tất cả <ArrowRight size={15} /></Link>}</div>{children}</div></section>)

export default function Home() {
  useSeo()
  const { categories, products, content, settings, reviews, findProduct } = useData()
  const STORE = { tagline: 'Grow Your Own Little World.', ...settings.contact }
  const { hero, sections, articles } = content
  const byTag = (t) => products.filter((p) => p.tags.includes(t)).slice(0, 4)
  const best = [...products].filter((p) => p.sold_count > 0 || p.tags.includes('best')).sort((a, b) => b.popularity - a.popularity).slice(0, 4)
  const newest = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4)
  const shelf = (title, list, to, tint) => list.length > 0 && <Section title={title} to={to} tint={tint}><Grid products={list} /></Section>
  const blocks = {
    categories: () => <Section title="Danh mục"><div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{categories.map((c) => (<article key={c.slug} className="card flex flex-col overflow-hidden"><div className="bg-soft">{c.image_url ? <img src={c.image_url} alt={c.name} loading="lazy" className="h-40 w-full object-cover sm:h-52" /> : <Art type={c.art} label={c.name} className="mx-auto h-40 sm:h-52" />}</div>
      <div className="flex flex-1 flex-col p-4"><h3 className="font-bold">{c.title || c.name}</h3><p className="mb-4 mt-1 text-sm text-ink/60">{c.description}</p><Link className="btn-outline mt-auto" to={`/danh-muc/${c.slug}`}>Explore</Link></div></article>))}</div></Section>,
    featured: () => shelf('Sản phẩm nổi bật', byTag('featured'), '/cua-hang', true),
    best: () => shelf('Bán chạy', best, '/cua-hang?sort=popular'),
    new: () => shelf('Hàng mới về', newest, '/cua-hang?sort=newest', true),
    offers: () => shelf('Ưu đãi đặc biệt', products.filter((p) => p.salePrice != null).slice(0, 4)),
    mini: () => shelf('Mini Garden Collection', byTag('mini'), '/danh-muc/kits', true),
    beginner: () => shelf('Cây cho người mới bắt đầu', byTag('beginner')),
    reviews: () => <Section title="Khách hàng nói gì" tint>{reviews.length ? <div className="grid gap-4 sm:grid-cols-3">{reviews.slice(0, 3).map((r) => <figure key={r.id} className="card p-5"><p className="text-amber-500">{'★'.repeat(r.rating)}</p><blockquote className="mt-2 text-sm">{r.comment}</blockquote><figcaption className="mt-3 text-xs text-ink/55">{r.author} · {findProduct(r.product_id)?.name}</figcaption></figure>)}</div> : <Empty title="Chưa có đánh giá">Đánh giá thật của khách sẽ hiển thị tại đây.</Empty>}</Section>,
    guide: () => articles.length > 0 && <Section title="Cẩm nang chăm cây" to="/cam-nang"><div className="grid gap-5 sm:grid-cols-3">{articles.slice(0, 3).map((a) => <Link key={a.slug} to={`/cam-nang/${a.slug}`} className="card overflow-hidden hover:shadow-lg"><div className="bg-paper"><Art type={a.art} label="" className="mx-auto h-40" /></div><div className="p-4"><h3 className="font-bold">{a.title}</h3><p className="mt-1 text-sm text-ink/60">{a.excerpt}</p></div></Link>)}</div></Section>,
    cta: () => <div className="wrap grid gap-5 py-14 lg:grid-cols-2">
      <div className="rounded-3xl bg-soft p-8"><h2 className="text-2xl font-extrabold">Nhận bản tin</h2><p className="mt-2 text-sm">Mẹo chăm cây và ưu đãi mới. Đăng ký bằng cách gửi email cho shop.</p><a className="btn-primary mt-5" href={`mailto:${STORE.email}?subject=${encodeURIComponent('Đăng ký nhận bản tin')}`}>Đăng ký qua email</a></div>
      <div className="rounded-3xl bg-forest p-8 text-white"><h2 className="text-2xl font-extrabold">Cần tư vấn chọn cây?</h2><p className="mt-2 text-sm text-white/80">Gọi hoặc nhắn cho shop, chúng tôi gợi ý cây hợp không gian của bạn.</p><a className="btn mt-5 bg-white text-forest" href={`tel:${STORE.phone}`}>Gọi {STORE.phone}</a></div>
    </div>,
  }
  return (<>
    {hero.banner && <img src={hero.banner} alt="Banner khuyến mãi" className="max-h-80 w-full object-cover" />}
    <section className="bg-gradient-to-br from-paper to-soft">
      <div className="wrap grid items-center gap-6 py-12 lg:grid-cols-2 lg:py-20">
        <div>
          <p className="text-sm font-semibold tracking-wide text-leaf">{STORE.tagline}</p>
          <h1 className="mt-3 text-4xl font-extrabold leading-[1.1] text-forest sm:text-6xl">{hero.title}</h1>
          <p className="mt-5 max-w-lg text-ink/70">{hero.description}</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link className="btn-primary" to="/cua-hang">Explore Collection</Link><Link className="btn-outline bg-white" to="/cua-hang?sort=popular">Shop Now</Link></div>
        </div>
        {hero.image ? <img src={hero.image} alt={hero.title} className="mx-auto max-h-[32rem] w-full max-w-lg rounded-3xl object-cover" /> : <div className="relative mx-auto aspect-square w-full max-w-lg">
          <div className="absolute inset-6 rounded-t-full bg-white/70" />
          <Art type="hanging" label="Cây treo" className="absolute right-0 top-0 w-2/5" />
          <Art type="monstera" label="Cây Monstera" className="absolute bottom-0 left-[12%] w-[76%]" />
          <Art type="snake" label="Cây lưỡi hổ" className="absolute bottom-0 left-0 w-2/5" />
          <Art type="zz" label="Cây kim tiền" className="absolute bottom-0 right-0 w-[36%]" />
        </div>}
      </div>
    </section>
    <div className="wrap grid gap-3 border-b border-mist py-6 text-sm sm:grid-cols-3">
      {[[Truck, `Miễn phí giao hàng từ ${vnd(settings.shipping.freeFrom)}`], [PackageCheck, 'Mua hàng không cần tài khoản'], [Sprout, 'Kèm hướng dẫn chăm sóc']].map(([I, t]) => <p key={t} className="flex items-center justify-center gap-2"><I size={18} className="text-leaf" />{t}</p>)}
    </div>
    {sections.filter((s) => s.visible && blocks[s.id]).map((s) => <div key={s.id}>{blocks[s.id]()}</div>)}
  </>)
}
