import { request } from "./http";

export const saveSession = (data) => {
  localStorage.setItem("access_token", data.access_token);
  localStorage.setItem("refresh_token", data.refresh_token);
};

// Đăng ký xong lưu token luôn = tự động đăng nhập
// bio và country là tuỳ chọn: chỉ gửi lên khi người dùng có nhập
export const register = async ({ username, email, password, display_name, bio, country }) => {
  const body = { username, email, password, display_name };
  if (bio) body.bio = bio;
  if (country) body.country = country;

  const data = await request("/auth/register", {
    method: "POST",
    body: body,
  });

  saveSession(data);
  return data.user;
};
