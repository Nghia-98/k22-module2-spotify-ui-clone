import { escapeHtml } from "../utils/dom";
import { formatTotalTime } from "../utils/format";
import { renderTrackList } from "../components/track-list";
import { showToast } from "../components/toast";
import { navigate } from "../router";
import { getAccessToken } from "../services/session";
import {
  getPlaylist,
  getPlaylistTracks,
  updatePlaylist,
  deletePlaylist,
  followPlaylist,
  unfollowPlaylist,
} from "../services/playlist.service";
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

// Các nút bên cạnh nút Play. Chỉ hiện khi đã đăng nhập (các API này cần token).
//   - Playlist của mình: Make public / Make private, Delete
//   - Playlist của người khác: Save to Your Library / Remove from Your Library
const renderButtons = (playlist) => {
  if (getAccessToken() === null) return "";

  if (playlist.is_owner) {
    const toggleText = playlist.is_public ? "Make private" : "Make public";
    return `
      <button class="btn btn--outline" type="button" data-action="toggle-public">${toggleText}</button>
      <button class="btn btn--outline" type="button" data-action="delete">Delete</button>`;
  }

  const followText = playlist.is_following ? "Remove from Your Library" : "Save to Your Library";
  return `<button class="btn btn--outline" type="button" data-action="toggle-follow">${followText}</button>`;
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
      ${renderButtons(playlist)}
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

  let playlist = null;
  let tracks = [];

  // Thực hiện việc của một nút. Sau khi API thành công thì cập nhật dữ liệu đang giữ.
  const handleAction = async (action) => {
    if (action === "toggle-public") {
      // API cần đủ name, description, is_public
      const updated = await updatePlaylist(playlist.id, {
        name: playlist.name,
        description: playlist.description || "",
        is_public: !playlist.is_public,
      });
      playlist.is_public = updated.is_public;
    } else if (action === "toggle-follow") {
      const result = playlist.is_following
        ? await unfollowPlaylist(playlist.id)
        : await followPlaylist(playlist.id);
      playlist.is_following = result.is_following;
    } else if (action === "delete") {
      await deletePlaylist(playlist.id);
      navigate("/"); // playlist đã bị xoá nên về trang chủ
    }
  };

  // Chỉ gắn 1 listener cho cả khung (event delegation),
  // nên vẽ lại innerHTML không làm mất sự kiện.
  view.addEventListener("click", async (e) => {
    const button = e.target.closest("[data-action]");
    if (!button) return;

    button.disabled = true;
    try {
      await handleAction(button.dataset.action);
      view.innerHTML = renderPlaylist(playlist, tracks); // vẽ lại với dữ liệu mới
    } catch (error) {
      showToast(error.message, "error");
      button.disabled = false;
    }
  });

  // Gọi 2 API cùng lúc cho nhanh
  Promise.all([getPlaylist(params.id), getPlaylistTracks(params.id)])
    .then((results) => {
      playlist = results[0];
      tracks = results[1];
      view.innerHTML = renderPlaylist(playlist, tracks);
    })
    .catch((error) => {
      view.innerHTML = `<p class="section__message">${escapeHtml(error.message)}</p>`;
    });
};

export default { path: "/playlist/:id", render, bind };
