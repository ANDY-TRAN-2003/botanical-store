-- BOTANICAL STORE: bảng, phân quyền (RLS) và hàm nghiệp vụ. Chạy 1 lần trong Supabase SQL Editor.
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '', phone text not null default '',
  role text not null default 'customer' check (role in ('customer','admin')),
  addresses jsonb not null default '[]', wishlist jsonb not null default '[]',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references categories on delete restrict,
  slug text not null unique, name text not null check (name <> ''), title text not null default '',
  description text not null default '', image_url text, art text not null default 'monstera',
  sort_order int not null default 0, is_visible boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories on delete restrict,
  slug text not null unique, sku text not null unique, name text not null check (name <> ''),
  description text not null default '', price int not null check (price >= 0),
  sale_price int check (sale_price >= 0), stock int not null default 0 check (stock >= 0),
  specs jsonb not null default '{}', tags text[] not null default '{}', art text not null default 'monstera',
  is_visible boolean not null default true, sold_count int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (sale_price is null or sale_price < price));
create index on products (category_id);

create table product_images (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references products on delete cascade,
  url text not null, path text, sort_order int not null default 0, created_at timestamptz not null default now());
create index on product_images (product_id);

create table customers (
  id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete set null,
  name text not null, email text not null, phone text not null, address text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (email, phone));

create table coupons (
  code text primary key check (code = upper(code) and code <> ''),
  type text not null default 'percent' check (type in ('percent','fixed')),
  value int not null check (value > 0), min_total int not null default 0,
  max_uses int, used_count int not null default 0, expires_at timestamptz,
  active boolean not null default true, created_at timestamptz not null default now(),
  check (type <> 'percent' or value <= 100));

create table orders (
  id uuid primary key default gen_random_uuid(), code text not null unique,
  request_id uuid not null unique,
  customer_id uuid not null references customers on delete restrict,
  user_id uuid references auth.users on delete set null,
  name text not null, phone text not null, email text not null,
  province text not null, ward text not null, address text not null, note text not null default '',
  payment_method text not null check (payment_method in ('cod','bank')),
  status text not null default 'pending' check (status in ('pending','confirmed','preparing','shipping','delivered','cancelled','returned')),
  subtotal int not null, discount int not null default 0, shipping_fee int not null, total int not null,
  coupon_code text, admin_note text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on orders (created_at desc);
create index on orders (status);
create index on orders (user_id);
create index on orders (customer_id);
create index on orders (phone, created_at);

create table order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete restrict,
  product_id uuid references products on delete set null,
  name text not null, sku text not null, price int not null, qty int not null check (qty > 0),
  created_at timestamptz not null default now());
create index on order_items (order_id);
create index on order_items (product_id);

