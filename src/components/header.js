import { escapeHtml } from "../utils/dom";
import { openRegisterModal } from "./auth/register.modal";
import logoUrl from "../assets/logo.png"; // import ảnh: Vite trả về đường dẫn tới file

// Logo có màu nên dùng thẻ <img> (khác icon dùng currentColor)
const LOGO = `<img src="${logoUrl}" alt="Spotify" width="32" height="32" />`;

// Khi chưa đăng nhập
const guestActions = `
  <button class="btn btn--text" data-action="open-register">Sign up</button>
  <button class="btn btn--light" data-action="open-login">Log in</button>`;

// Khi đã đăng nhập: avatar + tên hiển thị
const renderUser = (user) => {
  const name = user.display_name || user.username || "";
  const avatar = user.avatar_url
    ? `<img class="avatar" src="${escapeHtml(user.avatar_url)}" alt="" />`
    : `<span class="avatar">${escapeHtml(name.charAt(0).toUpperCase())}</span>`;

  return `
    <div class="flex items-center gap-2">
      ${avatar}
      <span class="user-name">${escapeHtml(name)}</span>
    </div>`;
};

export const mountHeader = (root) => {
  let currentUser = null; // null = chưa đăng nhập

  const render = () => {
    root.innerHTML = `
      <div class="flex h-full items-center justify-between px-2">
        <a href="/" aria-label="Spotify">${LOGO}</a>
        <div class="flex items-center gap-2">
          ${currentUser ? renderUser(currentUser) : guestActions}
        </div>
      </div>`;
  };

  // Modal gọi hàm này sau khi đăng ký thành công
  const handleAuthSuccess = (user) => {
    currentUser = user;
    render();
  };

  // Chỉ gắn 1 listener cho cả header (event delegation),
  // nên vẽ lại innerHTML không làm mất sự kiện.
  root.addEventListener("click", (e) => {
    const button = e.target.closest("[data-action]");
    if (!button) return;

    if (button.dataset.action === "open-register") {
      openRegisterModal(handleAuthSuccess);
    }
  });

  render();
};
