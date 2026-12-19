import { request } from "./http";

// auth: true để gửi kèm token (nếu đã đăng nhập), API sẽ trả đúng is_liked.

// Thông tin chung của album. Response chính là object album.
export const getAlbum = async (id) => {
  return await request(`/albums/${id}`, { auth: true });
};

// Danh sách bài hát của album
export const getAlbumTracks = async (id) => {
  const data = await request(`/albums/${id}/tracks`, { auth: true });
  return data.tracks;
};

// Thích album (Save to Your Library). Cần đăng nhập.
export const likeAlbum = async (id) => {
  return await request(`/albums/${id}/like`, { method: "POST", auth: true });
};

// Bỏ thích album (Remove from Your Library). Cần đăng nhập.
export const unlikeAlbum = async (id) => {
  return await request(`/albums/${id}/like`, { method: "DELETE", auth: true });
};
