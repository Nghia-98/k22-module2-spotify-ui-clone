import { escapeHtml } from '../utils/dom';
import { showToast } from './toast';
import { navigate } from '../router';
import * as session from '../services/session';
import * as libraryService from '../services/library.service';
import * as playlistService from '../services/playlist.service';
import * as albumService from '../services/album.service';
import * as artistService from '../services/artist.service';
import iconSearch from '../assets/icons/search.svg?raw';
import iconList from '../assets/icons/menu.svg?raw';
import iconGrid from '../assets/icons/grid.svg?raw';
import iconCheck from '../assets/icons/check.svg?raw';
import iconPlus from '../assets/icons/plus.svg?raw';
import iconChevronDown from '../assets/icons/chevron-down.svg?raw';

// Các bộ lọc (nút bên dưới tiêu đề)
const FILTERS = [
  { value: 'playlist', label: 'Playlists' },
  { value: 'artist', label: 'Artists' },
  { value: 'album', label: 'Albums' },
];

// Các cách sắp xếp
const SORTS = [
  { value: 'recent', label: 'Recently added' },
  { value: 'alphabetical', label: 'Alphabetical' },
  { value: 'creator', label: 'Creator' },
];

// 4 chế độ hiển thị. grid = true thì xếp thành lưới.
const VIEWS = [
  { value: 'compact-list', label: 'Compact list', grid: false },
  { value: 'default-list', label: 'Default list', grid: false },
  { value: 'compact-grid', label: 'Compact grid', grid: true },
  { value: 'default-grid', label: 'Default grid', grid: true },
];

const TYPE_LABELS = { playlist: 'Playlist', artist: 'Artist', album: 'Album' };

// ===== Lọc và sắp xếp (không đụng vào màn hình, chỉ tính toán) =====

const sortItems = (items, sort) => {
  const sorted = [...items]; // sao chép để không làm thay đổi mảng gốc

  if (sort === 'alphabetical') {
    sorted.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  } else if (sort === 'creator') {
    // Cùng người tạo thì xếp theo tên
    sorted.sort(
      (a, b) => a.creator.localeCompare(b.creator, 'vi') || a.name.localeCompare(b.name, 'vi')
    );
  } else {
    // Recently added: thêm gần đây nhất lên đầu
    sorted.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
  }
  return sorted;
};

// ===== Vẽ HTML =====

// Dòng phụ: "Playlist • tên chủ sở hữu" (nghệ sĩ không có chủ sở hữu nên chỉ có "Artist")
const getSubtitle = (item) => {
  const typeText = TYPE_LABELS[item.type];
  return item.owner ? `${typeText} • ${item.owner}` : typeText;
};

// Một item của thư viện, vẽ theo chế độ hiển thị đang chọn
const renderItem = (item, view) => {
  const typeText = TYPE_LABELS[item.type];
  const subtitle = getSubtitle(item);
  const name = escapeHtml(item.name);

  // Ảnh nghệ sĩ bo tròn. Không có ảnh thì hiện ô xám.
  const imageClass =
    item.type === 'artist' ? 'lib-item__image lib-item__image--round' : 'lib-item__image';
  const image = item.image
    ? `<img class="${imageClass}" src="${escapeHtml(item.image)}" alt="" loading="lazy" />`
    : `<div class="${imageClass}"></div>`;

  // Mở trang chi tiết khi bấm. data-key để tìm lại item khi bấm chuột phải.
  const attributes = `href="${escapeHtml(item.href)}" data-key="${item.type}:${escapeHtml(item.id)}"`;

  if (view === 'compact-list') {
    return `
      <a class="lib-item lib-item--compact-list flex items-center justify-between gap-2" ${attributes}>
        <span class="lib-item__name truncate">${name}</span>
        <span class="lib-item__sub shrink-0">${typeText}</span>
      </a>`;
  }

  if (view === 'compact-grid') {
    // Chỉ có ảnh. Rê chuột vào thì hiện tên + thể loại + người sở hữu (thuộc tính title)
    return `
      <a class="lib-item lib-item--compact-grid" ${attributes} title="${escapeHtml(item.name)}&#10;${escapeHtml(subtitle)}">
        ${image}
      </a>`;
  }

  const layoutClass = view === 'default-grid' ? 'flex flex-col gap-2' : 'flex items-center gap-3';
  return `
    <a class="lib-item lib-item--${view} ${layoutClass}" ${attributes}>
      ${image}
      <div class="min-w-0">
        <p class="lib-item__name truncate">${name}</p>
        <p class="lib-item__sub truncate">${escapeHtml(subtitle)}</p>
      </div>
    </a>`;
};

