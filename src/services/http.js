export const BASE_URL = "https://spotify.f8team.dev/api";

// Hàm gọi API dùng chung.
// request("/auth/login", { method: "POST", body: {...}, auth: true })
//   - method: mặc định GET
//   - body: object, sẽ được chuyển thành JSON
//   - auth: true thì gửi kèm access_token
// Nếu API trả lỗi thì throw Error(message) để nơi gọi dùng try/catch.
export const request = async (path, options = {}) => {
  const headers = {};

  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  const token = localStorage.getItem("access_token");
  if (options.auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(BASE_URL + path, {
    method: options.method || "GET",
    headers: headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json();

  if (!res.ok) {
    // Lỗi từ API có dạng { error: { code, message, details } }
    const message = (data.error && data.error.message) || data.message || "Something went wrong";
    throw new Error(message);
  }

  return data;
};
