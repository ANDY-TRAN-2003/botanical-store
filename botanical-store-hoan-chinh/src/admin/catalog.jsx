import { useState } from 'react'
import { db, run } from '../lib/supabase'
import { vnd } from '../lib/store'
import { date } from '../components/Order'
import { useRows, upload, Title, Msg, Table, Act, Form } from './kit'

const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const ART = ['monstera','snake','zz','hanging','succulent','cactus','seeds','sprout','terrarium','pot','can','shovel','soil'].map((x) => [x, x])
const lines = (o) => Object.entries(o ?? {}).map(([k, v]) => `${k}: ${v}`).join('\n')
const unlines = (s) => Object.fromEntries(String(s ?? '').split('\n').filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
const TEMPLATE = 'Kích thước cây: \nKích thước chậu: \nNhu cầu ánh sáng: \nNhu cầu tưới nước: \nHướng dẫn chăm sóc: '
const TAGS = [['featured', 'Sản phẩm nổi bật'], ['best', 'Gắn "Bán chạy"'], ['new', 'Hàng mới'], ['mini', 'Mini Garden'], ['beginner', 'Cho người mới']]

export function Products() {
  const cats = useRows(() => db.from('categories').select('*').order('sort_order'))
  const { rows, error, reload } = useRows(() => db.from('products').select('*, product_images(*)').order('created_at', { ascending: false }))
  const [edit, setEdit] = useState(null), [q, setQ] = useState(''), [cat, setCat] = useState(''), [sort, setSort] = useState('new'), [msg, setMsg] = useState('')
  const catName = (id) => cats.rows.find((c) => c.id === id)?.name ?? ''
  const options = cats.rows.map((c) => [c.id, c.parent_id ? `${catName(c.parent_id)} › ${c.name}` : c.name])
  const fields = [['name', 'Tên sản phẩm'], ['sku', 'SKU'], ['category_id', 'Danh mục', 'select', [['', 'Chọn…'], ...options]], ['price', 'Giá (đ)', 'number'], ['sale_price', 'Giá khuyến mãi (đ)', 'number'], ['stock', 'Tồn kho', 'number'], ['art', 'Hình minh hoạ khi chưa có ảnh', 'select', ART], ['is_visible', 'Hiển thị trên website', 'checkbox'], ...TAGS.map(([k, l]) => [k, l, 'checkbox']), ['description', 'Mô tả', 'textarea'], ['specs', 'Thông số (mỗi dòng "Tên: giá trị")', 'textarea']]
  const open = (p) => setEdit(p ? { ...p, specs: lines(p.specs), ...Object.fromEntries(TAGS.map(([k]) => [k, p.tags.includes(k)])) } : { name: '', sku: '', category_id: '', price: '', stock: 0, art: 'monstera', is_visible: true, specs: TEMPLATE, description: '', product_images: [] })
  const save = async (f) => {
    if (!f.name.trim() || !f.sku.trim() || !f.category_id || f.price === '') throw new Error('Nhập đủ tên, SKU, danh mục và giá')
    const row = { name: f.name.trim(), sku: f.sku.trim(), category_id: f.category_id, price: +f.price, sale_price: f.sale_price === '' || f.sale_price == null ? null : +f.sale_price, art: f.art, is_visible: f.is_visible, description: f.description, specs: unlines(f.specs), tags: TAGS.map(([k]) => k).filter((k) => f[k]) }
    // Chỉ ghi tồn kho khi admin đã sửa, để không đè số vừa bị trừ bởi đơn mới
    if (!f.id || +f.stock !== rows.find((p) => p.id === f.id)?.stock) row.stock = +f.stock
    const saved = await run(f.id ? db.from('products').update(row).eq('id', f.id).select('*, product_images(*)').single()
      : db.from('products').insert({ ...row, slug: `${slugify(f.name)}-${slugify(f.sku)}` }).select('*, product_images(*)').single())
    await reload(); open(saved)
  }
  const addImages = async (files) => {
    try {
      for (const [i, file] of [...files].entries()) { const u = await upload(file, 'products'); await run(db.from('product_images').insert({ product_id: edit.id, ...u, sort_order: edit.product_images.length + i })) }
      const p = await run(db.from('products').select('*, product_images(*)').eq('id', edit.id).single()); setEdit((e) => ({ ...e, product_images: p.product_images })); reload(); setMsg('Đã tải ảnh')
    } catch (x) { setMsg(x.message) }
  }
  const delImage = async (img) => { try { await run(db.from('product_images').delete().eq('id', img.id)); if (img.path) await db.storage.from('media').remove([img.path]); setEdit((e) => ({ ...e, product_images: e.product_images.filter((x) => x.id !== img.id) })); reload() } catch (x) { setMsg(x.message) } }
  const remove = async (p) => {
    if (!confirm(`Xoá vĩnh viễn "${p.name}"? Lịch sử đơn hàng vẫn được giữ. Nếu chỉ muốn ngừng bán, hãy chọn Ẩn.`)) return
    try { await run(db.from('products').delete().eq('id', p.id)); const paths = p.product_images.map((i) => i.path).filter(Boolean); if (paths.length) await db.storage.from('media').remove(paths); reload() } catch (x) { setMsg(x.message) }
  }
  const toggle = async (p) => { try { await run(db.from('products').update({ is_visible: !p.is_visible }).eq('id', p.id)); reload() } catch (x) { setMsg(x.message) } }
  const list = rows.filter((p) => (!cat || p.category_id === cat || cats.rows.find((c) => c.id === p.category_id)?.parent_id === cat) && `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase()))
    .sort({ new: () => 0, name: (a, b) => a.name.localeCompare(b.name), price: (a, b) => a.price - b.price, stock: (a, b) => a.stock - b.stock }[sort])
  return <><Title action={<button className="btn-primary" onClick={() => open(null)}>Thêm sản phẩm</button>}>Sản phẩm</Title><Msg>{error || msg}</Msg>
    {edit && <><Form key={edit.id ?? 'new'} fields={fields} initial={edit} onSave={save} onCancel={() => setEdit(null)} />
      <div className="card mb-6 p-5 text-sm"><b>Ảnh sản phẩm</b>{edit.id ? <><div className="my-3 flex flex-wrap gap-3">{edit.product_images.map((i) => <div key={i.id} className="text-center"><img src={i.url} alt="" className="size-24 rounded-lg object-cover" /><Act danger onClick={() => delImage(i)}>Xoá ảnh</Act></div>)}</div><input type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Tải ảnh sản phẩm" onChange={(e) => addImages(e.target.files)} /></> : <p className="mt-2 text-ink/60">Lưu sản phẩm trước, sau đó tải ảnh.</p>}</div></>}
    <div className="mb-4 grid gap-3 sm:grid-cols-3"><input className="field" placeholder="Tìm tên hoặc SKU" value={q} onChange={(e) => setQ(e.target.value)} /><select className="field" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Mọi danh mục</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select><select className="field" value={sort} onChange={(e) => setSort(e.target.value)}><option value="new">Mới nhất</option><option value="name">Theo tên</option><option value="price">Theo giá</option><option value="stock">Theo tồn kho</option></select></div>
    <Table heads={['Sản phẩm', 'Danh mục', 'Giá', 'Tồn', 'Trạng thái', 'Thao tác']} rows={list.map((p) => ({ key: p.id, cells: [<><b>{p.name}</b><br /><small>{p.sku}</small></>, catName(p.category_id), vnd(p.sale_price ?? p.price), p.stock, p.is_visible ? 'Đang hiện' : 'Đã ẩn', <><Act onClick={() => open(p)}>Sửa</Act><Act onClick={() => toggle(p)}>{p.is_visible ? 'Ẩn' : 'Hiện'}</Act><Act danger onClick={() => remove(p)}>Xoá</Act></>] }))} /></>
}

export function Categories() {
  const { rows, error, reload } = useRows(() => db.from('categories').select('*').order('sort_order'))
  const [edit, setEdit] = useState(null), [msg, setMsg] = useState('')
  const roots = rows.filter((c) => !c.parent_id)
  const fields = [['name', 'Tên'], ['title', 'Tiêu đề trên trang chủ'], ['parent_id', 'Thuộc danh mục', 'select', [['', '(Danh mục chính)'], ...roots.filter((r) => r.id !== edit?.id).map((r) => [r.id, r.name])]], ['sort_order', 'Thứ tự', 'number'], ['art', 'Hình minh hoạ', 'select', ART], ['is_visible', 'Hiển thị', 'checkbox'], ['image_url', 'Ảnh danh mục', 'image'], ['description', 'Mô tả', 'textarea']]
  const save = async (f) => {
    const row = { name: f.name.trim(), title: f.title ?? '', parent_id: f.parent_id || null, sort_order: +f.sort_order || 0, art: f.art, is_visible: f.is_visible, image_url: f.image_url || null, description: f.description ?? '' }
    await run(f.id ? db.from('categories').update(row).eq('id', f.id) : db.from('categories').insert({ ...row, slug: slugify(f.name) }))
    reload(); setEdit(null)
  }
  const remove = async (c) => {
    if (!confirm(`Xoá danh mục "${c.name}"?`)) return
    try {
      const ids = [c.id, ...rows.filter((x) => x.parent_id === c.id).map((x) => x.id)]
      const used = await run(db.from('products').select('id').in('category_id', ids))
      if (used.length) throw new Error(`Còn ${used.length} sản phẩm trong danh mục này. Chuyển sản phẩm sang danh mục khác hoặc ẩn danh mục.`)
      if (ids.length > 1) throw new Error('Hãy xoá các danh mục con trước.')
      await run(db.from('categories').delete().eq('id', c.id)); reload(); setMsg('Đã xoá')
    } catch (x) { setMsg(x.message) }
  }
  const tree = roots.flatMap((r) => [r, ...rows.filter((c) => c.parent_id === r.id)])
  return <><Title action={<button className="btn-primary" onClick={() => setEdit({ name: '', art: 'monstera', is_visible: true, sort_order: roots.length })}>Thêm danh mục</button>}>Danh mục</Title><Msg>{error || msg}</Msg>
    {edit && <Form key={edit.id ?? 'new'} folder="categories" fields={fields} initial={edit} onSave={save} onCancel={() => setEdit(null)} />}
    <Table heads={['Tên', 'Thứ tự', 'Trạng thái', 'Thao tác']} rows={tree.map((c) => ({ key: c.id, cells: [c.parent_id ? <span className="pl-5">{c.name}</span> : <b>{c.name}</b>, c.sort_order, c.is_visible ? 'Đang hiện' : 'Đã ẩn', <><Act onClick={() => setEdit(c)}>Sửa</Act><Act danger onClick={() => remove(c)}>Xoá</Act></>] }))} /></>
}

export function Inventory() {
  const { rows, error, reload } = useRows(() => db.from('products').select('id,name,sku,stock').order('stock'))
  const logs = useRows(() => db.from('inventory_logs').select('*, products(name)').order('created_at', { ascending: false }).limit(100))
  const low = useRows(() => db.from('store_settings').select('value').eq('key', 'admin'))
  const [edit, setEdit] = useState(null)
  const n = low.rows[0]?.value.low_stock ?? 5
  const save = async (f) => { await run(db.rpc('admin_adjust_stock', { p_product: edit.id, p_change: parseInt(f.change, 10) || 0, p_reason: f.reason ?? '' })); reload(); logs.reload(); setEdit(null) }
  return <><Title>Kho hàng</Title><Msg>{error}</Msg>
    {edit && <><p className="mb-2 font-bold">Điều chỉnh: {edit.name} (đang có {edit.stock})</p><Form fields={[['change', 'Số lượng (+ nhập, - xuất)', 'number'], ['reason', 'Lý do']]} initial={{}} onSave={save} onCancel={() => setEdit(null)} /></>}
    <Table heads={['Sản phẩm', 'Tồn kho', 'Cảnh báo', 'Thao tác']} rows={rows.map((p) => ({ key: p.id, cells: [p.name, p.stock, p.stock === 0 ? <b className="text-red-700">Hết hàng</b> : p.stock <= n ? <b className="text-amber-700">Sắp hết</b> : '—', <Act onClick={() => setEdit(p)}>Điều chỉnh</Act>] }))} />
    <h2 className="mb-3 mt-8 font-bold">Lịch sử tồn kho (100 gần nhất)</h2>
    <Table heads={['Thời gian', 'Sản phẩm', 'Thay đổi', 'Còn lại', 'Lý do']} rows={logs.rows.map((l) => ({ key: l.id, cells: [date(l.created_at), l.products?.name, (l.change > 0 ? '+' : '') + l.change, l.stock_after, l.reason] }))} /></>
}
