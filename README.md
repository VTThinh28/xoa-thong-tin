# Xóa thông tin

App cài trên điện thoại Android để dọn những gì đã tìm: Google, YouTube, Maps, Chrome, Samsung Internet và vài app khác.

Mở app: https://vtthinh28.github.io/xoa-thong-tin/

App là trang web cài được, nên không tự bấm xóa trong app khác. App mở đúng chỗ, ghi sẵn nút cần bấm, đi lần lượt từng chỗ và nhớ ngày xóa gần nhất. Không gửi dữ liệu đi đâu, mọi thứ lưu trên máy.

## Các tệp

- `docs/muc.js`: danh sách các chỗ cần xóa, tên nút, link. Thêm app hay sửa tên nút thì sửa ở đây.
- `docs/app.js`, `docs/app.css`, `docs/index.html`: giao diện và lượt xóa.
- `docs/samsung.html`: trang mở bên trong Samsung Internet, ghi sẵn các bước.
- `docs/sw.js`: chạy khi mất mạng. Thêm tệp hay sửa tệp thì tăng số ở `TEN`.
- `cong-cu/ve-icon.cjs`: vẽ lại biểu tượng.
- `thu/thu.cjs`: thử app như người dùng trên màn hình điện thoại.

## Vài điều đã kiểm

- Chrome trên Android không cho trang web mở chính Chrome bằng link `intent:` (link được nạp ngay trong app), nên chỗ Chrome chỉ có lời hướng dẫn.
- Mở Samsung Internet từ Chrome thì Android hỏi chọn trình duyệt trước.
- Máy không có app cần mở thì Chrome đưa về `?khongmo=<mã>`, app hiện lời nhắn.

## Thử và đưa lên

```
cd docs && python3 -I -m http.server 8766 --bind 127.0.0.1
NODE_PATH=/opt/node22/lib/node_modules node thu/thu.cjs
```

Trang phát từ nhánh `gh-pages`, là bản chép của `docs/`:

```
git push origin main
git push origin $(git commit-tree main:docs -p origin/gh-pages -m "Bản mới"):refs/heads/gh-pages
```

Phông chữ Be Vietnam Pro và Patrick Hand dùng theo giấy phép SIL OFL, kèm trong `docs/phong/`.
