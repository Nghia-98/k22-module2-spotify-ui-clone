import { request } from "./http";
import { saveSession } from "./session";

const ENDPOINTS = {
  me: "/users/me",
  register: "/auth/register",
  login: "/auth/login",
};

// Lấy thông tin người dùng đang đăng nhập (cần access_token)
export const fetchCurrentUser = async () => {
  const data = await request(ENDPOINTS.me, { auth: true });
  return data.user;
};

// Đăng ký xong lưu token luôn = tự động đăng nhập
// bio và country là tuỳ chọn: chỉ gửi lên khi người dùng có nhập
export const register = async ({ username, email, password, display_name, bio, country }) => {
  const body = { username, email, password, display_name };
  if (bio) body.bio = bio;
  if (country) body.country = country;

  const data = await request(ENDPOINTS.register, {
    method: "POST",
    body: body,
  });

  saveSession(data);
  return data.user;
};

export const login = async ({ email, password }) => {
  const data = await request(ENDPOINTS.login, {
    method: "POST",
    body: { email, password },
  });

  // Kiểm tra trước khi lưu token, để không lưu token của một lần đăng nhập bị coi là lỗi
  if (!data.user) {
    throw new Error("Login failed. Please try again.");
  }

  saveSession(data);
  return data.user;
};
