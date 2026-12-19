import { request } from './http';

const ENDPOINTS = {
  detail: (id) => `/artists/${id}`,
  albums: (id) => `/artists/${id}/albums`,
  popularTracks: (id) => `/artists/${id}/tracks/popular`,
  follow: (id) => `/artists/${id}/follow`,
};

// auth: true để gửi kèm token (nếu đã đăng nhập), API sẽ trả đúng is_following.

// Thông tin chung của nghệ sĩ. Response chính là object nghệ sĩ.
export const getArtist = async (id) => {
  return await request(ENDPOINTS.detail(id), { auth: true });
};

// Danh sách album của nghệ sĩ
export const getArtistAlbums = async (id) => {
  const data = await request(ENDPOINTS.albums(id), { auth: true });
  return data.albums;
};

// Danh sách bài hát phổ biến của nghệ sĩ
export const getArtistTracks = async (id) => {
  const data = await request(ENDPOINTS.popularTracks(id), { auth: true });
  return data.tracks;
};

// Follow / Unfollow nghệ sĩ. Cần đăng nhập.
export const followArtist = async (id) => {
  return await request(ENDPOINTS.follow(id), { method: 'POST', auth: true });
};

export const unfollowArtist = async (id) => {
  return await request(ENDPOINTS.follow(id), { method: 'DELETE', auth: true });
};
