import { escapeHtml } from '../utils/dom';
import { formatTime } from '../utils/format';
import { renderDetailHeader, renderDetailActions } from '../components/detail-header';
import { showToast } from '../components/toast';
import { bindPlayButtons } from '../components/player';
import * as session from '../services/session';
import * as trackService from '../services/track.service';
import * as playlistService from '../services/playlist.service';
import iconMore from '../assets/icons/more.svg?raw';
import iconChevron from '../assets/icons/chevron-right.svg?raw';

// Các dòng trong menu cấp 2: danh sách playlist của mình.
// playlists = null nghĩa là đang tải.
const renderPlaylistItems = (playlists) => {
  if (playlists === null) return `<p class="menu__message">Loading...</p>`;
  if (playlists.length === 0) return `<p class="menu__message">No playlists yet.</p>`;

  return playlists
    .map(
      (playlist) => `
      <button class="menu__item" type="button" data-action="add-to-playlist" data-playlist-id="${escapeHtml(playlist.id)}">${escapeHtml(playlist.name)}</button>`
    )
    .join('');
};

// Nút "..." và menu của nó. Chỉ hiện khi đã đăng nhập (các API này cần token).
//   menu cấp 1: Add to Playlist, Save to Your Liked Songs
//   menu cấp 2: danh sách playlist (hiện khi bấm "Add to Playlist")
const renderMenu = (state) => {
  if (session.getAccessToken() === null) return '';

  const likeText = state.track.is_liked
    ? 'Remove from Your Liked Songs'
    : 'Save to Your Liked Songs';

  return `
    <div class="menu-anchor">
      <button class="icon-btn" type="button" data-action="toggle-menu" aria-label="More options">${iconMore}</button>
      <div class="menu" ${state.menuOpen ? '' : 'hidden'}>
        <div class="menu__group">
          <button class="menu__item menu__item--parent" type="button" data-action="toggle-submenu">
            <span>Add to Playlist</span>${iconChevron}
          </button>
          <div class="menu__sub" ${state.submenuOpen ? '' : 'hidden'}>
            ${renderPlaylistItems(state.playlists)}
          </div>
        </div>
        <button class="menu__item" type="button" data-action="toggle-like">${likeText}</button>
      </div>
    </div>`;
};

// state = { track, menuOpen, submenuOpen, playlists }
const renderTrack = (state) => {
  const track = state.track;

  // Dòng thông tin: tên ca sĩ • tên album • thời lượng
  // Một số bài hát không thuộc album nào thì bỏ phần album
  const artist = `<a href="/artist/${escapeHtml(track.artist_id)}"><strong>${escapeHtml(track.artist_name)}</strong></a>`;
  const album =
    track.album_id && track.album_title
      ? ` • <a href="/album/${escapeHtml(track.album_id)}">${escapeHtml(track.album_title)}</a>`
      : '';

  return `
    ${renderDetailHeader({
      image: track.image_url,
      type: 'Song',
      title: track.title,
      meta: `${artist}${album} • ${formatTime(track.duration)}`,
      centered: true,
    })}
    ${renderDetailActions(renderMenu(state), true)}`;
};

// Trang chỉ vẽ khung chờ, dữ liệu được tải trong bind
const render = () => {
  return `<div id="track-view"><p class="section__message">Loading...</p></div>`;
};

const bind = (params) => {
  // Lấy khung ngay bây giờ để nếu người dùng chuyển trang sớm thì không điền nhầm sang trang khác
  const view = document.querySelector('#track-view');

  // Mọi thứ trang đang nhớ. Đổi state rồi gọi draw() để vẽ lại.
  const state = { track: null, menuOpen: false, submenuOpen: false, playlists: null };

  const draw = () => {
    view.innerHTML = renderTrack(state);
  };

  // Nút Play phát đúng bài này (danh sách chỉ có 1 bài)
  bindPlayButtons(view, () => {
    const track = state.track;
    return [
      {
        id: track.id,
        title: track.title,
        image: track.image_url,
        artistId: track.artist_id,
        artistName: track.artist_name,
        duration: track.duration,
        audioUrl: track.audio_url,
      },
    ];
  });

  const closeMenu = () => {
    state.menuOpen = false;
    state.submenuOpen = false;
  };

  // Tải playlist của mình mỗi lần mở menu cấp 2, để luôn là danh sách mới nhất
  const loadPlaylists = async () => {
    try {
      const playlists = await playlistService.getMyPlaylists();
      // Bỏ playlist hệ thống "Liked Songs", vì đã có nút "Save to Your Liked Songs"
      state.playlists = playlists.filter((playlist) => !playlistService.isLikedSongs(playlist));
      draw();
    } catch (error) {
      showToast(error.message, 'error');
      state.submenuOpen = false;
      draw();
    }
  };

  // Chỉ gắn 1 listener cho cả khung (event delegation),
  // nên vẽ lại innerHTML không làm mất sự kiện.
  view.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;

    // Bấm "..." thì mở / đóng menu
    if (action === 'toggle-menu') {
      state.menuOpen = !state.menuOpen;
      state.submenuOpen = false;
      draw();
      return;
    }

    // Bấm "Add to Playlist" thì mở / đóng danh sách playlist
    if (action === 'toggle-submenu') {
      state.submenuOpen = !state.submenuOpen;
      if (state.submenuOpen) state.playlists = null; // đang tải
      draw();
      if (state.submenuOpen) await loadPlaylists();
      return;
    }

    // Các nút còn lại gọi API
    button.disabled = true;
    try {
      if (action === 'toggle-like') {
        if (state.track.is_liked) {
          await trackService.unlikeTrack(state.track.id);
          state.track.is_liked = false;
        } else {
          await trackService.likeTrack(state.track.id);
          state.track.is_liked = true;
        }
      } else if (action === 'add-to-playlist') {
        const playlistId = button.dataset.playlistId;
        await playlistService.addTrackToPlaylist(playlistId, state.track.id);
        const playlist = state.playlists.find((item) => item.id === playlistId);
        showToast(`Added to ${playlist.name}`);
      }
      closeMenu();
      draw(); // vẽ lại với dữ liệu mới
    } catch (error) {
      showToast(error.message, 'error');
      button.disabled = false;
    }
  });

  // Bấm ra ngoài menu thì đóng menu.
  // Listener này gắn vào document nên phải tự gỡ khi trang đã bị thay bằng trang khác.
  const closeMenuOnOutsideClick = (e) => {
    if (!view.isConnected) {
      document.removeEventListener('click', closeMenuOnOutsideClick);
      return;
    }
    if (state.menuOpen && !e.target.closest('.menu-anchor')) {
      closeMenu();
      draw();
    }
  };
  document.addEventListener('click', closeMenuOnOutsideClick);

  trackService
    .getTrack(params.id)
    .then((track) => {
      state.track = track;
      draw();
    })
    .catch((error) => {
      view.innerHTML = `<p class="section__message">${escapeHtml(error.message)}</p>`;
    });
};

export default { path: '/track/:id', render, bind };
