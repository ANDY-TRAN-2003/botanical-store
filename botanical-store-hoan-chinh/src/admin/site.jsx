import { useState } from 'react'
import { db, run } from '../lib/supabase'
import { useData } from '../lib/data'
import { date } from '../components/Order'
import { useRows, Title, Msg, Table, Act, Form } from './kit'

export function Reviews() {
  const { rows, error, reload } = useRows(() => db.from('reviews').select('*, products(name)').order('created_at', { ascending: false }))
  const [msg, setMsg] = useState('')
  const act = async (q) => { try { await run(q); reload() } catch (e) { setMsg(e.message) } }
  return <><Title>Đánh giá</Title><Msg>{error || msg}</Msg><Table heads={['Sản phẩm', 'Người gửi', 'Sao', 'Nội dung', 'Trạng thái', '']} rows={rows.map((r) => ({ key: r.id, cells: [r.products?.name, r.author, r.rating, r.comment, r.approved ? 'Đã duyệt' : 'Chờ duyệt', <><Act onClick={() => act(db.from('reviews').update({ approved: !r.approved }).eq('id', r.id))}>{r.approved ? 'Ẩn' : 'Duyệt'}</Act><Act danger onClick={() => confirm('Xoá đánh giá?') && act(db.from('reviews').delete().eq('id', r.id))}>Xoá</Act></>] }))} /></>
}

export function Coupons() {
  const { rows, error, reload } = useRows(() => db.from('coupons').select('*').order('created_at', { ascending: false }))
  const [edit, setEdit] = useState(null), [msg, setMsg] = useState('')
  const fields = [['code', 'Mã'], ['type', 'Loại', 'select', [['percent', 'Phần trăm'], ['fixed', 'Số tiền']]], ['value', 'Giá trị (% hoặc đ)', 'number'], ['min_total', 'Đơn tối thiểu (đ)', 'number'], ['max_uses', 'Số lượt tối đa (trống = không giới hạn)', 'number'], ['expires_at', 'Hết hạn (trống = không)', 'date'], ['active', 'Đang bật', 'checkbox']]
  const save = async (f) => {
    const row = { code: f.code.trim().toUpperCase(), type: f.type, value: +f.value, min_total: +f.min_total || 0, max_uses: f.max_uses ? +f.max_uses : null, expires_at: f.expires_at ? `${f.expires_at.slice(0, 10)}T23:59:59+07:00` : null, active: f.active }
    await run(edit.created_at ? db.from('coupons').update(row).eq('code', edit.code) : db.from('coupons').insert(row)); reload(); setEdit(null)
  }
  return <><Title action={<button className="btn-primary" onClick={() => setEdit({ code: '', type: 'percent', value: 10, min_total: 0, active: true })}>Thêm mã</button>}>Mã giảm giá</Title><Msg>{error || msg}</Msg>
    {edit && <Form key={edit.code} fields={fields} initial={{ ...edit, expires_at: edit.expires_at?.slice(0, 10) }} onSave={save} onCancel={() => setEdit(null)} />}
    <Table heads={['Mã', 'Giá trị', 'Đã dùng', 'Trạng thái', '']} rows={rows.map((c) => ({ key: c.code, cells: [<b>{c.code}</b>, c.type === 'percent' ? c.value + '%' : c.value.toLocaleString('vi-VN') + '₫', `${c.used_count}${c.max_uses ? '/' + c.max_uses : ''}`, c.active ? 'Đang bật' : 'Tắt', <><Act onClick={() => setEdit(c)}>Sửa</Act><Act danger onClick={async () => { if (!confirm(`Xoá mã ${c.code}?`)) return; try { await run(db.from('coupons').delete().eq('code', c.code)); reload() } catch (e) { setMsg(e.message) } }}>Xoá</Act></>] }))} /></>
}

