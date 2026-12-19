import { escapeHtml } from "../utils/dom";
import { formatTotalTime } from "../utils/format";
import { renderTrackList } from "../components/track-list";
import { getPlaylist, getPlaylistTracks } from "../services/playlist.service";
import iconPlay from "../assets/icons/play.svg?raw";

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

const renderPlaylist = (playlist, tracks) => {
  const cover = playlist.image_url
    ? `<img class="detail__cover" src="${escapeHtml(playlist.image_url)}" alt="" />`
    : `<div class="detail__cover"></div>`;

  const type = playlist.is_public ? "Public Playlist" : "Private Playlist";
  const songs = playlist.total_tracks === 1 ? "1 song" : `${playlist.total_tracks} songs`;
  const owner = playlist.user_display_name || playlist.user_username;

  // Mô tả là tuỳ chọn: chỉ hiện khi có chữ
  const description = (playlist.description || "").trim();
  const descriptionHtml = description
    ? `<p class="detail__description">${escapeHtml(description)}</p>`
    : "";

  const trackListHtml =
    tracks.length > 0
      ? renderTrackList(tracks.map((track) => toTrackRow(track)))
      : `<p class="section__message">This playlist is empty.</p>`;

  return `
    <div class="flex flex-col gap-4 md:flex-row md:items-end md:gap-6">
      ${cover}
      <div class="min-w-0">
        <p class="detail__type">${type}</p>
        <h1 class="detail__title">${escapeHtml(playlist.name)}</h1>
        ${descriptionHtml}
        <p class="detail__meta">
          <strong>${escapeHtml(owner)}</strong> • ${songs}, ${formatTotalTime(playlist.total_duration)}
        </p>
      </div>
    </div>

    <div class="detail__actions flex items-center gap-4">
      <button class="play-btn" type="button" aria-label="Play">${iconPlay}</button>
    </div>

    ${trackListHtml}`;
};

// Trang chỉ vẽ khung chờ, dữ liệu được tải trong bind
const render = () => {
  return `<div id="playlist-view"><p class="section__message">Loading...</p></div>`;
};

const bind = (params) => {
  // Lấy khung ngay bây giờ để nếu người dùng chuyển trang sớm thì không điền nhầm sang trang khác
  const view = document.querySelector("#playlist-view");

  // Gọi 2 API cùng lúc cho nhanh
  Promise.all([getPlaylist(params.id), getPlaylistTracks(params.id)])
    .then((results) => {
      const playlist = results[0];
      const tracks = results[1];
      view.innerHTML = renderPlaylist(playlist, tracks);
    })
    .catch((error) => {
      view.innerHTML = `<p class="section__message">${escapeHtml(error.message)}</p>`;
    });
};

export default { path: "/playlist/:id", render, bind };
