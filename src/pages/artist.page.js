import { escapeHtml } from '../utils/dom';
import { renderTrackList } from '../components/track-list';
import { renderCardGrid } from '../components/card';
import { renderDetailHeader, renderDetailActions } from '../components/detail-header';
import { showToast } from '../components/toast';
import { bindPlayButtons } from '../components/player';
import { refreshSidebar } from '../components/sidebar';
import * as session from '../services/session';
import * as artistService from '../services/artist.service';

// Đổi 1 bài hát trong response của API thành dạng mà track-list cần.
// Bài hát của nghệ sĩ không có tên nghệ sĩ, nên lấy từ chính nghệ sĩ.
const toTrackRow = (track, artist) => {
  return {
    id: track.id,
    title: track.title,
    image: track.image_url,
    artistId: artist.id,
    artistName: artist.name,
    albumId: track.album_id,
    albumTitle: track.album_title,
    duration: track.duration,
    audioUrl: track.audio_url,
  };
};

// Đổi 1 album thành thẻ. Dòng phụ là năm phát hành (release_date có dạng "2019-12-15")
const toAlbumCard = (album) => {
  return {
    href: `/album/${album.id}`,
    image: album.cover_image_url,
    title: album.title,
    subtitle: album.release_date ? album.release_date.slice(0, 4) : '',
  };
};

// Nút Follow / Following. Chỉ hiện khi đã đăng nhập (API cần token).
const renderButtons = (artist) => {
  if (session.getAccessToken() === null) return '';

  const text = artist.is_following ? 'Following' : 'Follow';
  return `<button class="btn btn--outline" type="button" data-action="toggle-follow">${text}</button>`;
};

// Một mục có tiêu đề (cùng kiểu với các mục ở trang chủ)
const renderSection = (title, contentHtml) => {
  return `
    <section class="section">
      <div class="section__header">
        <h2 class="section__title">${title}</h2>
      </div>
      ${contentHtml}
    </section>`;
};

const renderArtist = (artist, albums, tracks) => {
  const listeners = Number(artist.monthly_listeners).toLocaleString('en-US');

  const tracksHtml =
    tracks.length > 0
      ? renderTrackList(tracks.map((track) => toTrackRow(track, artist)))
      : `<p class="section__message">No popular songs yet.</p>`;

  const albumsHtml =
    albums.length > 0
      ? renderCardGrid(
          albums.map((album) => toAlbumCard(album)),
          false
        )
      : `<p class="section__message">No albums yet.</p>`;

  return `
    ${renderDetailHeader({
      image: artist.image_url,
      type: 'Artist',
      title: artist.name,
      description: artist.bio,
      meta: `${listeners} monthly listeners`,
      round: true,
      centered: true,
    })}
    ${renderDetailActions(renderButtons(artist), true)}
    ${renderSection('Popular', tracksHtml)}
    ${renderSection('Albums', albumsHtml)}`;
};

// Trang chỉ vẽ khung chờ, dữ liệu được tải trong bind
const render = () => {
  return `<div id="artist-view"><p class="section__message">Loading...</p></div>`;
};

const bind = (params) => {
  // Lấy khung ngay bây giờ để nếu người dùng chuyển trang sớm thì không điền nhầm sang trang khác
  const view = document.querySelector('#artist-view');

  let artist = null;
  let albums = [];
  let tracks = [];

  // Nút Play và nút phát ở mỗi bài Popular
  bindPlayButtons(view, () => tracks.map((track) => toTrackRow(track, artist)));

  // Chỉ gắn 1 listener cho cả khung (event delegation),
  // nên vẽ lại innerHTML không làm mất sự kiện.
  view.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-action]');
    if (!button) return;

    button.disabled = true;
    try {
      if (artist.is_following) {
        await artistService.unfollowArtist(artist.id);
        artist.is_following = false;
      } else {
        await artistService.followArtist(artist.id);
        artist.is_following = true;
      }
      refreshSidebar(); // thư viện thay đổi
      view.innerHTML = renderArtist(artist, albums, tracks); // vẽ lại với dữ liệu mới
    } catch (error) {
      showToast(error.message, 'error');
      button.disabled = false;
    }
  });

  // Gọi 3 API cùng lúc cho nhanh
  Promise.all([
    artistService.getArtist(params.id),
    artistService.getArtistAlbums(params.id),
    artistService.getArtistTracks(params.id),
  ])
    .then((results) => {
      artist = results[0];
      albums = results[1];
      tracks = results[2];
      view.innerHTML = renderArtist(artist, albums, tracks);
    })
    .catch((error) => {
      view.innerHTML = `<p class="section__message">${escapeHtml(error.message)}</p>`;
    });
};

export default { path: '/artist/:id', render, bind };
