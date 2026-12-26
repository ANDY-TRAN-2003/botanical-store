// DỮ LIỆU MẪU cho Giai đoạn 1 (tên, giá, tồn kho đều là ví dụ).
// Giai đoạn 2 thay bằng truy vấn Supabase, giữ nguyên tên trường.
export const CATEGORIES = [
  { slug: 'plants', name: 'Cây cảnh', title: 'Indoor Plants', art: 'monstera', desc: 'Cây trong nhà, sen đá, xương rồng, cây treo.',
    subs: ['Indoor Plants','Outdoor Plants','Succulents','Cactus','Monstera','Air Purifying Plants','Desktop Plants','Hanging Plants'] },
  { slug: 'seeds', name: 'Hạt giống', title: 'Seeds', art: 'seeds', desc: 'Rau, hoa, thảo mộc, quả và cây kiểng.',
    subs: ['Vegetable Seeds','Flower Seeds','Herb Seeds','Fruit Seeds','Ornamental Plant Seeds'] },
  { slug: 'kits', name: 'Bộ kit mini', title: 'Mini Plant Kits', art: 'terrarium', desc: 'Tự tay dựng khu vườn nhỏ của riêng bạn.',
    subs: ['DIY Mini Garden Kit','Succulent Kit','Cactus Kit','Seed Growing Kit','Mini Terrarium Kit','Gift Plant Kit'] },
  { slug: 'accessories', name: 'Dụng cụ & phụ kiện', title: 'Gardening Tools & Accessories', art: 'can', desc: 'Chậu, xẻng, bình tưới, đất và phân bón.',
    subs: ['Plant Pots','Mini Shovels','Watering Cans','Gardening Gloves','Soil','Fertilizers','Plant Supports','Gardening Accessories'] },
]

const plant = (size, pot, light, water, care) => ({ 'Kích thước cây': size, 'Kích thước chậu': pot, 'Nhu cầu ánh sáng': light, 'Nhu cầu tưới nước': water, 'Hướng dẫn chăm sóc': care })
const seed = (count, days, sow, cond) => ({ 'Số lượng hạt': count, 'Thời gian nảy mầm': days, 'Hướng dẫn gieo trồng': sow, 'Điều kiện chăm sóc': cond })
const kit = (parts, size, use, level) => ({ 'Thành phần': parts, 'Kích thước': size, 'Hướng dẫn sử dụng': use, 'Độ khó': level })
const tool = (material, size) => ({ 'Chất liệu': material, 'Kích thước': size })