create table payments (
  id uuid primary key default gen_random_uuid(), order_id uuid not null unique references orders on delete restrict,
  method text not null check (method in ('cod','bank')), amount int not null,
  status text not null default 'pending' check (status in ('pending','paid','refunded')),
  confirmed_at timestamptz, confirmed_by uuid,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table invoice_information (
  id uuid primary key default gen_random_uuid(), order_id uuid not null unique references orders on delete restrict,
  company text not null, tax_id text not null, address text not null, email text not null,
  status text not null default 'pending' check (status in ('pending','processing','issued')),
  note text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table reviews (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references products on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  author text not null check (length(author) between 1 and 60),
  rating int not null check (rating between 1 and 5), comment text not null default '' check (length(comment) <= 1000),
  approved boolean not null default false, created_at timestamptz not null default now(),
  unique (product_id, user_id));

create table store_settings (key text primary key, value jsonb not null, is_public boolean not null default true, updated_at timestamptz not null default now());
create table website_content (key text primary key, value jsonb not null, updated_at timestamptz not null default now());

create table inventory_logs (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references products on delete cascade,
  change int not null, stock_after int not null, reason text not null,
  order_id uuid references orders on delete set null, actor uuid,
  created_at timestamptz not null default now());
create index on inventory_logs (product_id, created_at desc);

create table email_logs (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete cascade,
  type text not null check (type in ('confirmation','admin_new','payment','processing','shipping','completed','cancelled')),
  recipient text not null, status text not null default 'queued' check (status in ('queued','sending','sent','failed')),
  attempts int not null default 0, error text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on email_logs (status, created_at);

-- updated_at
create function touch() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['profiles','categories','products','customers','orders','payments','invoice_information','store_settings','website_content','email_logs'] loop
    execute format('create trigger touch before update on %I for each row execute function touch()', t);
  end loop; end $$;

-- Không cho xoá cứng đơn hàng
create function no_delete() returns trigger language plpgsql as $$ begin raise exception 'Không được xoá đơn hàng, hãy huỷ đơn'; end $$;
create trigger orders_no_delete before delete on orders for each row execute function no_delete();

create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name','')) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create function is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

-- Sửa tồn kho trực tiếp (form sản phẩm) cũng được ghi lịch sử
create function log_stock() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.stock <> old.stock then
    insert into inventory_logs (product_id, change, stock_after, reason, order_id, actor)
    values (new.id, new.stock - case when tg_op = 'INSERT' then 0 else old.stock end, new.stock,
      coalesce(nullif(current_setting('app.stock_reason', true), ''), case when tg_op = 'INSERT' then 'Tạo sản phẩm' else 'Sửa sản phẩm' end),
      nullif(current_setting('app.stock_order', true), '')::uuid, auth.uid());
  end if;
  return new;
end $$;
create trigger products_log_stock after insert or update of stock on products for each row execute function log_stock();

create function queue_email(p_order uuid, p_type text) returns void language plpgsql security definer set search_path = public as $$
declare v_to text;
begin
  if p_type = 'admin_new' then select value->>'admin_email' into v_to from store_settings where key = 'admin';
  else select email into v_to from orders where id = p_order; end if;
  if coalesce(v_to,'') <> '' then insert into email_logs (order_id, type, recipient) values (p_order, p_type, v_to); end if;
end $$;

create function coupon_discount(p_code text, p_subtotal int) returns int language plpgsql stable security definer set search_path = public as $$
declare c coupons;
begin
  select * into c from coupons where code = upper(trim(p_code)) and active
    and (expires_at is null or expires_at > now()) and (max_uses is null or used_count < max_uses);
  if not found then raise exception 'Mã giảm giá không hợp lệ hoặc đã hết hạn'; end if;
  if p_subtotal < c.min_total then raise exception 'Đơn tối thiểu % đ để dùng mã này', c.min_total; end if;
  return least(p_subtotal, case when c.type = 'percent' then round(p_subtotal * c.value / 100.0)::int else c.value end);
end $$;

-- Dữ liệu trả cho khách (trang thành công / tra cứu); không gồm ghi chú nội bộ
create function order_json(p_id uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', o.code, 'created_at', o.created_at, 'status', o.status, 'name', o.name, 'phone', o.phone, 'email', o.email,
    'address', concat_ws(', ', o.address, o.ward, o.province), 'payment_method', o.payment_method, 'payment_status', p.status,
    'subtotal', o.subtotal, 'discount', o.discount, 'shipping_fee', o.shipping_fee, 'total', o.total,
    'items', (select jsonb_agg(jsonb_build_object('name', name, 'sku', sku, 'price', price, 'qty', qty) order by name) from order_items where order_id = o.id),
    'invoice', (select jsonb_build_object('company', company, 'tax_id', tax_id, 'address', address, 'email', email, 'status', status) from invoice_information where order_id = o.id))
  from orders o join payments p on p.order_id = o.id where o.id = p_id
$$;

-- Đặt hàng: giá, tồn kho, giảm giá, phí ship đều tính ở server. Tồn kho được giữ ngay khi đặt.
create function place_order(payload jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_name text := trim(coalesce(payload->>'name','')); v_email text := lower(trim(coalesce(payload->>'email','')));
  v_phone text := regexp_replace(coalesce(payload->>'phone',''), '[\s.]', '', 'g');
  v_province text := trim(coalesce(payload->>'province','')); v_ward text := trim(coalesce(payload->>'ward',''));
  v_address text := trim(coalesce(payload->>'address','')); v_method text := payload->>'payment';
  v_req uuid := (payload->>'request_id')::uuid; inv jsonb := payload->'invoice';
  email_re constant text := '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$';
  v_order uuid := gen_random_uuid(); v_code text; v_customer uuid; v_sub int := 0; v_disc int := 0; v_ship int; v_coupon text; s jsonb;
  it record; pr products;
begin
  select id into v_order from orders where request_id = v_req;  -- bấm 2 lần không tạo 2 đơn
  if found then return order_json(v_order); end if;
  v_order := gen_random_uuid();
  v_phone := regexp_replace(v_phone, '^\+84', '0');
  if v_name = '' or length(v_name) > 100 then raise exception 'Họ tên không hợp lệ'; end if;
  if v_phone !~ '^0(3|5|7|8|9)[0-9]{8}$' then raise exception 'Số điện thoại không hợp lệ'; end if;
  if v_email !~ email_re then raise exception 'Email không hợp lệ'; end if;
  if v_province = '' or v_ward = '' or v_address = '' or length(v_address) > 300 then raise exception 'Địa chỉ không hợp lệ'; end if;
  if v_method is null or v_method not in ('cod','bank') then raise exception 'Phương thức thanh toán không hợp lệ'; end if;
  if length(coalesce(payload->>'note','')) > 1000 then raise exception 'Ghi chú quá dài'; end if;
  if jsonb_typeof(inv) = 'object' then
    if trim(coalesce(inv->>'company','')) = '' or trim(coalesce(inv->>'address','')) = ''
      or coalesce(inv->>'tax_id','') !~ '^[0-9]{10}(-?[0-9]{3})?$' or coalesce(inv->>'email','') !~ email_re
    then raise exception 'Thông tin hóa đơn chưa hợp lệ'; end if;
  end if;
  if jsonb_typeof(payload->'items') is distinct from 'array' or jsonb_array_length(payload->'items') not between 1 and 50 then raise exception 'Giỏ hàng không hợp lệ'; end if;
  if (select count(*) from orders where phone = v_phone and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Bạn đặt quá nhiều đơn trong thời gian ngắn, vui lòng thử lại sau'; end if;

  insert into customers (user_id, name, email, phone, address) values (auth.uid(), v_name, v_email, v_phone, concat_ws(', ', v_address, v_ward, v_province))
    on conflict (email, phone) do update set user_id = coalesce(customers.user_id, excluded.user_id)
    returning id into v_customer;
  v_code := 'BS' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYMMDD') || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into orders (id, code, request_id, customer_id, user_id, name, phone, email, province, ward, address, note, payment_method, subtotal, shipping_fee, total)
  values (v_order, v_code, v_req, v_customer, auth.uid(), v_name, v_phone, v_email, v_province, v_ward, v_address, coalesce(payload->>'note',''), v_method, 0, 0, 0);

  perform set_config('app.stock_reason', 'Đặt hàng ' || v_code, true), set_config('app.stock_order', v_order::text, true);
  for it in select (e->>'id')::uuid id, sum((e->>'qty')::int)::int qty from jsonb_array_elements(payload->'items') e group by 1 order by 1 loop
    select p.* into pr from products p join categories c on c.id = p.category_id where p.id = it.id and p.is_visible and c.is_visible for update of p;
    if not found then raise exception 'Có sản phẩm không còn được bán, hãy kiểm tra lại giỏ hàng'; end if;
    if it.qty is null or it.qty < 1 then raise exception 'Số lượng không hợp lệ'; end if;
    if it.qty > pr.stock then raise exception '% chỉ còn % sản phẩm', pr.name, pr.stock; end if;
    update products set stock = stock - it.qty, sold_count = sold_count + it.qty where id = pr.id;
    insert into order_items (order_id, product_id, name, sku, price, qty) values (v_order, pr.id, pr.name, pr.sku, coalesce(pr.sale_price, pr.price), it.qty);
    v_sub := v_sub + coalesce(pr.sale_price, pr.price) * it.qty;
  end loop;
  perform set_config('app.stock_reason', '', true), set_config('app.stock_order', '', true);

  if coalesce(trim(payload->>'coupon'),'') <> '' then
    v_coupon := upper(trim(payload->>'coupon'));
    perform 1 from coupons where code = v_coupon for update;
    v_disc := coupon_discount(v_coupon, v_sub);
    update coupons set used_count = used_count + 1 where code = v_coupon;
  end if;
  select value into s from store_settings where key = 'shipping';
  v_ship := case when v_sub - v_disc >= coalesce((s->>'freeFrom')::int, 2147483647) then 0 else coalesce((s->>'fee')::int, 0) end;
  update orders set subtotal = v_sub, discount = v_disc, coupon_code = v_coupon, shipping_fee = v_ship, total = v_sub - v_disc + v_ship where id = v_order;
  insert into payments (order_id, method, amount) values (v_order, v_method, v_sub - v_disc + v_ship);
  if jsonb_typeof(inv) = 'object' then
    insert into invoice_information (order_id, company, tax_id, address, email)
    values (v_order, trim(inv->>'company'), inv->>'tax_id', trim(inv->>'address'), inv->>'email');
  end if;
  perform queue_email(v_order, 'confirmation'); perform queue_email(v_order, 'admin_new');
  return order_json(v_order);
end $$;

create function track_order(p_code text, p_contact text) returns jsonb language sql stable security definer set search_path = public as $$
  select order_json(id) from orders where code = upper(trim(p_code))
    and (email = lower(trim(p_contact)) or phone = regexp_replace(regexp_replace(p_contact, '[\s.]', '', 'g'), '^\+84', '0'))
$$;

create function admin_set_order_status(p_order uuid, p_status text) returns void language plpgsql security definer set search_path = public as $$
declare o orders; flow constant text[] := array['pending','confirmed','preparing','shipping','delivered']; it record;
begin
  if not is_admin() then raise exception 'Không có quyền'; end if;
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'Không tìm thấy đơn'; end if;
  if not (
    (p_status = 'cancelled' and o.status in ('pending','confirmed','preparing','shipping')) or
    (p_status = 'returned' and o.status in ('shipping','delivered')) or
    coalesce(array_position(flow, p_status) > array_position(flow, o.status), false)
  ) then raise exception 'Không thể chuyển trạng thái này'; end if;
  update orders set status = p_status where id = p_order;
  if p_status in ('cancelled','returned') then  -- trạng thái cuối nên chỉ hoàn kho 1 lần
    perform set_config('app.stock_reason', 'Hoàn kho ' || o.code, true), set_config('app.stock_order', o.id::text, true);
    for it in select product_id, qty from order_items where order_id = p_order and product_id is not null order by product_id loop
      update products set stock = stock + it.qty, sold_count = greatest(0, sold_count - it.qty) where id = it.product_id;
    end loop;
    perform set_config('app.stock_reason', '', true), set_config('app.stock_order', '', true);
  end if;
  if p_status = 'preparing' then perform queue_email(p_order, 'processing');
  elsif p_status = 'shipping' then perform queue_email(p_order, 'shipping');
  elsif p_status = 'delivered' then perform queue_email(p_order, 'completed');
  elsif p_status = 'cancelled' then perform queue_email(p_order, 'cancelled'); end if;
end $$;

create function admin_set_payment(p_order uuid, p_status text) returns void language plpgsql security definer set search_path = public as $$
declare old text;
begin
  if not is_admin() then raise exception 'Không có quyền'; end if;
  select status into old from payments where order_id = p_order for update;
  update payments set status = p_status, confirmed_at = now(), confirmed_by = auth.uid() where order_id = p_order;
  if p_status = 'paid' and old <> 'paid' then perform queue_email(p_order, 'payment'); end if;
end $$;

create function admin_adjust_stock(p_product uuid, p_change int, p_reason text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Không có quyền'; end if;
  if p_change = 0 or trim(coalesce(p_reason,'')) = '' then raise exception 'Nhập số lượng và lý do'; end if;
  perform set_config('app.stock_reason', p_reason, true);
  update products set stock = stock + p_change where id = p_product;
  perform set_config('app.stock_reason', '', true);
end $$;

create view customer_stats with (security_invoker = true) as
  select c.*, count(o.id) filter (where o.status not in ('cancelled','returned'))::int as order_count,
    coalesce(sum(o.total) filter (where o.status not in ('cancelled','returned')), 0)::bigint as total_spent
  from customers c left join orders o on o.customer_id = c.id group by c.id;

-- Doanh thu = đơn đã giao hoặc đã thanh toán, trừ đơn huỷ / hoàn
create function admin_stats(p_from date default current_date - 29, p_to date default current_date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not is_admin() then raise exception 'Không có quyền'; end if;
  with o as (select o.*, (o.created_at at time zone 'Asia/Ho_Chi_Minh')::date d,
      (o.status not in ('cancelled','returned') and (o.status = 'delivered' or p.status = 'paid')) earned
    from orders o join payments p on p.order_id = o.id),
  threshold as (select coalesce((select (value->>'low_stock')::int from store_settings where key = 'admin'), 5) n)
  select jsonb_build_object(
    'revenue', (select coalesce(sum(total),0) from o where earned),
    'orders', (select count(*) from o), 'pending', (select count(*) from o where status = 'pending'),
    'completed', (select count(*) from o where status = 'delivered'),
    'customers', (select count(*) from customers), 'products', (select count(*) from products),
    'low_stock', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'stock', stock) order by stock), '[]') from products, threshold where stock <= n),
    'daily', (select jsonb_agg(jsonb_build_object('label', to_char(g,'DD/MM'), 'value', coalesce((select sum(total) from o where earned and d = g::date),0)) order by g)
              from generate_series(p_from::timestamp, p_to::timestamp, '1 day') g),
    'monthly', (select jsonb_agg(jsonb_build_object('label', to_char(g,'MM/YY'), 'value', coalesce((select sum(total) from o where earned and date_trunc('month', d::timestamp) = g),0)) order by g)
              from generate_series(date_trunc('month', p_to::timestamp) - interval '11 months', date_trunc('month', p_to::timestamp), '1 month') g),
    'status', (select coalesce(jsonb_agg(jsonb_build_object('label', status, 'value', n)), '[]') from (select status, count(*) n from o where d between p_from and p_to group by status) x),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('label', name, 'value', q)), '[]') from
      (select i.name, sum(i.qty) q from order_items i join o on o.id = i.order_id where o.status not in ('cancelled','returned') and o.d between p_from and p_to group by i.name order by q desc limit 8) x)
  ) into r;
  return r;
