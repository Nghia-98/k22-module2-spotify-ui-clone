import { escapeHtml } from '../utils/dom';
import { formatTotalTime } from '../utils/format';
import { renderTrackList } from '../components/track-list';
import { renderDetailHeader, renderDetailActions } from '../components/detail-header';
import { showToast } from '../components/toast';
import { navigate } from '../router';
import { refreshSidebar } from '../components/sidebar';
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

  return `
    ${renderDetailHeader({
      image: playlist.image_url,
      type: playlist.is_public ? 'Public Playlist' : 'Private Playlist',
      title: playlist.name,
      description: playlist.description,
      meta: `<strong>${escapeHtml(owner)}</strong> • ${songs}, ${formatTotalTime(playlist.total_duration)}`,
      centered: true,
    })}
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

  // Chỉ gắn 1 listener cho cả khung (event delegation),
  // nên vẽ lại innerHTML không làm mất sự kiện.
  view.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-action]');
    if (!button) return;

    button.disabled = true;
    try {
      await handleAction(button.dataset.action);
      view.innerHTML = renderPlaylist(playlist, tracks); // vẽ lại với dữ liệu mới
    } catch (error) {
      showToast(error.message, 'error');
      button.disabled = false;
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