export function Emails() {
  const { rows, error, reload } = useRows(() => db.from('email_logs').select('*, orders(code)').order('created_at', { ascending: false }).limit(200))
  const [msg, setMsg] = useState('')
  const send = async () => { setMsg('Đang gửi…'); const { data, error: e } = await db.functions.invoke('send-email'); setMsg(e ? 'Chưa gửi được: hãy kiểm tra Edge Function send-email và RESEND_API_KEY.' : `Đã gửi ${data.sent}, lỗi ${data.failed}`); reload() }
  return <><Title action={<button className="btn-primary" onClick={send}>Gửi email đang chờ</button>}>Email thông báo</Title><Msg>{error || msg}</Msg>
    <Table heads={['Thời gian', 'Đơn', 'Loại', 'Người nhận', 'Trạng thái', 'Lỗi', '']} rows={rows.map((l) => ({ key: l.id, cells: [date(l.created_at), l.orders?.code, l.type, l.recipient, l.status, <span className="block max-w-60 break-words text-xs">{l.error}</span>, l.status === 'failed' && <Act onClick={async () => { try { await run(db.from('email_logs').update({ status: 'queued' }).eq('id', l.id)); send() } catch (e) { setMsg(e.message) } }}>Gửi lại</Act>] }))} /></>
}

// Lưu một khối cấu hình vào bảng key/value rồi tải lại dữ liệu website
function useSaver(table) {
  const { reload } = useData()
  return async (key, value, extra) => { await run(db.from(table).upsert({ key, value, ...extra })); await reload() }
}
const SECTION = { categories: 'Danh mục', featured: 'Sản phẩm nổi bật', best: 'Bán chạy', new: 'Hàng mới', offers: 'Ưu đãi', mini: 'Mini Garden', beginner: 'Người mới', reviews: 'Đánh giá', guide: 'Cẩm nang', cta: 'Bản tin & liên hệ' }

export function Homepage() {
  const { content } = useData()
  const save = useSaver('website_content')
  const [sections, setSections] = useState(content.sections), [msg, setMsg] = useState('')
  const put = async (next) => { setSections(next); try { await save('sections', next); setMsg('Đã lưu thứ tự') } catch (e) { setMsg(e.message) } }
  const move = (i, d) => { const n = [...sections]; [n[i], n[i + d]] = [n[i + d], n[i]]; put(n) }
  return <><Title>Trang chủ</Title><Form folder="hero" fields={[['title', 'Tiêu đề Hero'], ['description', 'Mô tả', 'textarea'], ['image', 'Ảnh Hero', 'image'], ['banner', 'Banner khuyến mãi (trên cùng)', 'image']]} initial={content.hero} onSave={(f) => save('hero', f)} />
    <p className="mb-3 text-sm text-ink/60">Chọn sản phẩm nổi bật tại mục Sản phẩm (ô "Sản phẩm nổi bật").</p><Msg>{msg}</Msg>
    <Table heads={['Khối', 'Hiển thị', 'Sắp xếp']} rows={sections.map((s, i) => ({ key: s.id, cells: [SECTION[s.id], <input type="checkbox" aria-label={`Hiện ${SECTION[s.id]}`} className="size-5 accent-leaf" checked={s.visible} onChange={() => put(sections.map((x) => x.id === s.id ? { ...x, visible: !x.visible } : x))} />, <><Act disabled={!i} onClick={() => move(i, -1)}>Lên</Act><Act disabled={i === sections.length - 1} onClick={() => move(i, 1)}>Xuống</Act></>] }))} /></>
}

