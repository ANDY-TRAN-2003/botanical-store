# BOTANICAL STORE

Website bán cây cảnh (React + Tailwind + Supabase) kèm trang quản trị tại /quan-tri.

Cài đặt và vận hành: xem **HUONG-DAN.md**.

    npm install
    npm run dev           # chưa có .env thì chạy chế độ xem thử (dữ liệu mẫu, không đặt hàng)
    npm run build         # bản triển khai, thư mục dist/
    npm run build:single  # một file HTML xem thử

- supabase/   SQL (bảng, RLS, hàm đặt hàng), sản phẩm mẫu, Edge Function gửi email
- src/        website và trang quản trị
- tests/      kiểm thử tự động trên database cục bộ
