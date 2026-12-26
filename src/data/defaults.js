// Giá trị mặc định khi chưa kết nối Supabase; sau đó Admin chỉnh trong database.
export const DEFAULTS = {
  settings: {
    contact: { phone: '0365883091', email: 'tranvietphuc023@gmail.com', address: '', hours: '' },
    social: { instagram: '', facebook: '', zalo: '' },
    bank: { bin: '', name: '', holder: '', number: '' },
    shipping: { fee: 30000, freeFrom: 500000 },
    branding: { logo: '' },
  },
  content: {
    hero: { title: 'BRING NATURE INTO YOUR LIFE', description: 'Discover beautiful plants, grow your own garden and create your own little green paradise.', image: '', banner: '' },
    sections: ['categories','featured','best','new','offers','mini','beginner','reviews','guide','cta'].map((id) => ({ id, visible: true })),
    about: { text: 'BOTANICAL STORE mang cây xanh, hạt giống, bộ kit trồng cây mini và dụng cụ làm vườn đến gần hơn với không gian sống của bạn.\nDù bạn mới trồng chậu đầu tiên hay đang chăm cả một góc vườn, mỗi sản phẩm đều đi kèm thông tin chăm sóc rõ ràng.' },
    footer: { text: 'Grow Your Own Little World. Cây xanh, hạt giống và dụng cụ cho khu vườn nhỏ của bạn.' },
    privacy: { text: 'Chúng tôi thu thập họ tên, số điện thoại, email, địa chỉ giao hàng và thông tin hóa đơn (nếu bạn yêu cầu).\nThông tin chỉ dùng để xử lý đơn, giao hàng, xuất hóa đơn và hỗ trợ khách.\nBạn có thể yêu cầu xem, sửa hoặc xóa dữ liệu bằng cách liên hệ shop.' },
    terms: { text: 'Đơn hàng được xác nhận sau khi shop kiểm tra tồn kho và thông tin giao nhận.\nGiá áp dụng là giá tại thời điểm đặt hàng.\nCây thật có thể khác đôi chút về dáng, số lá và màu sắc so với ảnh.' },
    shipping: { text: 'Phí giao hàng được hiển thị trước khi bạn đặt đơn.\nLiên hệ shop trong 48 giờ kể từ khi nhận nếu cây hỏng hoặc sai sản phẩm, kèm ảnh chụp.' },
  },
}
