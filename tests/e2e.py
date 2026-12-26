# 14 luồng trong brief, chạy trên database test. Dùng: bash tests/run.sh
import json, re, subprocess, urllib.request
from playwright.sync_api import sync_playwright, expect
B='http://localhost:4173'; errs=[]
def sql(q): return subprocess.check_output(['psql','-h','/tmp/bsdb','-p','5499','-U','postgres','-tAqc',q]).decode().strip()
def outbox(): return json.load(urllib.request.urlopen('http://localhost:54321/outbox'))
def ok(n,cond,info=''):
    print(('PASS' if cond else 'FAIL'),n,info); 
    if not cond: errs.append(n)
PNG=bytes.fromhex('89504e470d0a1a0a0000000d4948445200000001000000010806000000'+'1f15c4890000000d49444154789c626001000000ffff03000006000557bfabd40000000049454e44ae426082')

with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w=1280,h=900):
        g=b.new_context(viewport={'width':w,'height':h}).new_page()
        g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept()); g.set_default_timeout(8000)
        return g
    def buy(g,slug,pay,invoice):
        g.goto(f'{B}/san-pham/{slug}'); g.get_by_role('button',name='Thêm vào giỏ').first.click()
        g.goto(B+'/thanh-toan')
        for k,v in dict(name='Khách Thử',phone='0901234567',email=f'{pay}@test.vn',ward='Phường 1',address='12 Lê Lợi').items(): g.locator('#'+k).fill(v)
        g.locator('#province').select_option('Hà Nội')
        if pay=='bank': g.get_by_label('Chuyển khoản ngân hàng').check()
        if invoice:
            g.get_by_label('Tôi cần xuất hóa đơn').check()
            for k,v in dict(company='Công ty A',taxId='0101234567',invoiceEmail='kt@test.vn',invoiceAddress='1 Phố Huế').items(): g.locator('#'+k).fill(v)
        g.get_by_role('button',name='Đặt hàng').click()
        expect(g.get_by_role('heading',name='Đặt hàng thành công')).to_be_visible()
        return g.locator('p.font-display').first.inner_text()
    slug=lambda i: sql(f"select slug from products where slug='{i}'")
    stock=lambda i: int(sql(f"select stock from products where slug='{i}'"))

    g=page(); s0=stock('monstera-deliciosa')
    c1=buy(g,'monstera-deliciosa','cod',False)
    ok('T1 guest COD', sql(f"select payment_method||'/'||p.status from orders o join payments p on p.order_id=o.id where code='{c1}'")=='cod/pending' and stock('monstera-deliciosa')==s0-1, c1)
    ok('T4 không hóa đơn', sql(f"select count(*) from invoice_information i join orders o on o.id=i.order_id where code='{c1}'")=='0')
    ok('giỏ trống sau đặt', g.get_by_test_id('cart').inner_text().strip()=='')
    g2=page(); c2=buy(g2,'luoi-ho','bank',True)
    ok('T2 guest chuyển khoản', sql(f"select p.status from payments p join orders o on o.id=p.order_id where code='{c2}'")=='pending' and g2.get_by_alt_text('Mã VietQR chuyển khoản').count()==0, 'chưa cấu hình ngân hàng -> không QR')
    ok('T3 hóa đơn', sql(f"select company||tax_id from invoice_information i join orders o on o.id=i.order_id where code='{c2}'")=='Công ty A0101234567')
    g2.wait_for_timeout(1500); box=outbox()
    mine=[m for m in box if c1 in m['subject']]
    ok('T5 email xác nhận', any(m['to']==['cod@test.vn'] and 'Monstera' in m['html'] and 'Phí giao hàng' in m['html'] for m in mine))
    ok('T6 email đơn mới cho admin', any(m['to']==['tranvietphuc023@gmail.com'] for m in mine))

    a=page(); a.goto(B+'/dang-ky')
    a.get_by_label('Họ và tên').fill('Chủ Shop'); a.get_by_label('Email').fill('admin@test.vn'); a.get_by_label('Mật khẩu (từ 8 ký tự)').fill('matkhau123'); a.get_by_role('button',name='Đăng ký').click()
    expect(a.get_by_role('link',name='Vào tài khoản')).to_be_visible()
    a.goto(B+'/quan-tri'); ok('T13 customer bị chặn admin', a.get_by_text('không có quyền quản trị').is_visible() or a.get_by_text('không có quyền quản trị').wait_for() is None)
    sql("update profiles set role='admin' where id=(select id from auth.users where email='admin@test.vn')")
    a.goto(B+'/quan-tri'); expect(a.get_by_role('heading',name='Tổng quan')).to_be_visible()
    ok('admin thấy thông báo đơn mới', a.get_by_text('đơn hàng đang chờ xác nhận').is_visible() or a.get_by_text('đơn hàng đang chờ xác nhận').wait_for() is None)

    a.get_by_role('link',name='Sản phẩm',exact=True).click(); a.get_by_role('button',name='Thêm sản phẩm').click()
    a.get_by_label('Tên sản phẩm').fill('Cây Thử Nghiệm'); a.get_by_label('SKU').fill('TEST-01')
    cat=sql("select id from categories where slug='indoor-plants'"); a.get_by_label('Danh mục',exact=True).select_option(cat)
    a.get_by_label('Giá (đ)',exact=True).fill('123000'); a.get_by_label('Tồn kho',exact=True).fill('7'); a.get_by_role('button',name='Lưu').click()
    a.get_by_label('Tải ảnh sản phẩm').set_input_files({'name':'a.png','mimeType':'image/png','buffer':PNG}); expect(a.get_by_text('Đã tải ảnh',exact=True)).to_be_visible()
    s=page(); s.goto(B+'/cua-hang?q=thu%20nghiem')
    ok('T7 thêm sản phẩm', s.get_by_role('link',name='Cây Thử Nghiệm').count()>0 or s.get_by_role('link',name='Cây Thử Nghiệm').first.wait_for() is None)
    a.get_by_label('Giá (đ)',exact=True).fill('99000'); a.get_by_role('button',name='Lưu').click(); expect(a.get_by_role('status').filter(has_text='Đã lưu')).to_be_visible()
    s.reload(); expect(s.get_by_text('99.000₫')).to_be_visible(); ok('T8 sửa sản phẩm',True)
    a.get_by_role('row',name=re.compile('Cây Thử Nghiệm')).get_by_role('button',name='Ẩn').click(); a.wait_for_timeout(600)
    s.reload(); expect(s.get_by_text('Không tìm thấy sản phẩm')).to_be_visible(); ok('T9 ẩn sản phẩm',True)
    a.get_by_role('row',name=re.compile('Cây Thử Nghiệm')).get_by_role('button',name='Xoá').click(); a.wait_for_timeout(600)
    ok('T9 xoá sản phẩm', sql("select count(*) from products where sku='TEST-01'")=='0')

    a.goto(B+'/quan-tri/mang-xa-hoi'); a.get_by_label('Facebook URL').fill('https://facebook.com/vidu'); a.get_by_role('button',name='Lưu').click(); expect(a.get_by_role('status').filter(has_text='Đã lưu')).to_be_visible()
    a.goto(B+'/quan-tri/lien-he'); a.get_by_label('Địa chỉ cửa hàng').fill('5 Đường Cây Xanh'); a.get_by_role('button',name='Lưu').click(); expect(a.get_by_role('status').filter(has_text='Đã lưu')).to_be_visible()
    s.goto(B+'/lien-he'); expect(s.get_by_text('5 Đường Cây Xanh')).to_be_visible()
    ok('T10 liên hệ & social', s.locator('a[href="https://facebook.com/vidu"]').count()>0)
    a.goto(B+'/quan-tri/cai-dat')
    for k,v in [('Mã ngân hàng VietQR','970436'),('Tên ngân hàng','Ngân hàng thử'),('Chủ tài khoản','CHU SHOP'),('Số tài khoản','000111222')]: a.get_by_label(k).fill(v)
    a.get_by_role('button',name='Lưu').first.click(); expect(a.get_by_role('status').filter(has_text='Đã lưu')).to_be_visible()
    s.goto(B+'/tra-cuu'); s.get_by_label('Mã đơn hàng').fill(c2); s.get_by_label('Số điện thoại hoặc email').fill('0999999999'); s.get_by_role('button',name='Tra cứu').click()
    expect(s.get_by_text('Không tìm thấy đơn')).to_be_visible(); ok('T12 sai thông tin bị từ chối',True)
    s.get_by_label('Số điện thoại hoặc email').fill('0901234567'); s.get_by_role('button',name='Tra cứu').click()
    expect(s.get_by_alt_text('Mã VietQR chuyển khoản')).to_be_visible(); ok('T12 tra cứu đúng + VietQR', c2 in s.get_by_alt_text('Mã VietQR chuyển khoản').get_attribute('src'))

    a.goto(B+'/quan-tri/don-hang'); a.get_by_role('row',name=re.compile(c2)).get_by_role('button',name='Chi tiết').click()
    a.get_by_role('button',name='Xác nhận đã thanh toán').click(); expect(a.get_by_role('status').filter(has_text='Đã xác nhận thanh toán')).to_be_visible()
    a.get_by_role('button',name='Đang giao',exact=True).click(); expect(a.get_by_role('status').filter(has_text='Đã cập nhật')).to_be_visible(); a.wait_for_timeout(1500)
    subs=[m['subject'] for m in outbox() if c2 in m['subject']]
    ok('T11 email trạng thái', any('đang được giao' in x for x in subs) and any('Đã nhận thanh toán' in x for x in subs), str(len(subs)))
    before=stock('monstera-deliciosa'); a.goto(B+'/quan-tri/don-hang'); a.get_by_role('row',name=re.compile(c1)).get_by_role('button',name='Chi tiết').click(); a.get_by_role('button',name='Huỷ đơn').click()
    expect(a.get_by_role('status').filter(has_text='Đã cập nhật')).to_be_visible(); ok('huỷ đơn hoàn kho', stock('monstera-deliciosa')==before+1)

    routes=['','san-pham','danh-muc','don-hang','khach-hang','kho','thanh-toan','hoa-don','danh-gia','ma-giam-gia','email','trang-chu','noi-dung','lien-he','mang-xa-hoi','bao-cao','cai-dat']
    m=page(390,844); m.goto(B+'/tai-khoan'); m.get_by_label('Email').fill('admin@test.vn'); m.get_by_label('Mật khẩu').fill('matkhau123'); m.get_by_role('button',name='Đăng nhập').click(); expect(m.get_by_role('heading',name='Tài khoản của tôi')).to_be_visible()
    bad=[]
    for r in ['quan-tri/'+x for x in routes]+['','cua-hang','thanh-toan','tai-khoan','tra-cuu','gio-hang']:
        m.goto(f'{B}/{r}'); m.wait_for_timeout(500)
        o=m.evaluate('document.documentElement.scrollWidth-innerWidth')
        if o>0: bad.append((r,o))
    ok('T14 mobile không tràn (23 trang)', not bad, str(bad))
    a.goto(B+'/quan-tri'); a.wait_for_timeout(800); a.screenshot(path='/tmp/admin.png')
    a.goto(B+'/quan-tri/san-pham'); a.wait_for_timeout(800); a.screenshot(path='/tmp/admin2.png')
    b.close()
print('LỖI:',errs)
