# Xóa Thông Tin

App cài trên điện thoại, bấm một nút là máy tính ở nhà tự xóa hết những gì đã tìm trên Google, Maps, YouTube và Chrome. Đăng nhập, mật khẩu, dấu trang vẫn giữ nguyên.

Mở app: https://vtthinh28.github.io/xoa-thong-tin/

## Cách chạy

1. Tiện ích Chrome trong `tien-ich/` cài trên máy tính. Tiện ích mở trang Hoạt động của Google, bấm Xóa, Từ trước đến nay, rồi xóa lịch sử, chữ gợi ý, danh sách tải xuống và bộ nhớ đệm của Chrome.
2. App điện thoại trong `docs/` nối với tiện ích bằng mã QR hiện trên máy tính.
3. Lệnh xóa có chữ ký, đi qua trạm ntfy.sh, có hạn 12 giờ. Khóa nối nằm trên hai máy, không nằm trong kho này.

## Sửa và đưa lên

- `docs/chung.js` và `tien-ich/chung.js` phải giống nhau.
- Sửa app điện thoại thì đổi tên bộ nhớ đệm trong `docs/sw.js`.
- Đưa lên: `git push origin main`, rồi `git push origin $(git subtree split --prefix docs main):refs/heads/gh-pages`.
