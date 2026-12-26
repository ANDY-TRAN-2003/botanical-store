import { createContext, useContext, useEffect, useState } from 'react'
import { useData } from './data'
import { useAuth } from './auth'
import { db, live } from './supabase'

export const vnd = (n) => new Intl.NumberFormat('vi-VN').format(n) + '₫'
export const priceOf = (p) => p.salePrice ?? p.price

function usePersisted(key, initial) {
  const read = () => { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? initial } catch { return initial } }
  const [value, set] = useState(read)
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* bộ nhớ bị chặn */ } }, [key, value])
  useEffect(() => { // đồng bộ giữa các tab
    const sync = (e) => e.key === key && set(read())
    addEventListener('storage', sync)
    return () => removeEventListener('storage', sync)
  }, [key])
  return [value, set]
}

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [cart, setCart] = usePersisted('bs_cart', {})
  const [wishlist, setWishlist] = usePersisted('bs_wishlist', [])
  const [coupon, setCoupon] = usePersisted('bs_coupon', '')
  const { findProduct, settings } = useData()
  const { user, profile } = useAuth()
  const [discount, setDiscount] = useState(0)
  const [couponError, setCouponError] = useState('')
  const [toast, setToast] = useState('')
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t) }, [toast])

  // Giá và tồn kho luôn lấy từ catalog, không tin dữ liệu lưu trên máy khách
  const items = Object.entries(cart).flatMap(([id, q]) => {
    const p = findProduct(id)
    const qty = p ? Math.min(Math.max(0, Math.floor(q) || 0), p.stock) : 0
    return qty ? [{ product: p, qty }] : []
  })
  const count = items.reduce((s, i) => s + i.qty, 0)
  const subtotal = items.reduce((s, i) => s + priceOf(i.product) * i.qty, 0)
  const ship = settings.shipping
  const shipping = !items.length || subtotal - discount >= ship.freeFrom ? 0 : ship.fee
  // Mã giảm giá do server kiểm tra; bản mẫu chỉ có BOTANIC10
  useEffect(() => {
    let stale = false
    if (!coupon || !subtotal) { setDiscount(0); return }
    if (!live) { setDiscount(coupon === 'BOTANIC10' ? Math.round(subtotal * 0.1) : 0); setCouponError(coupon === 'BOTANIC10' ? '' : 'Mã giảm giá không hợp lệ'); return }
    db.rpc('coupon_discount', { p_code: coupon, p_subtotal: subtotal }).then(({ data, error }) => { if (stale) return; setDiscount(data ?? 0); setCouponError(error?.message ?? '') })
    return () => { stale = true }
  }, [coupon, subtotal])
  // Đồng bộ yêu thích với tài khoản khi đăng nhập
  useEffect(() => { if (profile?.wishlist?.length) setWishlist((w) => [...new Set([...w, ...profile.wishlist])]) }, [profile?.id])
  const total = subtotal - discount + shipping

  const setQty = (id, qty) => setCart((c) => {
    const p = findProduct(id), next = { ...c }
    const n = Math.min(Math.floor(qty) || 0, p.stock)
    if (n > 0) next[id] = n; else delete next[id]
    return next
  })
  const add = (id, qty = 1) => {
    const p = findProduct(id), have = cart[id] ?? 0
    if (have + qty > p.stock) setToast(p.stock ? `Chỉ còn ${p.stock} sản phẩm trong kho` : 'Sản phẩm đã hết hàng')
    else setToast(`Đã thêm ${p.name} vào giỏ`)
    setQty(id, have + qty)
  }
  const toggleWish = (id) => {
    const next = wishlist.includes(id) ? wishlist.filter((x) => x !== id) : [...wishlist, id]
    setWishlist(next)
    if (live && user) db.from('profiles').update({ wishlist: next }).eq('id', user.id).then(() => {})
  }
  const clearCart = () => { setCart({}); setCoupon('') }

  return (
    <Ctx.Provider value={{ items, count, subtotal, discount, shipping, total, add, setQty, wishlist, toggleWish, coupon, setCoupon, couponError, clearCart }}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center">
        {toast && <div className="rounded-full bg-forest px-5 py-3 text-sm text-white shadow-lg">{toast}</div>}
      </div>
    </Ctx.Provider>
  )
}
