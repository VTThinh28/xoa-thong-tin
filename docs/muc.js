// Danh sách những chỗ cần xóa. Tên nút viết đúng như trên màn hình (Google viết "Xoá").
// nut: { chu, link } là nút mở; goi: tên app để mở bằng intent (Chrome không tự mở được chính nó nên không có nút).
const APP_URL = 'https://vtthinh28.github.io/xoa-thong-tin/';

function linkApp(id, goi, diaChi) {
  const loi = encodeURIComponent(APP_URL + '?khongmo=' + id);
  return 'intent://' + diaChi + '#Intent;scheme=https;package=' + goi + ';S.browser_fallback_url=' + loi + ';end';
}

const BUOC_GOOGLE = [
  { nut: 'Xoá', them: 'ở phía trên danh sách', thung: true },
  { nut: 'Từ trước đến nay', them: 'hoặc Xoá tất cả' },
  { nut: 'Tiếp theo', them: 'nếu có hiện ra' },
  { nut: 'Xoá', them: 'để xác nhận' }
];

const MUC = [
  {
    id: 'google', nhom: 'chinh', san: true,
    ten: 'Google, YouTube, Maps',
    mat: 'Mọi thứ đã tìm, cả nhật ký xem YouTube. Laptop dùng chung tài khoản cũng mất theo.',
    con: 'Đăng nhập, mật khẩu, địa điểm đã lưu trong Maps.',
    nut: 'Mở trang xóa của Google', link: 'https://myactivity.google.com/myactivity',
    buoc: BUOC_GOOGLE,
    rieng: [
      { ten: 'YouTube', link: 'https://myactivity.google.com/product/youtube' },
      { ten: 'Tìm kiếm Google', link: 'https://myactivity.google.com/product/search' },
      { ten: 'Maps', link: 'https://myactivity.google.com/product/maps' }
    ]
  },
  {
    id: 'chrome', nhom: 'chinh', san: true,
    ten: 'Chrome',
    mat: 'Các trang đã vào, chữ gợi ý. Laptop có đồng bộ Chrome cũng mất theo.',
    con: 'Đăng nhập, mật khẩu, dấu trang.',
    tay: 'Chrome',
    buoc: [
      { chu: 'Về màn hình chính, mở Chrome' },
      { nut: '⋮', them: 'góc trên bên phải' },
      { nut: 'Xoá dữ liệu duyệt web' },
      { nut: 'Tuỳ chọn khác', them: 'để chọn từng loại' },
      { nut: 'Từ trước đến nay', them: 'ở ô thời gian' },
      { nut: 'Cookie và dữ liệu trang web', them: 'bỏ dấu ô này', bo: true },
      { nut: 'Xoá dữ liệu' }
    ],
    nhac: 'Để nguyên dấu ở ô Cookie thì bị đăng xuất khỏi các trang web, và app Học Python mất hết tiến độ học.'
  },
  {
    id: 'samsung', nhom: 'chinh', san: true,
    ten: 'Samsung Internet',
    mat: 'Các trang đã vào, chữ gợi ý.',
    con: 'Đăng nhập, mật khẩu, dấu trang.',
    nut: 'Mở Samsung Internet', link: linkApp('samsung', 'com.sec.android.app.sbrowser', 'vtthinh28.github.io/xoa-thong-tin/samsung.html'),
    hoi: 'Máy hỏi mở bằng gì thì chọn Samsung Internet',
    buoc: [
      { nut: '☰', them: 'góc dưới bên phải, có bản là ⋮' },
      { nut: 'Cài đặt' },
      { nut: 'Dữ liệu duyệt web cá nhân' },
      { nut: 'Xóa dữ liệu duyệt web' },
      { nut: 'Cookie, Mật khẩu', them: 'bỏ dấu hai ô này', bo: true },
      { nut: 'Xóa dữ liệu', them: 'rồi bấm Xóa' }
    ],
    nhac: 'Tên mục có thể khác đôi chữ tùy bản Samsung Internet trên máy.'
  },
  {
    id: 'chplay', nhom: 'khac',
    ten: 'Cửa hàng Google Play',
    mat: 'Tên các app đã tìm.', con: 'App đã cài và đăng nhập.',
    nut: 'Mở Google Play', link: linkApp('chplay', 'com.android.vending', 'play.google.com/store'),
    buoc: [
      { chu: 'Bấm ảnh đại diện ở góc trên bên phải' },
      { nut: 'Cài đặt' }, { nut: 'Chung' },
      { nut: 'Lựa chọn ưu tiên về tài khoản và thiết bị' },
      { nut: 'Xoá nhật ký tìm kiếm trên thiết bị' }
    ]
  },
  {
    id: 'facebook', nhom: 'khac',
    ten: 'Facebook',
    mat: 'Tên người, trang, từ khóa đã tìm.', con: 'Bài viết, bạn bè, đăng nhập.',
    nut: 'Mở Facebook', link: linkApp('facebook', 'com.facebook.katana', 'www.facebook.com/'),
    buoc: [
      { chu: 'Bấm kính lúp ở trên cùng' },
      { nut: 'Xem tất cả', them: 'cạnh chữ Gần đây, có bản là Chỉnh sửa' },
      { nut: 'Xóa các tìm kiếm', them: 'rồi xác nhận' }
    ],
    nhac: 'Tên nút có thể khác đôi chữ tùy bản Facebook trên máy.'
  },
  {
    id: 'instagram', nhom: 'khac',
    ten: 'Instagram',
    mat: 'Tên người, từ khóa đã tìm.', con: 'Bài viết, đăng nhập.',
    nut: 'Mở Instagram', link: linkApp('instagram', 'com.instagram.android', 'www.instagram.com/'),
    buoc: [
      { chu: 'Bấm kính lúp, rồi chạm vào ô tìm kiếm' },
      { nut: 'Xem tất cả', them: 'cạnh chữ Gần đây' },
      { nut: 'Xóa tất cả', them: 'rồi xác nhận' }
    ],
    nhac: 'Tên nút có thể khác đôi chữ tùy bản Instagram trên máy.'
  },
  {
    id: 'tiktok', nhom: 'khac',
    ten: 'TikTok',
    mat: 'Từ khóa đã tìm.', con: 'Video đã thích, đăng nhập. Nhật ký xem nằm chỗ khác, không mất.',
    nut: 'Mở TikTok', link: linkApp('tiktok', 'com.ss.android.ugc.trill', 'www.tiktok.com/'),
    buoc: [
      { chu: 'Bấm kính lúp ở góc trên bên phải' },
      { nut: 'Xem thêm', them: 'dưới danh sách đã tìm' },
      { nut: 'Xóa tất cả', them: 'ở cuối danh sách, rồi xác nhận' }
    ],
    nhac: 'Tên nút có thể khác đôi chữ tùy bản TikTok trên máy.'
  },
  {
    id: 'zalo', nhom: 'khac',
    ten: 'Zalo',
    mat: 'Người và từ khóa đã tìm.', con: 'Tin nhắn, danh bạ, đăng nhập.',
    tay: 'Zalo',
    buoc: [
      { chu: 'Về màn hình chính, mở Zalo' },
      { chu: 'Chạm vào ô tìm kiếm, kéo xuống cuối' },
      { nut: 'Chỉnh sửa lịch sử tìm kiếm' },
      { nut: '✕', them: 'cạnh từng tên, từng từ khóa' }
    ],
    nhac: 'Cũng trong trang đó, tắt "Lưu liên hệ đã tìm" và "Lưu từ khoá đã tìm" thì lần sau khỏi phải xóa.'
  }
];

// App thầy tự gõ tên thêm vào: không biết trước tên nút nên chỉ có cách làm chung.
function mucTuThem(m) {
  return {
    id: m.id, nhom: 'khac', tuThem: true, ten: m.ten,
    mat: 'Những gì đã tìm trong ' + m.ten + '.', con: '', tay: m.ten,
    buoc: [
      { chu: 'Về màn hình chính, mở ' + m.ten },
      { chu: 'Chạm vào ô tìm kiếm, các mục đã tìm thường hiện ngay bên dưới' },
      { nut: 'Xóa tất cả', them: 'hoặc dấu ✕ cạnh từng mục' }
    ]
  };
}
