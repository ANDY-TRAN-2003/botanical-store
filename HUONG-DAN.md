# BOTANICAL STORE: hướng dẫn cài đặt và vận hành

Làm theo thứ tự 1 → 6. Cần tài khoản Supabase, Netlify, Resend và một tên miền để gửi email.

## 1. Supabase (database, đăng nhập, ảnh)
1. Tạo project tại supabase.com.
2. Mở **SQL Editor**, chạy lần lượt `supabase/migrations/001_schema.sql` rồi `002_seed.sql`.
3. (Chỉ để chạy thử) chạy `supabase/sample_products.sql`. Không chạy trên cửa hàng thật.
4. **Project Settings > API**: chép *Project URL* và *anon public key*.
5. **Authentication > URL Configuration**: Site URL = địa chỉ website; Redirect URLs thêm `https://ten-mien-cua-ban/tai-khoan`.

## 2. Netlify (đưa website lên mạng)
1. Đưa mã nguồn lên GitHub, chọn **Add new site > Import** trên Netlify (đã có `netlify.toml`).
2. **Environment variables**:

| Biến | Giá trị |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | anon public key |
| `SITE_URL` | `https://ten-mien-cua-ban` |

3. Deploy. Sau khi đổi biến phải deploy lại.

Chạy trên máy: chép `.env.example` thành `.env`, điền, rồi `npm install && npm run dev`.

Không bao giờ đưa `service_role` key vào Netlify hay mã nguồn.

## 3. Tài khoản Admin
1. Vào website, **Đăng ký** bằng email của bạn (mật khẩu do bạn tự đặt) và xác nhận qua email.
2. Trong SQL Editor, thay email rồi chạy:

```sql
update profiles set role = 'admin'
where id = (select id from auth.users where email = 'email-cua-ban@example.com');
```
3. Đăng nhập lại, vào `/quan-tri`.

## 4. Email (Resend)
1. Tạo tài khoản resend.com, **xác minh tên miền** của bạn. Chưa xác minh thì Resend chỉ gửi được tới email của chính bạn, khách sẽ không nhận được.
2. Tạo API key.
3. Triển khai hàm gửi thư:

```bash
npx supabase login
npx supabase link --project-ref MA_PROJECT
npx supabase secrets set RESEND_API_KEY=... EMAIL_FROM="BOTANICAL STORE <don-hang@ten-mien>" SITE_URL=https://ten-mien
npx supabase functions deploy send-email
```
4. Đặt thử một đơn, xem **Admin > Email**. Trạng thái phải là `sent`. Email `queued` hoặc `failed` gửi lại được tại đây.
5. Nên cấu hình Resend làm SMTP trong **Authentication > SMTP** để thư xác nhận tài khoản và đặt lại mật khẩu không bị giới hạn.

## 5. Thanh toán
- **COD**: dùng được ngay.
- **Chuyển khoản / VietQR**: Admin > Cài đặt, nhập mã BIN ngân hàng (tra tại api.vietqr.io/v2/banks), tên, chủ tài khoản, số tài khoản. Quét thử QR bằng app ngân hàng trước khi bán.
- Đơn chuyển khoản luôn ở "Chờ thanh toán" cho đến khi bạn đối chiếu sao kê và bấm **Xác nhận đã thanh toán**. Chưa có đối soát tự động.

## 6. Trước khi bán thật
- Nhập sản phẩm và ảnh thật; xoá sản phẩm mẫu.
- Admin > Liên hệ, Mạng xã hội, Cài đặt (phí giao hàng đang tạm đặt 30.000đ, miễn phí từ 500.000đ).
- Admin > Nội dung: rà lại Giới thiệu và 3 trang chính sách (đang là bản nháp).
- Mã `BOTANIC10` chỉ có ở bản xem thử; tạo mã thật tại Admin > Mã giảm giá.

## Quy tắc vận hành
- Tồn kho được trừ ngay khi khách đặt; huỷ đơn hoặc trả hàng thì tự hoàn kho. Hàng trả bị hỏng: trừ lại ở Admin > Kho.
- Đơn hàng không xoá được, chỉ huỷ.
- Hóa đơn: hệ thống chỉ lưu thông tin và trạng thái, **không phát hành hóa đơn điện tử**. Muốn tự động cần tích hợp API nhà cung cấp hóa đơn.

## Checklist kiểm thử trên website thật
- [ ] Mua không đăng nhập bằng COD
- [ ] Mua bằng chuyển khoản, quét được QR, đúng số tiền và nội dung
- [ ] Đơn có và không có hóa đơn
- [ ] Khách nhận email xác nhận; shop nhận email đơn mới
- [ ] Thêm, sửa, ẩn, xoá sản phẩm (có tải ảnh)
- [ ] Sửa liên hệ, mạng xã hội
- [ ] Đổi trạng thái đơn, khách nhận email
- [ ] Tra cứu đơn đúng và sai thông tin
- [ ] Tài khoản khách không vào được `/quan-tri`
- [ ] Quên mật khẩu
- [ ] Xem trên điện thoại

## Kiểm thử tự động (tuỳ chọn, cho lập trình viên)
`PGRST=/duong-dan/postgrest bash tests/run.sh` chạy trên Linux có PostgreSQL, PostgREST, Node 22+ và Playwright, dưới quyền root. Đăng nhập, lưu ảnh và Resend trong bài test là **giả lập**.

## Giới hạn hiện tại
- Chống spam đơn chỉ theo số điện thoại (5 đơn / 10 phút). Nếu bị lạm dụng nên thêm CAPTCHA.
- Ảnh tải lên không được tự nén; nên giảm kích thước trước khi tải (tối đa 5 MB).
- Thẻ Open Graph dùng chung cho toàn site, chưa riêng từng sản phẩm.
- Admin tải tối đa 1000 đơn gần nhất ở danh sách đơn và file CSV.
- Form liên hệ và đăng ký bản tin mở ứng dụng email của khách.
