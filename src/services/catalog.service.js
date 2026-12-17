import { request } from "./http";

// Các API công khai của trang chủ (không cần đăng nhập).
// Mỗi hàm trả về mảng, đã bóc khỏi object response.

// Mỗi lần gọi lấy tối đa bấy nhiêu item (API cho phép tối đa 50)
export const PAGE_SIZE = 20;

export const getTrendingTracks = async () => {
  const data = await request(`/tracks/trending?limit=${PAGE_SIZE}`);
  return data.tracks;
};

export const getTrendingArtists = async () => {
  const data = await request(`/artists/trending?limit=${PAGE_SIZE}`);
  return data.artists;
};

export const getPopularAlbums = async () => {
  const data = await request(`/albums/popular?limit=${PAGE_SIZE}`);
  return data.albums;
};

// offset = đã lấy bao nhiêu playlist rồi. Trang đầu offset = 0, trang sau = 20, 40...
export const getPlaylists = async (offset) => {
  const data = await request(`/playlists?limit=${PAGE_SIZE}&offset=${offset}`);
  return data.playlists;
};
