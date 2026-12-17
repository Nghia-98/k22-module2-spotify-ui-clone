import { escapeHtml } from "../utils/dom";
import { openRegisterModal } from "./auth/register.modal";
import { openLoginModal } from "./auth/login.modal";
import { showToast } from "./toast";
import { navigate } from "../router";
import { fetchCurrentUser } from "../services/auth.service";
import { getAccessToken, clearSession } from "../services/session";
import logoUrl from "../assets/logo.png"; // import ảnh: Vite trả về đường dẫn tới file

// Logo có màu nên dùng thẻ <img> (khác icon dùng currentColor)
const LOGO = `<img src="${logoUrl}" alt="Spotify" width="32" height="32" />`;

// Khi chưa đăng nhập
const guestActions = `
  <button class="btn btn--text" data-action="open-register">Sign up</button>
  <button class="btn btn--light" data-action="open-login">Log in</button>`;

// Khi đã đăng nhập: bấm avatar + tên để mở menu (có nút Log out)
const renderUser = (user, menuOpen) => {
  const name = user.display_name || user.username || "";
  const avatar = user.avatar_url
    ? `<img class="avatar" src="${escapeHtml(user.avatar_url)}" alt="" />`
    : `<span class="avatar">${escapeHtml(name.charAt(0).toUpperCase())}</span>`;

  return `
    <div class="user-menu">
      <button class="user-menu__trigger flex items-center gap-2" type="button"
        data-action="toggle-menu" aria-expanded="${menuOpen}">
        ${avatar}
        <span class="user-name">${escapeHtml(name)}</span>
      </button>
      <div class="user-menu__list" ${menuOpen ? "" : "hidden"}>
        <button class="user-menu__item" type="button" data-action="logout">Log out</button>
      </div>
    </div>`;
};

export const mountHeader = (root) => {
  let currentUser = null; // null = chưa đăng nhập
  let menuOpen = false; // menu người dùng đang mở hay đóng
  // Có token trong máy thì phải hỏi API xem token còn dùng được không.
  // Trong lúc chờ không hiện nút Sign up / Log in để tránh nhấp nháy.
  let isLoading = getAccessToken() !== null;

  const render = () => {
    let actions = "";
    if (currentUser) {
      actions = renderUser(currentUser, menuOpen);
    } else if (!isLoading) {
      actions = guestActions;
    }

    root.innerHTML = `
      <div class="flex h-full items-center justify-between px-2">
        <a href="/" aria-label="Spotify">${LOGO}</a>
        <div class="flex items-center gap-2">${actions}</div>
      </div>`;
  };

  // Modal gọi hàm này sau khi đăng ký / đăng nhập thành công
  const handleAuthSuccess = (user) => {
    currentUser = user;
    render();
  };

  const handleLogout = () => {
    clearSession();
    currentUser = null;
    menuOpen = false;
    render();
    navigate("/"); // quay về trang chủ
    showToast("You have been logged out");
  };

  // Chỉ gắn 1 listener cho cả header (event delegation),
  // nên vẽ lại innerHTML không làm mất sự kiện.
  root.addEventListener("click", (e) => {
    const button = e.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    if (action === "open-register") {
      openRegisterModal(handleAuthSuccess);
    } else if (action === "open-login") {
      openLoginModal(handleAuthSuccess);
    } else if (action === "toggle-menu") {
      menuOpen = !menuOpen;
      render();
    } else if (action === "logout") {
      handleLogout();
    }
  });

  // Bấm ra ngoài menu thì đóng menu
  document.addEventListener("click", (e) => {
    if (menuOpen && !e.target.closest(".user-menu")) {
      menuOpen = false;
      render();
    }
  });

  render();

  // Mở lại trang: khôi phục phiên đăng nhập từ token đã lưu
  if (isLoading) {
    fetchCurrentUser()
      .then((user) => {
        currentUser = user;
      })
      .catch((error) => {
        // 401 = token hết hạn hẳn (refresh cũng thất bại) thì xoá token
        if (error.status === 401) clearSession();
      })
      .then(() => {
        isLoading = false;
        render();
      });
  }
};
