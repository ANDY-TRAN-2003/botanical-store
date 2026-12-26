import { useCallback, useEffect, useState } from 'react'
import { db, run } from '../lib/supabase'

export function useRows(build, deps = []) {
  const [rows, setRows] = useState(null), [error, setError] = useState('')
  const reload = useCallback(async () => { try { setRows(await run(build())); setError('') } catch (e) { setError(e.message); setRows([]) } }, deps)
  useEffect(() => { reload() }, [reload])
  return { rows: rows ?? [], loading: rows === null, error, reload }
}

export async function upload(file, folder) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Chỉ nhận ảnh JPG, PNG, WEBP')
  if (file.size > 5e6) throw new Error('Ảnh tối đa 5 MB')
  const path = `${folder}/${crypto.randomUUID()}.${file.type.split('/')[1]}`
  await run(db.storage.from('media').upload(path, file))
  return { path, url: db.storage.from('media').getPublicUrl(path).data.publicUrl }
}

export const Title = ({ children, action }) => <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold">{children}</h1>{action}</div>
export const Msg = ({ children }) => children ? <p className="notice mb-4" role="status">{children}</p> : null

export function Table({ heads, rows, empty = 'Chưa có dữ liệu' }) {
  return <div className="card overflow-x-auto shadow-sm"><table className="w-full min-w-[36rem] text-left text-sm">
    <thead className="bg-paper text-forest"><tr>{heads.map((h) => <th key={h} className="px-3 py-3 font-semibold">{h}</th>)}</tr></thead>
    <tbody>{rows.map(({ key, cells }) => <tr key={key} className="border-t border-mist align-top">{cells.map((c, i) => <td key={i} className="px-3 py-2.5">{c}</td>)}</tr>)}
      {!rows.length && <tr><td colSpan={heads.length} className="px-3 py-8 text-center text-ink/50">{empty}</td></tr>}</tbody></table></div>
}

export const Act = ({ children, danger, ...p }) => <button type="button" className={`mr-3 min-h-8 font-semibold ${danger ? 'text-red-700' : 'text-leaf'}`} {...p}>{children}</button>

// fields: [key, label, type, options]  type: text|number|textarea|select|checkbox|image|date
export function Form({ fields, initial, onSave, onCancel, folder = 'site', submit = 'Lưu' }) {
  const [f, setF] = useState(initial), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  const save = async (e) => { e.preventDefault(); setBusy(true); setMsg(''); try { await onSave(f); setMsg('Đã lưu') } catch (x) { setMsg(x.message) } setBusy(false) }
  return <form onSubmit={save} className="card mb-6 grid gap-4 p-5 shadow-sm sm:grid-cols-2">
    {fields.map(([k, label, type = 'text', options]) => <label key={k} className={`block text-sm font-medium ${['textarea', 'image'].includes(type) ? 'sm:col-span-2' : ''}`}>
      {type !== 'checkbox' && <span className="mb-1 block">{label}</span>}
      {type === 'textarea' ? <textarea aria-label={label} className="field" rows="5" value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} />
        : type === 'select' ? <select aria-label={label} className="field" value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        : type === 'checkbox' ? <span className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-leaf" checked={!!f[k]} onChange={(e) => set(k, e.target.checked)} />{label}</span>
        : type === 'image' ? <span className="flex flex-wrap items-center gap-3">{f[k] && <><img src={f[k]} alt="" className="h-16 rounded-lg" /><Act danger onClick={() => set(k, '')}>Gỡ ảnh</Act></>}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async (e) => { if (!e.target.files[0]) return; try { set(k, (await upload(e.target.files[0], folder)).url); setMsg('Đã tải ảnh, nhấn Lưu để áp dụng') } catch (x) { setMsg(x.message) } }} /></span>
        : <input aria-label={label} className="field" type={type} value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} />}
    </label>)}
    <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><button className="btn-primary" disabled={busy}>{submit}</button>{onCancel && <button type="button" className="btn-outline" onClick={onCancel}>Đóng</button>}{msg && <span className="text-sm text-forest" role="status">{msg}</span>}</div>
  </form>
}

export function Bars({ title, data = [], format = (v) => v }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return <section className="card p-4 shadow-sm"><h2 className="mb-3 font-bold">{title}</h2>
    {!data.some((d) => d.value) ? <p className="py-8 text-center text-sm text-ink/50">Chưa có dữ liệu</p> :
      <div className="max-h-64 space-y-1 overflow-y-auto text-xs">{data.map((d) => <div key={d.label} className="grid grid-cols-[6rem_1fr_6rem] items-center gap-2"><span className="truncate" title={d.label}>{d.label}</span><span className="h-3 rounded-full bg-mist"><span className="block h-3 rounded-full bg-leaf" style={{ width: `${(d.value / max) * 100}%` }} /></span><span className="text-right">{format(d.value)}</span></div>)}</div>}
  </section>
}

export function csv(name, rows) {
  // Chặn công thức độc hại khi mở bằng Excel
  const cell = (v) => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }))
  a.download = name; a.click(); URL.revokeObjectURL(a.href)
}