export function Content() {
  const { content, settings } = useData()
  const save = useSaver('website_content'), setting = useSaver('store_settings')
  const [edit, setEdit] = useState(null), [msg, setMsg] = useState('')
  const articles = content.articles
  const saveArticle = async (f) => {
    if (!f.title?.trim()) throw new Error('Nhập tiêu đề')
    const slug = f.slug || `${f.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`
    const a = { slug, title: f.title, excerpt: f.excerpt ?? '', art: f.art || 'monstera', body: String(f.text ?? '').split('\n').filter(Boolean) }
    await save('articles', f.slug ? articles.map((x) => x.slug === slug ? a : x) : [a, ...articles]); setEdit(null)
  }
  return <><Title>Nội dung website</Title><Msg>{msg}</Msg>
    <h2 className="mb-2 font-bold">Logo</h2><Form folder="brand" fields={[['logo', 'Logo (trống = logo mặc định)', 'image']]} initial={settings.branding} onSave={(f) => setting('branding', f)} />
    {[['about', 'Giới thiệu'], ['footer', 'Chân trang'], ['privacy', 'Chính sách bảo mật'], ['terms', 'Điều khoản'], ['shipping', 'Giao hàng & đổi trả']].map(([k, label]) => <details key={k} className="mb-2"><summary className="cursor-pointer py-2 font-bold">{label}</summary><Form fields={[['text', label, 'textarea']]} initial={content[k]} onSave={(f) => save(k, f)} /></details>)}
    <div className="mb-3 mt-6 flex justify-between gap-3"><h2 className="font-bold">Bài viết</h2><button className="btn-primary" onClick={() => setEdit({})}>Thêm bài</button></div>
    {edit && <Form key={edit.slug ?? 'new'} fields={[['title', 'Tiêu đề'], ['excerpt', 'Tóm tắt'], ['text', 'Nội dung (mỗi dòng một đoạn)', 'textarea']]} initial={{ ...edit, text: edit.body?.join('\n') }} onSave={saveArticle} onCancel={() => setEdit(null)} />}
    <Table heads={['Tiêu đề', '']} rows={articles.map((a) => ({ key: a.slug, cells: [a.title, <><Act onClick={() => setEdit(a)}>Sửa</Act><Act danger onClick={async () => { if (!confirm('Xoá bài viết?')) return; try { await save('articles', articles.filter((x) => x.slug !== a.slug)) } catch (e) { setMsg(e.message) } }}>Xoá</Act></>] }))} /></>
}

export function Contact() {
  const { settings } = useData(), save = useSaver('store_settings')
  return <><Title>Thông tin liên hệ</Title><Form fields={[['phone', 'Số điện thoại'], ['email', 'Email', 'email'], ['address', 'Địa chỉ cửa hàng'], ['hours', 'Giờ làm việc']]} initial={settings.contact} onSave={(f) => save('contact', f)} /></>
}

export function SocialMedia() {
  const { settings } = useData(), save = useSaver('store_settings')
  return <><Title>Mạng xã hội</Title><p className="mb-3 text-sm text-ink/60">Để trống để xoá liên kết. Liên kết bắt đầu bằng https://</p><Form fields={[['instagram', 'Instagram URL'], ['facebook', 'Facebook URL'], ['zalo', 'Zalo URL']]} initial={settings.social} onSave={async (f) => {
    if (Object.values(f).some((v) => v && !/^https:\/\//i.test(v))) throw new Error('Liên kết phải bắt đầu bằng https://')
    await save('social', f)
  }} /></>
}

export function Settings() {
  const { settings } = useData(), save = useSaver('store_settings')
  const priv = useRows(() => db.from('store_settings').select('value').eq('key', 'admin'))
  return <><Title>Cài đặt</Title>
    <h2 className="mb-2 font-bold">Tài khoản nhận chuyển khoản (VietQR)</h2><Form fields={[['bin', 'Mã ngân hàng VietQR (BIN, vd 970436)'], ['name', 'Tên ngân hàng'], ['holder', 'Chủ tài khoản'], ['number', 'Số tài khoản']]} initial={settings.bank} onSave={(f) => save('bank', f)} />
    <h2 className="mb-2 font-bold">Phí giao hàng</h2><Form fields={[['fee', 'Phí (đ)', 'number'], ['freeFrom', 'Miễn phí từ (đ)', 'number']]} initial={settings.shipping} onSave={(f) => save('shipping', { fee: +f.fee || 0, freeFrom: +f.freeFrom || 0 })} />
    <h2 className="mb-2 font-bold">Quản trị</h2>{!priv.loading && <Form fields={[['admin_email', 'Email nhận đơn mới', 'email'], ['low_stock', 'Ngưỡng cảnh báo tồn kho', 'number']]} initial={priv.rows[0]?.value ?? {}} onSave={(f) => save('admin', { admin_email: f.admin_email, low_stock: +f.low_stock || 0 }, { is_public: false })} />}</>
}
