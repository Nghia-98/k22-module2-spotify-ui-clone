// Chuyển ký tự đặc biệt thành mã HTML an toàn.
// Dùng trước khi chèn text của người dùng (tên, ảnh...) vào innerHTML.
export const escapeHtml = (value = "") => {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};
