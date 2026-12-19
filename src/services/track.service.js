import { request } from './http';

const ENDPOINTS = {
  detail: (id) => `/tracks/${id}`,
  like: (id) => `/tracks/${id}/like`,
  liked: '/me/tracks/liked',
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

// Danh sách bài hát đã thích của mình (nội dung của "Liked Songs"). Cần đăng nhập.
// API cho phép tối đa 50 bài mỗi lần.
export const getLikedTracks = async () => {
  const data = await request(`${ENDPOINTS.liked}?limit=50&offset=0`, { auth: true });
  return data.tracks;
};
