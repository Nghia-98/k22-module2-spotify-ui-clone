import { escapeHtml } from '../utils/dom';
import { formatTotalTime } from '../utils/format';
import { renderTrackList } from '../components/track-list';
import { renderDetailHeader, renderDetailActions } from '../components/detail-header';
import { showToast } from '../components/toast';
import { navigate } from '../router';
import { refreshSidebar } from '../components/sidebar';
import { bindPlayButtons } from '../components/player';
import { openEditPlaylistModal } from '../components/edit-playlist.modal';
import * as session from '../services/session';
import * as playlistService from '../services/playlist.service';
import * as trackService from '../services/track.service';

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
    audioUrl: track.track_audio_url,
  };
};

// Bài hát từ API liked tracks (/me/tracks/liked) dùng tên trường khác playlist tracks
const toLikedTrackRow = (track) => {
  return {
    id: track.id,
    title: track.title,
    image: track.image_url,
    artistId: track.artist_id,
    artistName: track.artist_name,
    albumId: track.album_id,
    albumTitle: track.album_title,
    duration: track.duration,
    audioUrl: track.audio_url,
  };
};

// "Liked Songs" của mình: playlist hệ thống nên không có nút nào (không xoá, không đổi tên, ảnh)
const isMyLikedSongs = (playlist) => {
  return Boolean(playlist.is_owner) && playlistService.isLikedSongs(playlist);
};

// Các nút bên cạnh nút Play. Chỉ hiện khi đã đăng nhập (các API này cần token).
//   - Liked Songs: không có nút
//   - Playlist của mình: Make public / Make private, Delete
//   - Playlist của người khác: Save to Your Library / Remove from Your Library
const renderButtons = (playlist) => {
  if (session.getAccessToken() === null) return '';
  if (isMyLikedSongs(playlist)) return '';

  if (playlist.is_owner) {
    const toggleText = playlist.is_public ? 'Make private' : 'Make public';
    return `
      <button class="btn btn--outline" type="button" data-action="toggle-public">${toggleText}</button>
      <button class="btn btn--outline" type="button" data-action="delete">Delete</button>`;
  }

  const followText = playlist.is_following ? 'Remove from Your Library' : 'Save to Your Library';
  return `<button class="btn btn--outline" type="button" data-action="toggle-follow">${followText}</button>`;
};

// rows: các bài hát đã đổi về dạng track-list cần
const renderPlaylist = (playlist, rows) => {
  const songs = playlist.total_tracks === 1 ? '1 song' : `${playlist.total_tracks} songs`;
  const owner = playlist.user_display_name || playlist.user_username;

  const trackListHtml =
    rows.length > 0
      ? renderTrackList(rows)
      : `<p class="section__message">This playlist is empty.</p>`;

  // Playlist của chính mình (và đã đăng nhập): bấm ảnh để đổi ảnh, bấm tên để sửa
  const isOwner =
    Boolean(playlist.is_owner) && !isMyLikedSongs(playlist) && session.getAccessToken() !== null;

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
  let rows = [];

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
    view.innerHTML = renderPlaylist(playlist, rows);
    refreshSidebar(); // tên hoặc ảnh thay đổi nên danh sách bên Sidebar cũng phải đổi
  };

  bindPlayButtons(view, () => rows); // nút Play và nút phát ở mỗi bài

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
      view.innerHTML = renderPlaylist(playlist, rows); // vẽ lại với dữ liệu mới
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
    .then(async (results) => {
      playlist = results[0];
      rows = results[1].map((track) => toTrackRow(track));

      // Liked Songs: bài hát lấy từ API liked tracks. Số bài và thời lượng tính lại từ danh sách này
      if (isMyLikedSongs(playlist) && session.getAccessToken() !== null) {
        const likedTracks = await trackService.getLikedTracks();
        rows = likedTracks.map((track) => toLikedTrackRow(track));
        playlist.total_tracks = rows.length;
        playlist.total_duration = rows.reduce((total, row) => total + row.duration, 0);
      }

      view.innerHTML = renderPlaylist(playlist, rows);
    })
    .catch((error) => {
      view.innerHTML = `<p class="section__message">${escapeHtml(error.message)}</p>`;
    });
};

export default { path: '/playlist/:id', render, bind };
