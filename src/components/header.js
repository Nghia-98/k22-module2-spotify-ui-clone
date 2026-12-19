import { escapeHtml } from '../utils/dom';
import { openRegisterModal } from './auth/register.modal';
import { openLoginModal } from './auth/login.modal';
import { navigate } from '../router';
import { mountSearch } from './search';
import { refreshSidebar } from './sidebar';
import * as authService from '../services/auth.service';
import * as session from '../services/session';
import iconHome from '../assets/icons/home.svg?raw';
import logoUrl from '../assets/logo.png'; // import ảnh: Vite trả về đường dẫn tới file

// Logo có màu nên dùng thẻ <img> (khác icon dùng currentColor)
const LOGO = `<img src="${logoUrl}" alt="Spotify" width="32" height="32" />`;

// Khi chưa đăng nhập
const guestActions = `
  <button class="btn btn--text" data-action="open-register">Sign up</button>
  <button class="btn btn--light" data-action="open-login">Log in</button>`;

// Khi đã đăng nhập: bấm avatar + tên để mở menu (có nút Log out)
const renderUser = (user, menuOpen) => {
  const name = user.display_name || user.username || '';
  const avatar = user.avatar_url
    ? `<img class="avatar" src="${escapeHtml(user.avatar_url)}" alt="" />`
    : `<span class="avatar">${escapeHtml(name.charAt(0).toUpperCase())}</span>`;

  return `
    <div class="user-menu">
      <button class="user-menu__trigger flex items-center gap-2" type="button"
        data-action="toggle-menu" aria-label="${escapeHtml(name)}" data-tooltip="${escapeHtml(name)}" aria-expanded="${menuOpen}">
        ${avatar}
        <span class="user-name">${escapeHtml(name)}</span>
      </button>
      <div class="user-menu__list" ${menuOpen ? '' : 'hidden'}>
        <button class="user-menu__item" type="button" data-action="logout">Log out</button>
      </div>
    </div>`;
};

export const mountHeader = (root) => {
  let currentUser = null; // null = chưa đăng nhập
  let menuOpen = false; // menu người dùng đang mở hay đóng
  // Có token trong máy thì phải hỏi API xem token còn dùng được không.
  // Trong lúc chờ không hiện nút Sign up / Log in để tránh nhấp nháy.
  let isLoading = session.getAccessToken() !== null;

  // Khung header chỉ vẽ MỘT LẦN. Khi đăng nhập/đăng xuất chỉ vẽ lại phần nút bên phải,
  // để ô tìm kiếm không bị mất chữ đang gõ.
  root.innerHTML = `
    <div class="flex h-full items-center gap-2 px-2">
      <a class="hidden shrink-0 md:ml-3 md:block" href="/" aria-label="Spotify">${LOGO}</a>
      <div class="flex min-w-0 flex-1 items-center gap-2 md:justify-center">
        <a class="home-btn" href="/" aria-label="Home" data-tooltip="Home">${iconHome}</a>
        <div class="search" id="header-search"></div>
      </div>
      <!-- min-w giữ độ rộng không đổi dù đang chờ / hiện avatar / hiện nút, để Home và Search không bị nhảy -->
      <div class="flex min-w-10 shrink-0 items-center justify-end gap-2 md:min-w-60" id="header-actions"></div>
    </div>`;

  const actionsBox = root.querySelector('#header-actions');
  mountSearch(root.querySelector('#header-search'));

  const render = () => {
    if (currentUser) {
      actionsBox.innerHTML = renderUser(currentUser, menuOpen);
    } else if (isLoading) {
      actionsBox.innerHTML = '';
    } else {
      actionsBox.innerHTML = guestActions;
    }
  };

  // Modal gọi hàm này sau khi đăng ký / đăng nhập thành công
  const handleAuthSuccess = (user) => {
    currentUser = user;
    render();
    refreshSidebar(); // đăng nhập xong thì hiện thư viện của người dùng
    navigate(location.pathname); // tải lại trang đang xem, vì nội dung có thể khác khi đã đăng nhập
  };

  const handleLogout = () => {
    session.clearSession();
    currentUser = null;
    menuOpen = false;
    render();
    refreshSidebar(); // đăng xuất thì xoá thư viện khỏi Sidebar
    navigate('/'); // quay về trang chủ
  };

  // Chỉ gắn 1 listener cho cả header (event delegation),
  // nên vẽ lại innerHTML không làm mất sự kiện.
  root.addEventListener('click', (e) => {
    const button = e.target.closest('[data-action]');
    if (!button) return;

    const action = button.dataset.action;
    if (action === 'open-register') {
      openRegisterModal(handleAuthSuccess);
    } else if (action === 'open-login') {
      openLoginModal(handleAuthSuccess);
    } else if (action === 'toggle-menu') {
      menuOpen = !menuOpen;
      render();
    } else if (action === 'logout') {
      handleLogout();
    }
  });

  // Bấm ra ngoài menu thì đóng menu
  document.addEventListener('click', (e) => {
    if (menuOpen && !e.target.closest('.user-menu')) {
      menuOpen = false;
      render();
    }
  });

  render();

  // Mở lại trang: khôi phục phiên đăng nhập từ token đã lưu
  if (isLoading) {
    authService
      .fetchCurrentUser()
      .then((user) => {
        currentUser = user;
      })
      .catch((error) => {
        // 401 = token hết hạn hẳn (refresh cũng thất bại) thì xoá token
        if (error.status === 401) {
          session.clearSession();
          refreshSidebar();
        }
      })
      .then(() => {
        isLoading = false;
        render();
      });
  }
};
