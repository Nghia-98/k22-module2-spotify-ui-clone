import { request, BASE_URL } from './http';

const ENDPOINTS = {
  playlistCover: (id) => `/upload/playlist/${id}/cover`,
};

// Tải ảnh bìa lên cho playlist. file là File lấy từ <input type="file">.
// API chỉ lưu file lên server, KHÔNG tự gắn ảnh vào playlist.
// Trả về địa chỉ đầy đủ của ảnh (API trả đường dẫn tương đối "/uploads/images/...",
// nên ghép thêm tên miền) để đưa vào image_url khi gọi Update Playlist.
export const uploadPlaylistCover = async (playlistId, file) => {
  const formData = new FormData();
  formData.append('cover', file); // tên trường bắt buộc là "cover"

  const data = await request(ENDPOINTS.playlistCover(playlistId), {
    method: 'POST',
    body: formData,
    auth: true,
  });
  return new URL(BASE_URL).origin + data.file.url;
};
