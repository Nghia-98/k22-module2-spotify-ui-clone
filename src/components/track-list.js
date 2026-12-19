import { escapeHtml } from '../utils/dom';
import { formatTime } from '../utils/format';
import iconClock from '../assets/icons/clock.svg?raw';
import iconPlay from '../assets/icons/play.svg?raw';
import { getRowStateClass } from './player';

// Bảng danh sách bài hát, dùng cho các trang chi tiết.
// rows là mảng, mỗi phần tử:
//   { id, title, image, artistId, artistName, albumId, albumTitle, duration, audioUrl }
// Ô số thứ tự là nút phát bài (data-play-index): rê chuột vào thì số đổi thành icon play.
// Việc phát nhạc do trang chi tiết xử lý qua bindPlayButtons (components/player.js).

const renderRow = (row, index, showAlbum) => {
  const image = row.image
    ? `<img class="track-row__image" src="${escapeHtml(row.image)}" alt="" loading="lazy" />`
    : `<div class="track-row__image"></div>`;

  // Một số bài hát không thuộc album nào (albumTitle là null): để trống, không tạo link
  const albumHtml =
    row.albumId && row.albumTitle
      ? `<a class="track-row__album hidden min-w-0 flex-1 md:block" href="/album/${escapeHtml(row.albumId)}">${escapeHtml(row.albumTitle)}</a>`
      : `<span class="hidden min-w-0 flex-1 md:block"></span>`;

  return `
    <div class="track-row flex items-center gap-3 ${getRowStateClass(row.id)}" data-track-id="${escapeHtml(row.id)}">
      <button class="track-row__play flex w-6 shrink-0 items-center justify-center" type="button" data-play-index="${index}" aria-label="Play ${escapeHtml(row.title)}">
        <span class="track-row__index">${index + 1}</span>
        <span class="track-row__eq" aria-hidden="true"><i></i><i></i><i></i></span>${iconPlay}
      </button>
      <div class="flex min-w-0 flex-1 items-center gap-3">
        ${image}
        <div class="min-w-0">
          <a class="track-row__title" href="/track/${escapeHtml(row.id)}">${escapeHtml(row.title)}</a>
          <a class="track-row__artist" href="/artist/${escapeHtml(row.artistId)}">${escapeHtml(row.artistName)}</a>
        </div>
      </div>
      ${showAlbum ? albumHtml : ''}
      <span class="track-row__time w-12 shrink-0 text-right">${formatTime(row.duration)}</span>
    </div>`;
};

// showAlbum = false thì ẩn cột Album (trang Album không cần vì cả danh sách cùng 1 album)
export const renderTrackList = (rows, showAlbum = true) => {
  return `
    <div class="track-list__head flex items-center gap-3">
      <span class="w-6 shrink-0 text-center">#</span>
      <span class="min-w-0 flex-1">Title</span>
      ${showAlbum ? `<span class="hidden min-w-0 flex-1 md:block">Album</span>` : ''}
      <span class="track-list__clock flex w-12 shrink-0 justify-end">${iconClock}</span>
    </div>
    ${rows.map((row, index) => renderRow(row, index, showAlbum)).join('')}`;
};
