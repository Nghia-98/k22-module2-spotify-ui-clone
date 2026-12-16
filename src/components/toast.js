// Lấy (hoặc tạo nếu chưa có) khung chứa toast
const getContainer = () => {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.append(container);
  }
  return container;
};

// type: "success" hoặc "error"
export const showToast = (message, type = "success") => {
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  getContainer().append(toast);

  // Tự xoá sau 3 giây
  setTimeout(() => toast.remove(), 3000);
};
