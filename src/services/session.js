// Lưu / đọc / xoá token đăng nhập trong localStorage.

export const getAccessToken = () => localStorage.getItem('access_token');
export const getRefreshToken = () => localStorage.getItem('refresh_token');

// data là response của API login / register / refresh-token
export const saveSession = (data) => {
  if (data.access_token) localStorage.setItem('access_token', data.access_token);
  if (data.refresh_token) localStorage.setItem('refresh_token', data.refresh_token);
};

// Đăng xuất: API không có endpoint logout, chỉ cần xoá token ở máy
export const clearSession = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
};
