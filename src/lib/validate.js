const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE = /^(0|\+84)(3|5|7|8|9)\d{8}$/
const TAX = /^\d{10}(-?\d{3})?$/

// Giai đoạn 3: kiểm tra lại toàn bộ ở server, đây chỉ là kiểm tra phía trình duyệt.
export function validateOrder(f) {
  const e = {}, v = (k) => (f[k] ?? '').trim()
  if (!v('name')) e.name = 'Vui lòng nhập họ tên'
  if (!PHONE.test(v('phone').replace(/[\s.]/g, ''))) e.phone = 'Số điện thoại không hợp lệ'
  if (!EMAIL.test(v('email'))) e.email = 'Email không hợp lệ'
  if (!v('province')) e.province = 'Chọn tỉnh / thành phố'
  if (!v('ward')) e.ward = 'Nhập phường / xã'
  if (!v('address')) e.address = 'Vui lòng nhập địa chỉ'
  if (f.invoice) {
    if (!v('company')) e.company = 'Nhập tên công ty / tổ chức'
    if (!TAX.test(v('taxId'))) e.taxId = 'Mã số thuế gồm 10 hoặc 13 chữ số'
    if (!v('invoiceAddress')) e.invoiceAddress = 'Nhập địa chỉ xuất hóa đơn'
    if (!EMAIL.test(v('invoiceEmail'))) e.invoiceEmail = 'Email nhận hóa đơn không hợp lệ'
  }
  return e
}
