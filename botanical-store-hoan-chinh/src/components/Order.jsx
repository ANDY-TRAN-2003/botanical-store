import { useData } from '../lib/data'
import { vnd } from '../lib/store'

export const STATUS = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', preparing: 'Đang chuẩn bị', shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã huỷ', returned: 'Đã trả hàng' }
export const PAY = { pending: 'Chờ thanh toán', paid: 'Đã thanh toán', refunded: 'Đã hoàn tiền' }
export const METHOD = { cod: 'COD', bank: 'Chuyển khoản' }
export const INVOICE = { pending: 'Chờ xử lý', processing: 'Đang xử lý', issued: 'Đã phát hành' }
export const date = (d) => new Date(d).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })

export function BankBox({ order }) {
  const { bank, contact } = useData().settings
  if (order.payment_method !== 'bank' || order.payment_status !== 'pending' || ['cancelled', 'returned'].includes(order.status)) return null
  if (!bank.bin || !bank.number) return <p className="notice">Shop chưa cấu hình tài khoản nhận tiền. Vui lòng gọi {contact.phone} để nhận thông tin chuyển khoản cho đơn {order.code}.</p>
  const qr = `https://img.vietqr.io/image/${encodeURIComponent(bank.bin)}-${encodeURIComponent(bank.number)}-compact2.png?amount=${order.total}&addInfo=${order.code}&accountName=${encodeURIComponent(bank.holder)}`
  return <div className="card flex flex-col items-center gap-4 p-5 sm:flex-row">
    <img src={qr} alt="Mã VietQR chuyển khoản" className="w-52" />
    <dl className="text-sm">{[['Ngân hàng', bank.name], ['Chủ tài khoản', bank.holder], ['Số tài khoản', bank.number], ['Số tiền', vnd(order.total)], ['Nội dung', order.code]].map(([k, v]) => <div key={k} className="py-0.5"><dt className="inline text-ink/55">{k}: </dt><dd className="inline font-semibold">{v}</dd></div>)}<p className="mt-2 text-xs text-ink/55">Đơn được ghi nhận đã thanh toán sau khi shop đối chiếu.</p></dl>
  </div>
}

export default function OrderView({ order }) {
  return <div className="space-y-4">
    <div className="card p-5 text-sm">
      <p className="font-display text-xl font-extrabold text-forest">{order.code}</p><p className="text-ink/55">{date(order.created_at)}</p>
      <p className="mt-2">Trạng thái: <b className="text-leaf">{STATUS[order.status]}</b> · Thanh toán: {METHOD[order.payment_method]} ({PAY[order.payment_status]})</p>
      <p>{order.name} · {order.phone} · {order.email}</p><p>{order.address}</p>
      <ul className="mt-3 divide-y divide-mist border-y border-mist">{order.items.map((i) => <li key={i.sku} className="flex justify-between gap-3 py-2"><span>{i.qty} × {i.name}</span><span>{vnd(i.price * i.qty)}</span></li>)}</ul>
      <p className="mt-2 text-right">Tạm tính {vnd(order.subtotal)}{order.discount > 0 && ` · Giảm ${vnd(order.discount)}`} · Phí giao {vnd(order.shipping_fee)}</p>
      <p className="text-right font-display text-lg font-extrabold text-leaf">{vnd(order.total)}</p>
      {order.invoice && <p className="mt-3 border-t border-mist pt-3"><b>Hóa đơn</b> ({INVOICE[order.invoice.status]}): {order.invoice.company} · MST {order.invoice.tax_id} · {order.invoice.address} · {order.invoice.email}</p>}
    </div>
    <BankBox order={order} />
  </div>
}
