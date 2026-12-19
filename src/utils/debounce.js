// Debounce: gọi hàm sau khi người dùng ngừng thao tác `delay` mili-giây.
// Ví dụ gõ "hello" nhanh: thay vì gọi API 5 lần, chỉ gọi 1 lần sau khi ngừng gõ.
// Mỗi lần được gọi lại, hẹn giờ cũ bị huỷ và đếm lại từ đầu.
export const debounce = (callback, delay) => {
  let timer = null;

  return (value) => {
    clearTimeout(timer);
    timer = setTimeout(() => callback(value), delay);
  };
};
