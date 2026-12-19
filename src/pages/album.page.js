import { escapeHtml } from '../utils/dom';
import { formatTotalTime } from '../utils/format';
import { renderTrackList } from '../components/track-list';
import { renderDetailHeader, renderDetailActions } from '../components/detail-header';
import { showToast } from '../components/toast';
import { bindPlayButtons } from '../components/player';
import { refreshSidebar } from '../components/sidebar';
import * as session from '../services/session';
import * as albumService from '../services/album.service';

// Đổi 1 bài hát trong response của API thành dạng mà track-list cần.
// Bài hát của album không có tên album, nên lấy từ chính album.
const toTrackRow = (track, album) => {
  return {
    id: track.id,
    title: track.title,
    image: track.image_url,
    artistId: track.artist_id,
    artistName: track.artist_name,
    albumId: album.id,
    albumTitle: album.title,
    duration: track.duration,
    audioUrl: track.audio_url,
  };
};

// Nút Save / Remove to Your Library. Chỉ hiện khi đã đăng nhập (API cần token).
const renderButtons = (album) => {
  if (session.getAccessToken() === null) return '';

  const text = album.is_liked ? 'Remove from Your Library' : 'Save to Your Library';
  return `<button class="btn btn--outline" type="button" data-action="toggle-like">${text}</button>`;
};

const renderAlbum = (album, tracks) => {
  const songs = album.total_tracks === 1 ? '1 song' : `${album.total_tracks} songs`;
  const plays = Number(album.play_count).toLocaleString('en-US');

  // Người sở hữu album là nghệ sĩ, bấm vào để sang trang nghệ sĩ
  const owner = `<a href="/artist/${escapeHtml(album.artist_id)}"><strong>${escapeHtml(album.artist_name)}</strong></a>`;

  const trackListHtml =
    tracks.length > 0
      ? renderTrackList(
          tracks.map((track) => toTrackRow(track, album)),
          false
        )
      : `<p class="section__message">This album has no songs yet.</p>`;

  return `
    ${renderDetailHeader({
      image: album.cover_image_url,
      type: 'Album',
      title: album.title,
      description: album.description,
      meta: `${owner} • ${songs}, ${formatTotalTime(album.total_duration)} • ${plays} plays`,
      centered: true,
    })}
    ${renderDetailActions(renderButtons(album), true)}
    ${trackListHtml}`;
};

// Trang chỉ vẽ khung chờ, dữ liệu được tải trong bind
const render = () => {
  return `<div id="album-view"><p class="section__message">Loading...</p></div>`;
};

const bind = (params) => {
  // Lấy khung ngay bây giờ để nếu người dùng chuyển trang sớm thì không điền nhầm sang trang khác
  const view = document.querySelector('#album-view');

  let album = null;
  let tracks = [];

  // Nút Play và nút phát ở mỗi bài
  bindPlayButtons(view, () => tracks.map((track) => toTrackRow(track, album)));

  // Chỉ gắn 1 listener cho cả khung (event delegation),
  // nên vẽ lại innerHTML không làm mất sự kiện.
  view.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-action]');
    if (!button) return;

    button.disabled = true;
    try {
      if (album.is_liked) {
        await albumService.unlikeAlbum(album.id);
        album.is_liked = false;
      } else {
        await albumService.likeAlbum(album.id);
        album.is_liked = true;
      }
      refreshSidebar(); // thư viện thay đổi
      view.innerHTML = renderAlbum(album, tracks); // vẽ lại với dữ liệu mới
    } catch (error) {
      showToast(error.message, 'error');
      button.disabled = false;
    }
  });

  Promise.all([albumService.getAlbum(params.id), albumService.getAlbumTracks(params.id)])
    .then((results) => {
      album = results[0];
      tracks = results[1];
      view.innerHTML = renderAlbum(album, tracks);
    })
    .catch((error) => {
      view.innerHTML = `<p class="section__message">${escapeHtml(error.message)}</p>`;
    });
};

export default { path: '/album/:id', render, bind };
