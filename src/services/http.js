import { getAccessToken, getRefreshToken, saveSession } from "./session";

export const BASE_URL = "https://spotify.f8team.dev/api";

const ENDPOINTS = {
  refreshToken: "/auth/refresh-token",
};

// Gửi 1 request, trả về response gốc (chưa đọc body).
const send = (path, options) => {
  const headers = {};

  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  const token = getAccessToken();
  if (options.auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return fetch(BASE_URL + path, {
    method: options.method || "GET",
    headers: headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
};

// access_token hết hạn thì dùng refresh_token để xin cái mới.
// API này nhận token trong header Authorization, không cần body.
// Response: { access_token, token_type } (không có refresh_token mới).
// Trả về true nếu lấy được access_token mới.
const refreshAccessToken = async () => {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  const res = await fetch(BASE_URL + ENDPOINTS.refreshToken, {
    method: "POST",
    headers: { Authorization: `Bearer ${refreshToken}` },
  });
  if (!res.ok) return false;

  const data = await res.json();
  if (!data.access_token) return false;

  saveSession(data);
  return true;
};

// Hàm gọi API dùng chung.
// request("/auth/login", { method: "POST", body: {...}, auth: true })
//   - method: mặc định GET
//   - body: object, sẽ được chuyển thành JSON
//   - auth: true thì gửi kèm access_token (hết hạn sẽ tự refresh 1 lần)
// Nếu API trả lỗi thì throw Error(message), error.status là mã HTTP.
export const request = async (path, options = {}) => {
  let res = await send(path, options);

  if (res.status === 401 && options.auth) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await send(path, options);
    }
  }

  const data = await res.json();

  if (!res.ok) {
    // Lỗi từ API có dạng { error: { code, message, details } }
    const message = (data.error && data.error.message) || data.message || "Something went wrong";
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return data;
};
