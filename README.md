# Spotify UI Clone

Bài tập Module 2 - F8 K22 Fullstack: clone giao diện và các tính năng cơ bản của Spotify.

- **GitHub:** https://github.com/Nghia-98/k22-module2-spotify-ui-clone
- **Live demo (Vercel):** https://k22-module2-spotify-ui-clone-one.vercel.app/
- **API:** https://spotify.f8team.dev

## Tính năng

- **Tài khoản:** đăng ký (validate form, tự đăng nhập), đăng nhập, đăng xuất, giữ phiên bằng token (tự refresh khi hết hạn)
- **Header:** Home, tìm kiếm (gợi ý khi focus, kết quả khi gõ, debounce 300ms), avatar và tên hiển thị
- **Sidebar (Your Library):** 4 chế độ hiển thị, tìm kiếm, lọc, sắp xếp, menu chuột phải, tạo playlist và sửa tên/mô tả/ảnh bìa
- **Trang chủ:** Today's biggest hits, Trending artists, Popular albums, All playlists
- **Trang chi tiết:** Playlist, Artist, Album, Track (follow, like, save, thêm bài vào playlist, public/private, xoá)
- **Player:** play/pause, next/previous, thanh tiến độ và tua, âm lượng, repeat, shuffle, thông tin bài đang phát
- **Tooltip:** Home, avatar, nút "+", tìm kiếm ở Sidebar, các nút của Player

## Công nghệ

- Vite + JavaScript thuần (không framework), router tự viết bằng History API
- Tailwind CSS v4 cho layout, CSS thuần (BEM) cho phần trang trí
- Font Figtree, giao diện tham khảo Spotify và [Figma Spotify Design System](https://www.figma.com/design/9oTly7EQP1gMQfCzSmpwOT/The-Unofficial-Spotify-Design-System-%F0%9F%8E%A7--Community-)

## Chạy dự án

Cần Node.js `^20.19.0` hoặc `>=22.12.0`.

```bash
npm install
npm run dev      # chạy dev server
npm run build    # build ra dist/
npm run preview  # xem thử bản build
```

## Cấu trúc

```
src/
├─ components/   header, sidebar, player, tooltip, modal, toast...
├─ pages/        home, playlist, album, artist, track
├─ services/     gọi API (http, auth, playlist, album, artist, track...)
├─ styles/       Tailwind + CSS component
└─ utils/        debounce, format, validators...
```

Dự án deploy trên Vercel, file `vercel.json` chuyển mọi đường dẫn về `index.html` để router phía client hoạt động khi tải lại trang.
