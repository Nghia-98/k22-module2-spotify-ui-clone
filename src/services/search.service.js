import { request } from "./http";

// Danh sách từ khoá gợi ý (hiện khi bấm vào ô tìm kiếm). Trả về mảng chuỗi.
export const getTrendingSearches = async () => {
  const data = await request("/search/trending?limit=10");
  return data.trending_searches;
};

// Tìm kiếm tổng hợp. Trả về { tracks, artists, albums, playlists }, mỗi phần là một mảng.
// Mỗi item có dạng { type, id, title, subtitle, image_url }.
// Chú ý: API báo lỗi nếu keyword rỗng, nên chỉ gọi khi đã có chữ.
export const searchAll = async (keyword) => {
  const data = await request(`/search?q=${encodeURIComponent(keyword)}&type=all&limit=5`);
  return data.results;
};
