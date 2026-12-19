import { request } from './http';

const ENDPOINTS = {
  detail: (id) => `/albums/${id}`,
  tracks: (id) => `/albums/${id}/tracks`,
  like: (id) => `/albums/${id}/like`,
};

// auth: true để gửi kèm token (nếu đã đăng nhập), API sẽ trả đúng is_liked.

// Thông tin chung của album. Response chính là object album.
export const getAlbum = async (id) => {
  return await request(ENDPOINTS.detail(id), { auth: true });
};

// Danh sách bài hát của album
export const getAlbumTracks = async (id) => {
  const data = await request(ENDPOINTS.tracks(id), { auth: true });
  return data.tracks;
};

// Thích album (Save to Your Library). Cần đăng nhập.
export const likeAlbum = async (id) => {
  return await request(ENDPOINTS.like(id), { method: 'POST', auth: true });
};

// Bỏ thích album (Remove from Your Library). Cần đăng nhập.
export const unlikeAlbum = async (id) => {
  return await request(ENDPOINTS.like(id), { method: 'DELETE', auth: true });
};