end $$;

-- Hàng đợi email: chỉ Edge Function (service_role) được gọi
create function claim_emails(p_limit int default 10) returns jsonb language sql security definer set search_path = public as $$
  with picked as (
    update email_logs set status = 'sending', attempts = attempts + 1 where id in (
      select id from email_logs where status = 'queued' or (status = 'sending' and updated_at < now() - interval '10 minutes')
      order by created_at limit p_limit for update skip locked)
    returning *)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'type', type, 'recipient', recipient, 'order', order_json(order_id))), '[]') from picked
$$;

-- ===== Row Level Security =====
do $$ declare t text; begin
  foreach t in array array['profiles','categories','products','product_images','orders','order_items','payments','customers','reviews','coupons','store_settings','invoice_information','inventory_logs','website_content','email_logs'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
  foreach t in array array['categories','products','product_images','reviews','coupons','store_settings','website_content','customers'] loop
    execute format('create policy admin_all on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
  -- Đơn hàng và dữ liệu liên quan: admin chỉ đọc; thay đổi qua hàm
  foreach t in array array['profiles','orders','order_items','payments','inventory_logs','email_logs','invoice_information'] loop
    execute format('create policy admin_read on %I for select using (is_admin())', t);
  end loop;
end $$;
create policy public_read on categories for select using (is_visible);
create policy public_read on products for select using (is_visible and exists (select 1 from categories c where c.id = category_id and c.is_visible));
create policy public_read on product_images for select using (exists (select 1 from products p where p.id = product_id));
create policy public_read on reviews for select using (approved or user_id = auth.uid());
create policy own_insert on reviews for insert with check (user_id = auth.uid() and not approved);
create policy public_read on store_settings for select using (is_public);
create policy public_read on website_content for select using (true);
create policy own_read on profiles for select using (id = auth.uid());
create policy own_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy own_read on orders for select using (user_id = auth.uid());
create policy own_read on order_items for select using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy own_read on payments for select using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy own_read on invoice_information for select using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy admin_update on orders for update using (is_admin()) with check (is_admin());
create policy admin_update on invoice_information for update using (is_admin()) with check (is_admin());
create policy admin_update on email_logs for update using (is_admin()) with check (is_admin());

-- Quyền theo cột: khách không tự nâng role; admin không sửa được số tiền đơn hàng
revoke insert, update, delete on profiles, orders from anon, authenticated;
grant update (full_name, phone, addresses, wishlist) on profiles to authenticated;
grant update (admin_note) on orders to authenticated;

revoke execute on function queue_email(uuid,text), order_json(uuid), claim_emails(int) from public, anon, authenticated;
grant execute on function claim_emails(int) to service_role;

-- ===== Storage cho ảnh =====
insert into storage.buckets (id, name, public) values ('media','media', true) on conflict do nothing;
create policy media_read on storage.objects for select using (bucket_id = 'media');
create policy media_admin on storage.objects for all using (bucket_id = 'media' and is_admin()) with check (bucket_id = 'media' and is_admin());
