import { escapeHtml } from '../utils/dom';
import { formatTotalTime } from '../utils/format';
import { renderTrackList } from '../components/track-list';
import { renderDetailHeader, renderDetailActions } from '../components/detail-header';
import { showToast } from '../components/toast';
import { navigate } from '../router';
import { refreshSidebar } from '../components/sidebar';
import { openEditPlaylistModal } from '../components/edit-playlist.modal';
import * as session from '../services/session';
import * as playlistService from '../services/playlist.service';

// Đổi 1 bài hát trong response của API thành dạng mà track-list cần
const toTrackRow = (track) => {
  return {
    id: track.track_id,
    title: track.track_title,
    image: track.track_image_url,
    artistId: track.artist_id,
    artistName: track.artist_name,
    albumId: track.album_id,
    albumTitle: track.album_title,
    duration: track.track_duration,
  };
};

// Các nút bên cạnh nút Play. Chỉ hiện khi đã đăng nhập (các API này cần token).
//   - Playlist của mình: Make public / Make private, Delete
//   - Playlist của người khác: Save to Your Library / Remove from Your Library
const renderButtons = (playlist) => {
  if (session.getAccessToken() === null) return '';

  if (playlist.is_owner) {
    const toggleText = playlist.is_public ? 'Make private' : 'Make public';
    return `
      <button class="btn btn--outline" type="button" data-action="toggle-public">${toggleText}</button>
      <button class="btn btn--outline" type="button" data-action="delete">Delete</button>`;
  }

  const followText = playlist.is_following ? 'Remove from Your Library' : 'Save to Your Library';
  return `<button class="btn btn--outline" type="button" data-action="toggle-follow">${followText}</button>`;
};

const renderPlaylist = (playlist, tracks) => {
  const songs = playlist.total_tracks === 1 ? '1 song' : `${playlist.total_tracks} songs`;
  const owner = playlist.user_display_name || playlist.user_username;

  const trackListHtml =
    tracks.length > 0
      ? renderTrackList(tracks.map((track) => toTrackRow(track)))
      : `<p class="section__message">This playlist is empty.</p>`;

  // Playlist của chính mình (và đã đăng nhập): bấm ảnh để đổi ảnh, bấm tên để sửa
  const isOwner = Boolean(playlist.is_owner) && session.getAccessToken() !== null;

  return `
    ${renderDetailHeader({
      image: playlist.image_url,
      type: playlist.is_public ? 'Public Playlist' : 'Private Playlist',
      title: playlist.name,
      description: playlist.description,
      meta: `<strong>${escapeHtml(owner)}</strong> • ${songs}, ${formatTotalTime(playlist.total_duration)}`,
      centered: true,
      editable: isOwner,
    })}
    ${isOwner ? `<input id="cover-input" type="file" accept="image/*" hidden />` : ''}
    ${renderDetailActions(renderButtons(playlist), true)}
    ${trackListHtml}`;
};

// Trang chỉ vẽ khung chờ, dữ liệu được tải trong bind
const render = () => {
  return `<div id="playlist-view"><p class="section__message">Loading...</p></div>`;
};

const bind = (params) => {
  // Lấy khung ngay bây giờ để nếu người dùng chuyển trang sớm thì không điền nhầm sang trang khác
  const view = document.querySelector('#playlist-view');

  let playlist = null;
  let tracks = [];

  // Thực hiện việc của một nút. Sau khi API thành công thì cập nhật dữ liệu đang giữ.
  const handleAction = async (action) => {
    if (action === 'toggle-public') {
      // API cần đủ name, description, is_public
      const updated = await playlistService.updatePlaylist(playlist.id, {
        name: playlist.name,
        description: playlist.description || '',
        is_public: !playlist.is_public,
      });
      playlist.is_public = updated.is_public;
    } else if (action === 'toggle-follow') {
      const result = playlist.is_following
        ? await playlistService.unfollowPlaylist(playlist.id)
        : await playlistService.followPlaylist(playlist.id);
      playlist.is_following = result.is_following;
      refreshSidebar(); // thư viện thay đổi
    } else if (action === 'delete') {
      await playlistService.deletePlaylist(playlist.id);
      refreshSidebar(); // playlist đã bị xoá
      navigate('/'); // playlist đã bị xoá nên về trang chủ
    }
  };

  // Sau khi lưu tên / mô tả / ảnh: cập nhật dữ liệu đang giữ, vẽ lại trang và Sidebar
  const applyUpdate = (updated) => {
    playlist.name = updated.name;
    playlist.description = updated.description;
    playlist.image_url = updated.image_url;
    playlist.is_public = updated.is_public;
    view.innerHTML = renderPlaylist(playlist, tracks);
    refreshSidebar(); // tên hoặc ảnh thay đổi nên danh sách bên Sidebar cũng phải đổi
  };

  // Chỉ gắn 1 listener cho cả khung (event delegation),
  // nên vẽ lại innerHTML không làm mất sự kiện.
  view.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-action]');
    if (!button) return;

    // Hai nút này không gọi API ngay nên không khoá nút, cũng không vẽ lại trang
    if (button.dataset.action === 'choose-cover') {
      view.querySelector('#cover-input').click(); // mở hộp thoại chọn ảnh trên máy
      return;
    }
    if (button.dataset.action === 'edit-details') {
      openEditPlaylistModal(playlist, applyUpdate);
      return;
    }

    button.disabled = true;
    try {
      await handleAction(button.dataset.action);
      view.innerHTML = renderPlaylist(playlist, tracks); // vẽ lại với dữ liệu mới
    } catch (error) {
      showToast(error.message, 'error');
      button.disabled = false;
    }
  });

  // Chọn ảnh xong thì upload rồi cập nhật playlist ngay (giữ nguyên tên và mô tả)
  view.addEventListener('change', async (e) => {
    if (e.target.id !== 'cover-input') return;

    const file = e.target.files[0];
    if (!file) return;

    try {
      const updated = await playlistService.savePlaylist(playlist, {
        name: playlist.name,
        description: playlist.description || '',
        file: file,
      });
      applyUpdate(updated);
    } catch (error) {
      showToast(error.message, 'error');
    }
  });

  // Gọi 2 API cùng lúc cho nhanh
  Promise.all([
    playlistService.getPlaylist(params.id),
    playlistService.getPlaylistTracks(params.id),
  ])
    .then((results) => {
      playlist = results[0];
      tracks = results[1];
      view.innerHTML = renderPlaylist(playlist, tracks);
    })
    .catch((error) => {
      view.innerHTML = `<p class="section__message">${escapeHtml(error.message)}</p>`;
    });
};

export default { path: '/playlist/:id', render, bind };
