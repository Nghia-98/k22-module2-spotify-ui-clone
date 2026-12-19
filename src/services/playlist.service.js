import { request } from './http';
import * as uploadService from './upload.service';

const ENDPOINTS = {
  create: '/playlists',
  detail: (id) => `/playlists/${id}`,
  tracks: (id) => `/playlists/${id}/tracks`,
  follow: (id) => `/playlists/${id}/follow`,
  mine: '/me/playlists',
};

// auth: true để gửi kèm token (nếu đã đăng nhập).
// Nhờ vậy API mới trả đúng is_owner (có phải playlist của mình) và is_following.

// Thông tin chung của playlist (tên, mô tả, ảnh, chủ sở hữu, tổng thời lượng...)
// Response chính là object playlist, không bọc trong key nào.
export const getPlaylist = async (id) => {
  return await request(ENDPOINTS.detail(id), { auth: true });
};

// Danh sách bài hát của playlist
export const getPlaylistTracks = async (id) => {
  const data = await request(ENDPOINTS.tracks(id), { auth: true });
  return data.tracks;
};

// Các hàm dưới đây cần đăng nhập (đều gửi kèm token)

// Tạo playlist mới. API tự thêm số thứ tự khi trùng tên ("My Playlist #2", "My Playlist #3"...).
// Trả về playlist vừa tạo.
export const createPlaylist = async (name) => {
  const result = await request(ENDPOINTS.create, { method: 'POST', body: { name }, auth: true });
  return result.playlist;
};

// Cập nhật playlist. data = { name, description, is_public, image_url (không bắt buộc) }
// Trả về playlist sau khi cập nhật (is_public trả về 1 hoặc 0)
export const updatePlaylist = async (id, data) => {
  const result = await request(ENDPOINTS.detail(id), { method: 'PUT', body: data, auth: true });
  return result.playlist;
};

export const deletePlaylist = async (id) => {
  await request(ENDPOINTS.detail(id), { method: 'DELETE', auth: true });
};

// Follow / Unfollow: API trả về { is_following: true/false }
export const followPlaylist = async (id) => {
  return await request(ENDPOINTS.follow(id), { method: 'POST', auth: true });
};

export const unfollowPlaylist = async (id) => {
  return await request(ENDPOINTS.follow(id), { method: 'DELETE', auth: true });
};

// "Liked Songs" là playlist hệ thống có sẵn của mỗi tài khoản (không có cờ riêng để nhận biết,
// nên nhận biết bằng tên). Bài hát của nó lấy từ API liked tracks, không phải từ /playlists/:id/tracks.
export const isLikedSongs = (playlist) => {
  return playlist.name === 'Liked Songs';
};

// Danh sách playlist của chính mình (dùng cho menu "Add to Playlist")
export const getMyPlaylists = async () => {
  const data = await request(ENDPOINTS.mine, { auth: true });
  return data.playlists;
};

// Thêm 1 bài hát vào playlist. Nếu bài đã có trong playlist, API trả lỗi 409
// với message "Track already exists in playlist".
export const addTrackToPlaylist = async (playlistId, trackId) => {
  return await request(ENDPOINTS.tracks(playlistId), {
    method: 'POST',
    body: { track_id: trackId },
    auth: true,
  });
};

// Lưu thay đổi của playlist: tên, mô tả và (nếu có) ảnh mới.
//   changes = { name, description, file }, file là ảnh mới chọn (hoặc null nếu không đổi ảnh)
// Có ảnh mới thì phải upload trước, lấy địa chỉ ảnh rồi mới gọi Update Playlist.
// Không gửi image_url thì ảnh cũ được giữ nguyên.
export const savePlaylist = async (playlist, changes) => {
  const body = {
    name: changes.name,
    description: changes.description,
    is_public: Boolean(playlist.is_public), // giữ nguyên trạng thái public / private
  };

  if (changes.file) {
    body.image_url = await uploadService.uploadPlaylistCover(playlist.id, changes.file);
  }
  return await updatePlaylist(playlist.id, body);
};
