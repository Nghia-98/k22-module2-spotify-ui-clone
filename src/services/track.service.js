import { request } from './http';

const ENDPOINTS = {
  detail: (id) => `/tracks/${id}`,
  like: (id) => `/tracks/${id}/like`,
};

// Thông tin của 1 bài hát. Response chính là object bài hát.
// auth: true để gửi kèm token (nếu đã đăng nhập), API sẽ trả đúng is_liked.
export const getTrack = async (id) => {
  return await request(ENDPOINTS.detail(id), { auth: true });
};

// Thích / bỏ thích bài hát (Save to Your Liked Songs). Cần đăng nhập.
export const likeTrack = async (id) => {
  return await request(ENDPOINTS.like(id), { method: 'POST', auth: true });
};

export const unlikeTrack = async (id) => {
  return await request(ENDPOINTS.like(id), { method: 'DELETE', auth: true });
};
