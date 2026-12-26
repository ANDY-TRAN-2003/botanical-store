// Supabase Edge Function: gửi các email đang xếp hàng trong email_logs qua Resend.
// Không nhận dữ liệu từ người gọi, nên không thể bị lợi dụng để gửi thư tuỳ ý.
// Secrets cần đặt: RESEND_API_KEY, EMAIL_FROM, SITE_URL (SUPABASE_URL và SERVICE_ROLE_KEY có sẵn).
declare const Deno: any

const env = (k: string) => Deno.env.get(k) ?? ''
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const vnd = (n: number) => new Intl.NumberFormat('vi-VN').format(n) + '₫'

const TEXT: Record<string, [string, string]> = {
  confirmation: ['Xác nhận đơn hàng', 'Cảm ơn bạn đã đặt hàng. Shop đã nhận đơn và sẽ liên hệ xác nhận.'],
  admin_new: ['Đơn hàng mới', 'Có đơn hàng mới cần xử lý.'],
  payment: ['Đã nhận thanh toán', 'Shop đã xác nhận thanh toán cho đơn hàng của bạn.'],
  processing: ['Đơn hàng đang được chuẩn bị', 'Shop đang chuẩn bị cây và sản phẩm cho bạn.'],
  shipping: ['Đơn hàng đang được giao', 'Đơn hàng đã được gửi đi.'],
  completed: ['Đơn hàng hoàn tất', 'Đơn hàng đã giao thành công. Chúc bạn trồng cây vui.'],
  cancelled: ['Đơn hàng đã huỷ', 'Đơn hàng của bạn đã được huỷ. Liên hệ shop nếu bạn cần hỗ trợ.'],
}

export function render(type: string, o: any, site: string) {
  const [title, intro] = TEXT[type]
  const row = (k: string, v: string) => `<tr><td style="padding:4px 0;color:#666">${k}</td><td align="right">${v}</td></tr>`
  const items = o.items.map((i: any) => `<tr><td style="padding:8px 0;border-bottom:1px solid #EAF2E7">${esc(i.name)}<br><small>${i.qty} × ${vnd(i.price)}</small></td><td align="right" style="border-bottom:1px solid #EAF2E7">${vnd(i.price * i.qty)}</td></tr>`).join('')
  const inv = o.invoice ? `<h3 style="color:#294A2D">Thông tin hóa đơn</h3><p>${esc(o.invoice.company)}<br>MST: ${esc(o.invoice.tax_id)}<br>${esc(o.invoice.address)}<br>${esc(o.invoice.email)}</p>` : ''
  return {
    subject: `${title} ${o.code} - BOTANICAL STORE`,
    html: `<div style="background:#F8FAF6;padding:24px;font-family:Arial,sans-serif;color:#292F28"><div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;overflow:hidden">
<div style="background:#477A35;color:#fff;padding:20px 24px;font-size:20px;font-weight:bold">🌿 BOTANICAL STORE</div><div style="padding:24px">
<h2 style="color:#294A2D;margin-top:0">${title}</h2><p>Chào ${esc(o.name)},</p><p>${intro}</p><p><b>Mã đơn: ${o.code}</b></p>
<table width="100%" cellspacing="0">${items}</table><table width="100%">${row('Tạm tính', vnd(o.subtotal))}${o.discount ? row('Giảm giá', '-' + vnd(o.discount)) : ''}${row('Phí giao hàng', vnd(o.shipping_fee))}${row('<b>Tổng cộng</b>', `<b style="color:#477A35">${vnd(o.total)}</b>`)}${row('Thanh toán', o.payment_method === 'cod' ? 'Khi nhận hàng (COD)' : 'Chuyển khoản')}</table>
<h3 style="color:#294A2D">Địa chỉ giao hàng</h3><p>${esc(o.address)}<br>${esc(o.phone)}</p>${inv}
${site ? `<p><a href="${esc(site)}/tra-cuu" style="color:#477A35">Tra cứu đơn hàng</a></p>` : ''}</div></div></div>`,
  }
}

async function rest(path: string, init: any = {}) {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`, { ...init, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' } })
  if (!r.ok) throw new Error(await r.text())
  return r.status === 204 ? null : r.json()
}

export async function handler(req: Request) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (!env('RESEND_API_KEY') || !env('EMAIL_FROM')) return Response.json({ error: 'Chưa cấu hình email' }, { status: 503, headers: cors })
  let sent = 0, failed = 0
  for (const m of await rest('rpc/claim_emails', { method: 'POST', body: '{}' })) {
    let patch: any
    try {
      const r = await fetch((env('RESEND_API_URL') || 'https://api.resend.com') + '/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json', 'Idempotency-Key': m.id },
        body: JSON.stringify({ from: env('EMAIL_FROM'), to: [m.recipient], ...render(m.type, m.order, env('SITE_URL')) }),
      })
      if (!r.ok) throw new Error(await r.text())
      patch = { status: 'sent', error: null }; sent++
    } catch (e) { patch = { status: 'failed', error: String(e).slice(0, 500) }; failed++ }
    await rest(`email_logs?id=eq.${m.id}`, { method: 'PATCH', body: JSON.stringify(patch) })
  }
  return Response.json({ sent, failed }, { headers: cors })
}

if (typeof Deno !== 'undefined' && Deno.serve) Deno.serve(handler)