const rows = [
  // id, tên, danh mục, danh mục con, giá, giá KM, tồn, phổ biến, ngày tạo, hình, mô tả, thông số, tags
  ['monstera-deliciosa','Monstera Deliciosa','plants','Monstera',320000,279000,12,98,'2026-11-02','monstera','Lá xẻ lớn, tạo điểm nhấn cho phòng khách.', plant('50–60 cm','18 cm','Sáng gián tiếp','1–2 lần/tuần','Lau lá định kỳ, thêm cọc khi cây cao.'),['featured','best','beginner']],
  ['luoi-ho','Cây Lưỡi Hổ','plants','Air Purifying Plants',180000,null,25,90,'2026-10-12','snake','Dáng đứng gọn, chịu bóng tốt.', plant('35–45 cm','14 cm','Ít đến trung bình','2 tuần/lần','Để đất khô hẳn rồi mới tưới.'),['featured','beginner','best']],
  ['trau-ba-treo','Trầu Bà Treo','plants','Hanging Plants',150000,null,18,75,'2026-12-05','hanging','Dây lá rủ mềm, hợp ban công có mái.', plant('Dây 30–40 cm','15 cm','Sáng gián tiếp','2 lần/tuần','Cắt tỉa ngọn để cây bụi hơn.'),['new','beginner']],
  ['sen-da-mix','Sen Đá Để Bàn','plants','Succulents',65000,55000,40,88,'2026-09-20','succulent','Nhỏ xinh, hợp bàn làm việc.', plant('6–8 cm','8 cm','Nhiều nắng','7–10 ngày/lần','Tránh đọng nước ở nách lá.'),['best','offer']],
  ['xuong-rong-tron','Xương Rồng Tròn','plants','Cactus',79000,null,0,52,'2026-08-15','cactus','Cây khỏe, gần như không cần chăm.', plant('8–10 cm','9 cm','Nắng trực tiếp','2–3 tuần/lần','Dùng đất thoát nước nhanh.'),['beginner']],
  ['kim-tien','Cây Kim Tiền','plants','Indoor Plants',260000,null,4,70,'2026-12-10','zz','Lá bóng, bền, hợp làm quà.', plant('45–55 cm','18 cm','Ít đến trung bình','1–2 tuần/lần','Không tưới quá tay để tránh thối củ.'),['featured','new']],
  ['hat-cai-kale','Hạt Cải Kale','seeds','Vegetable Seeds',25000,null,100,60,'2026-11-18','seeds','Dễ trồng tại ban công.', seed('Khoảng 100 hạt','4–7 ngày','Gieo sâu 0,5 cm, giữ ẩm.','Nắng 4–6 giờ/ngày.'),['new']],
  ['hat-huong-duong','Hạt Hướng Dương Mini','seeds','Flower Seeds',30000,24000,80,65,'2026-10-01','seeds','Giống thấp, hợp trồng chậu.', seed('Khoảng 20 hạt','5–10 ngày','Ngâm ấm 4 giờ, gieo sâu 1–2 cm.','Nắng đầy đủ.'),['offer','beginner']],
  ['hat-hung-que','Hạt Húng Quế','seeds','Herb Seeds',20000,null,120,72,'2026-09-05','seeds','Rau thơm dùng hằng ngày.', seed('Khoảng 200 hạt','5–8 ngày','Rải mỏng, phủ đất nhẹ.','Ấm, ẩm, nhiều sáng.'),['best']],
  ['kit-terrarium','Mini Terrarium Kit','kits','Mini Terrarium Kit',350000,315000,9,85,'2026-12-01','terrarium','Tự dựng khu rừng trong lọ kính.', kit('Lọ kính, sỏi, than, đất, rêu, cây mini, hướng dẫn','Đường kính 15 cm','Xếp lớp theo thứ tự sỏi, than, đất rồi trồng cây.','Dễ'),['featured','offer','mini','new']],
  ['kit-sen-da','Bộ Kit Sen Đá','kits','Succulent Kit',220000,null,15,68,'2026-10-25','succulent','Đủ đồ để trồng 3 cây sen đá.', kit('3 cây sen đá, chậu, đất, sỏi, xẻng mini','Khay 25 × 10 cm','Cho đất, đặt cây, rải sỏi, tưới sau 3 ngày.','Dễ'),['mini','beginner','featured']],
  ['kit-uom-hat','Bộ Kit Ươm Hạt','kits','Seed Growing Kit',180000,null,20,45,'2026-11-28','sprout','Khay ươm kèm hạt giống cho người mới.', kit('Khay 12 ô, viên nén xơ dừa, 3 gói hạt, thẻ tên','30 × 20 cm','Ngâm viên nén, gieo 2–3 hạt mỗi ô.','Trung bình'),['mini','new']],
  ['chau-gom-trang','Chậu Gốm Trắng','accessories','Plant Pots',95000,null,30,77,'2026-08-30','pot','Kiểu tối giản, có lỗ thoát nước.', tool('Gốm tráng men','14 cm'),['best']],
  ['binh-tuoi','Bình Tưới Cổ Dài','accessories','Watering Cans',140000,119000,14,58,'2026-12-12','can','Rót chính xác vào gốc cây.', tool('Thép sơn tĩnh điện','1 lít'),['offer','new']],
  ['bo-xeng-mini','Bộ Xẻng Mini 3 Món','accessories','Mini Shovels',75000,null,3,49,'2026-09-14','shovel','Xẻng, cào và bay cho chậu nhỏ.', tool('Thép, cán gỗ','Dài 20 cm'),[]],
  ['dat-trong','Đất Trồng Trộn Sẵn 5 dm³','accessories','Soil',45000,null,60,80,'2026-10-08','soil','Tơi xốp, dùng cho cây trong nhà.', tool('Xơ dừa, perlite, phân hữu cơ','Túi 5 dm³'),[]],
]

export const PRODUCTS = rows.map(([id,name,category,sub,price,salePrice,stock,popularity,createdAt,art,description,specs,tags]) =>
  ({ id, sku: 'BS-' + id.toUpperCase(), name, category, sub, price, salePrice, stock, popularity, createdAt, art, description, specs, tags }))

export const findProduct = (id) => PRODUCTS.find((p) => p.id === id)

export const ARTICLES = [
  { slug: 'tuoi-cay-dung-cach', art: 'can', title: 'Tưới cây đúng cách', excerpt: 'Kiểm tra đất trước khi tưới.', body: ['Cắm ngón tay sâu 2–3 cm vào đất. Nếu đất còn ẩm, hãy đợi thêm.','Tưới chậm quanh gốc đến khi nước chảy ra đáy chậu, rồi đổ nước đọng ở đĩa lót.','Nhu cầu nước thay đổi theo mùa, ánh sáng và cỡ chậu.'] },
  { slug: 'anh-sang-cho-cay', art: 'monstera', title: 'Chọn vị trí đủ sáng', excerpt: 'Hiểu ánh sáng trực tiếp và gián tiếp.', body: ['Sáng gián tiếp là vị trí gần cửa sổ nhưng nắng không chiếu thẳng vào lá.','Cây thiếu sáng thường vươn dài, lá nhỏ và nhạt màu.','Xoay chậu mỗi tuần để cây phát triển đều.'] },
  { slug: 'bat-dau-voi-sen-da', art: 'succulent', title: 'Bắt đầu với sen đá', excerpt: 'Ba điều người mới cần nhớ.', body: ['Dùng đất thoát nước nhanh và chậu có lỗ.','Đặt nơi nhiều nắng, tăng nắng từ từ khi mới mang về.','Chỉ tưới khi đất đã khô hoàn toàn.'] },
]
