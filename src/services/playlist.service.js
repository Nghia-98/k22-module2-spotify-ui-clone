import { request } from "./http";

// auth: true để gửi kèm token (nếu đã đăng nhập).
// Nhờ vậy API mới trả đúng is_owner (có phải playlist của mình) và is_following.

// Thông tin chung của playlist (tên, mô tả, ảnh, chủ sở hữu, tổng thời lượng...)
// Response chính là object playlist, không bọc trong key nào.
export const getPlaylist = async (id) => {
  return await request(`/playlists/${id}`, { auth: true });
};

// Danh sách bài hát của playlist
export const getPlaylistTracks = async (id) => {
  const data = await request(`/playlists/${id}/tracks`, { auth: true });
  return data.tracks;
};
