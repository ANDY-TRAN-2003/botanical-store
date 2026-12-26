# Kiểm tra phân quyền trực tiếp qua API bằng khoá anon và tài khoản khách
A=$(cat /tmp/anon); H="http://localhost:54321"
t(){ echo "-- $1"; shift; curl -s -w ' [%{http_code}]\n' "$@" | head -c 200; echo; }
for x in orders customers payments invoice_information coupons email_logs inventory_logs profiles; do t "anon đọc $x" -H "Authorization: Bearer $A" "$H/rest/v1/$x?select=*&limit=1"; done
t "anon sửa giá" -X PATCH -H "Authorization: Bearer $A" -H 'Prefer: return=representation' -H 'Content-Type: application/json' -d '{"price":1}' "$H/rest/v1/products?sku=eq.BS-LUOI-HO"
t "anon gọi claim_emails" -X POST -H "Authorization: Bearer $A" -H 'Content-Type: application/json' -d '{}' "$H/rest/v1/rpc/claim_emails"
t "anon gọi admin_stats" -X POST -H "Authorization: Bearer $A" -H 'Content-Type: application/json' -d '{}' "$H/rest/v1/rpc/admin_stats"
C=$(curl -s -X POST $H/auth/v1/signup -d '{"email":"c2@test.vn","password":"matkhau123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).access_token')
t "khách tự nâng quyền" -X PATCH -H "Authorization: Bearer $C" -H 'Content-Type: application/json' -d '{"role":"admin"}' "$H/rest/v1/profiles?full_name=eq."
t "khách xem đơn người khác" -H "Authorization: Bearer $C" "$H/rest/v1/orders?select=code"
t "khách đổi trạng thái đơn" -X POST -H "Authorization: Bearer $C" -H 'Content-Type: application/json' -d '{"p_order":"00000000-0000-0000-0000-000000000000","p_status":"delivered"}' "$H/rest/v1/rpc/admin_set_order_status"