// Cách xếp các item: danh sách (1 cột) hay lưới. Sidebar càng rộng (xl, 2xl) thì lưới càng nhiều cột.
const getListClass = (view) => {
  if (view === 'compact-grid') return 'grid grid-cols-4 gap-2 xl:grid-cols-5 2xl:grid-cols-6';
  if (view === 'default-grid') return 'grid grid-cols-2 gap-2 xl:grid-cols-3';
  return 'flex flex-col';
};

// Một dòng trong menu thả xuống, dòng đang chọn có dấu tick
const renderOption = (action, option, selectedValue) => {
  const tick = option.value === selectedValue ? iconCheck : '';
  return `
    <button class="menu__item menu__item--parent" type="button" data-action="${action}" data-value="${option.value}">
      <span>${option.label}</span>${tick}
    </button>`;
};

// ===== Sidebar =====

// refreshSidebar() cho các trang khác gọi khi thư viện thay đổi (follow, like, xoá...)
let reloadLibrary = () => {};
export const refreshSidebar = () => reloadLibrary();

export const mountSidebar = (root) => {
  // Mọi thứ Sidebar đang nhớ. Đổi state rồi vẽ lại phần bị ảnh hưởng.
  const state = {
    status: 'loading', // "loading" | "ready" | "error" | "guest" (chưa đăng nhập)
    items: [],
    filter: null, // null = tất cả, hoặc "playlist" | "artist" | "album"
    sort: 'recent',
    view: 'default-list',
    searchOpen: false,
    keyword: '',
    openMenu: null, // menu thả xuống đang mở: null | "sort" | "view"
  };
  let loadCount = 0; // đếm số lần tải, để bỏ qua kết quả của lần tải cũ đến muộn

  // Khung chỉ vẽ MỘT LẦN. Phần điều khiển và danh sách vẽ lại riêng,
  // để gõ tìm kiếm chỉ vẽ lại danh sách, không làm mất ô nhập.
  root.innerHTML = `
    <div class="flex h-full min-h-0 flex-col">
      <div class="flex items-center justify-between px-4 pt-4 pb-3">
        <h2 class="library__title">Your Library</h2>
        <button class="icon-btn icon-btn--sm" type="button" data-action="create-playlist" aria-label="Create playlist" data-tooltip="Create playlist" data-tooltip-position="top" hidden>${iconPlus}</button>
      </div>
      <div id="library-controls"></div>
      <div id="library-list" class="library__list min-h-0 flex-1 overflow-y-auto px-2 pb-2"></div>
    </div>`;

  const createButton = root.querySelector('[data-action=create-playlist]');
  const controlsBox = root.querySelector('#library-controls');
  const listBox = root.querySelector('#library-list');

  // ----- Phần điều khiển: bộ lọc, tìm kiếm, sắp xếp, chế độ hiển thị -----
  const drawControls = () => {
    if (state.status !== 'ready') {
      controlsBox.innerHTML = '';
      return;
    }

    const chips = FILTERS.map((filter) => {
      const activeClass = state.filter === filter.value ? 'chip chip--active' : 'chip';
      return `<button class="${activeClass}" type="button" data-action="toggle-filter" data-value="${filter.value}">${filter.label}</button>`;
    }).join('');

    // Chưa bấm icon search thì chỉ có icon. Bấm rồi thì hiện ô nhập.
    const searchHtml = state.searchOpen
      ? `<div class="flex min-w-0 flex-1 items-center gap-1">
           <button class="icon-btn icon-btn--sm" type="button" data-action="toggle-search" aria-label="Search in Your Library" data-tooltip="Search in Your Library">${iconSearch}</button>
           <input class="library__search" id="library-search" type="text" placeholder="Search in Your Library" autocomplete="off" value="${escapeHtml(state.keyword)}" />
         </div>`
      : `<button class="icon-btn icon-btn--sm" type="button" data-action="toggle-search" aria-label="Search in Your Library" data-tooltip="Search in Your Library">${iconSearch}</button>
         <div class="flex-1"></div>`;

    // Khi ô tìm kiếm đang mở thì ẩn chữ của nút sắp xếp cho đỡ chật
    const currentSort = SORTS.find((sort) => sort.value === state.sort);
    const sortLabel = state.searchOpen ? '' : `<span>${currentSort.label}</span>`;
    const currentView = VIEWS.find((view) => view.value === state.view);

    controlsBox.innerHTML = `
      <div class="flex gap-2 px-4 pb-5">${chips}</div>
      <div class="flex items-center gap-1 px-2 pb-4">
        ${searchHtml}
        <div class="menu-anchor">
          <button class="library__sort flex items-center gap-1" type="button" data-action="toggle-menu" data-value="sort" aria-label="Sort by">
            ${sortLabel}${iconChevronDown}
          </button>
          <div class="menu menu--right" ${state.openMenu === 'sort' ? '' : 'hidden'}>
            ${SORTS.map((sort) => renderOption('set-sort', sort, state.sort)).join('')}
          </div>
        </div>
        <div class="menu-anchor">
          <button class="icon-btn icon-btn--sm" type="button" data-action="toggle-menu" data-value="view" aria-label="Change view">
            ${currentView.grid ? iconGrid : iconList}
          </button>
          <div class="menu menu--right" ${state.openMenu === 'view' ? '' : 'hidden'}>
            ${VIEWS.map((view) => renderOption('set-view', view, state.view)).join('')}
          </div>
        </div>
      </div>`;
  };

  // ----- Danh sách -----
  // Áp dụng lần lượt: bộ lọc loại, từ khoá tìm kiếm, rồi sắp xếp
  const getVisibleItems = () => {
    let items = state.items;
    if (state.filter) {
      items = items.filter((item) => item.type === state.filter);
    }
    const keyword = state.keyword.trim().toLowerCase();
    if (keyword) {
      items = items.filter((item) => item.name.toLowerCase().includes(keyword));
    }
    return sortItems(items, state.sort);
  };

  const drawList = () => {
    if (state.status === 'guest') {
      listBox.innerHTML = `<p class="library__message">Log in to see your library.</p>`;
      return;
    }
    if (state.status === 'loading') {
      listBox.innerHTML = `<p class="library__message">Loading...</p>`;
      return;
    }
    if (state.status === 'error') {
      listBox.innerHTML = `<p class="library__message">Could not load your library.</p>`;
      return;
    }

    const items = getVisibleItems();
    if (items.length === 0) {
      const text = state.items.length === 0 ? 'Your library is empty.' : 'No results found.';
      listBox.innerHTML = `<p class="library__message">${text}</p>`;
      return;
    }

    listBox.innerHTML = `
      <div class="${getListClass(state.view)}">
        ${items.map((item) => renderItem(item, state.view)).join('')}
      </div>`;
  };

  const drawAll = () => {
    createButton.hidden = state.status === 'guest'; // chưa đăng nhập thì ẩn nút "+"
    drawControls();
    drawList();
  };

  // ----- Tải dữ liệu -----
  reloadLibrary = async () => {
    loadCount = loadCount + 1;
    const thisLoad = loadCount;

    if (session.getAccessToken() === null) {
      state.status = 'guest';
      state.items = [];
      drawAll();
      return;
    }

    // Lần tải đầu mới hiện "Loading...". Các lần sau giữ nguyên danh sách cũ cho đỡ nhấp nháy.
    if (state.status !== 'ready') {
      state.status = 'loading';
      drawAll();
    }

    try {
      const items = await libraryService.getLibrary();
      if (thisLoad !== loadCount) return; // đã có lần tải mới hơn
      state.items = items;
      state.status = 'ready';
    } catch (error) {
      if (thisLoad !== loadCount) return;
      state.status = 'error';
    }
    drawAll();
  };

  // ----- Tạo playlist mới -----
  // Gọi API tạo playlist tên "My Playlist" (API tự đánh số nếu trùng), rồi mở trang playlist đó
  const createPlaylist = async (button) => {
    button.disabled = true;
    try {
      const playlist = await playlistService.createPlaylist('My Playlist');
      reloadLibrary(); // hiện playlist mới trong danh sách
      navigate(`/playlist/${playlist.id}`);
    } catch (error) {
      showToast(error.message, 'error');
    }
    button.disabled = false;
  };

  // ----- Các nút điều khiển (event delegation: 1 listener cho cả Sidebar) -----
  root.addEventListener('click', (e) => {
    const button = e.target.closest('[data-action]');
    if (!button) return;

    const action = button.dataset.action;
    const value = button.dataset.value;

    if (action === 'create-playlist') {
      createPlaylist(button);
    } else if (action === 'toggle-filter') {
      // Bấm lại nút đang chọn thì bỏ lọc (hiện tất cả)
      state.filter = state.filter === value ? null : value;
      drawAll();
    } else if (action === 'toggle-search') {
      state.searchOpen = !state.searchOpen;
      if (!state.searchOpen) state.keyword = ''; // đóng ô tìm kiếm thì xoá từ khoá
      drawAll();
      if (state.searchOpen) root.querySelector('#library-search').focus();
    } else if (action === 'toggle-menu') {
      state.openMenu = state.openMenu === value ? null : value;
      drawControls();
    } else if (action === 'set-sort') {
      state.sort = value;
      state.openMenu = null;
      drawAll();
    } else if (action === 'set-view') {
      state.view = value;
      state.openMenu = null;
      drawAll();
    }
  });

  // Gõ vào ô tìm kiếm: chỉ vẽ lại danh sách
  root.addEventListener('input', (e) => {
    if (e.target.id === 'library-search') {
      state.keyword = e.target.value;
      drawList();
    }
  });

  // Bấm ra ngoài thì đóng menu thả xuống
  document.addEventListener('click', (e) => {
    if (state.openMenu && !e.target.closest('.menu-anchor')) {
      state.openMenu = null;
      drawControls();
    }
  });

  // ----- Menu chuột phải -----
  const contextMenu = document.createElement('div');
  contextMenu.className = 'menu menu--context';
  contextMenu.hidden = true;
  document.body.append(contextMenu);

  let contextItem = null; // item đang được mở menu

  const closeContextMenu = () => {
    contextMenu.hidden = true;
    contextItem = null;
  };

  // Nghệ sĩ: Unfollow. Playlist/Album: Remove from Your Library. Playlist của mình: Delete.
  const getContextLabel = (item) => {
    if (item.type === 'artist') return 'Unfollow';
    if (item.type === 'playlist' && item.isMine) return 'Delete';
    return 'Remove from Your Library';
  };

  const openContextMenu = (item, x, y) => {
    contextItem = item;
    contextMenu.innerHTML = `<button class="menu__item" type="button">${getContextLabel(item)}</button>`;
    contextMenu.hidden = false;

    // Đặt tại con trỏ chuột, nhưng không để tràn ra ngoài cửa sổ
    const left = Math.min(x, window.innerWidth - contextMenu.offsetWidth - 8);
    const top = Math.min(y, window.innerHeight - contextMenu.offsetHeight - 8);
    contextMenu.style.left = `${left}px`;
    contextMenu.style.top = `${top}px`;
  };

  const runContextAction = async () => {
    const item = contextItem;
    closeContextMenu();

    try {
      if (item.type === 'artist') {
        await artistService.unfollowArtist(item.id);
      } else if (item.type === 'album') {
        await albumService.unlikeAlbum(item.id);
      } else if (item.isMine) {
        await playlistService.deletePlaylist(item.id);
      } else {
        await playlistService.unfollowPlaylist(item.id);
      }
    } catch (error) {
      showToast(error.message, 'error');
      return;
    }

    await reloadLibrary();

    // Đang mở đúng trang của item đó thì tải lại cho khớp (playlist đã xoá thì về trang chủ)
    if (location.pathname === item.href) {
      navigate(item.type === 'playlist' && item.isMine ? '/' : item.href);
    }
  };

  contextMenu.addEventListener('click', runContextAction);

  // Chuột phải: nếu trúng một item thì mở menu, còn không thì đóng menu cũ
  document.addEventListener('contextmenu', (e) => {
    closeContextMenu();

    const link = e.target.closest('.lib-item');
    if (!link || !root.contains(link)) return;

    const item = state.items.find((entry) => `${entry.type}:${entry.id}` === link.dataset.key);
    if (!item) return;

    // "Liked Songs" là playlist hệ thống, không xoá được nên không có menu
    if (item.type === 'playlist' && item.isMine && playlistService.isLikedSongs(item)) return;

    e.preventDefault(); // không hiện menu mặc định của trình duyệt
    openContextMenu(item, e.clientX, e.clientY);
  });

  // Bấm chỗ khác hoặc cuộn danh sách thì đóng menu chuột phải
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu--context')) closeContextMenu();
  });
  listBox.addEventListener('scroll', closeContextMenu);

  reloadLibrary();
};
