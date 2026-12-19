import { escapeHtml } from '../utils/dom';
import { formatTime } from '../utils/format';
import { showToast } from './toast';
import iconShuffle from '../assets/icons/shuffle.svg?raw';
import iconPrevious from '../assets/icons/previous.svg?raw';
import iconNext from '../assets/icons/next.svg?raw';
import iconRepeat from '../assets/icons/repeat.svg?raw';
import iconPlay from '../assets/icons/play.svg?raw';
import iconPause from '../assets/icons/pause-bars.svg?raw';
import iconVolumeHigh from '../assets/icons/volume-high.svg?raw';
import iconVolumeLow from '../assets/icons/volume-low.svg?raw';
import iconVolumeMute from '../assets/icons/volume-mute.svg?raw';

// Player: dùng 1 thẻ <audio> duy nhất, nằm trong module này nên đổi trang nhạc không bị ngắt.
// Các trang chi tiết gọi playTracks(rows, index) để phát (rows là danh sách bài của trang đó).
// Mỗi bài (row) cần: { id, title, image, artistId, artistName, duration, audioUrl }

const audio = new Audio();
audio.volume = 0.7;

// queue: các bài được phát (đã bỏ bài không có audioUrl)
// order: thứ tự phát, là danh sách vị trí trong queue. Không shuffle thì là 0, 1, 2...
// position: đang phát bài thứ mấy trong order
// repeat: bật thì hết danh sách sẽ phát lại từ đầu
// isSeeking: đang kéo thanh tua (lúc này không cập nhật thanh theo nhạc, tránh bị giật)
const state = {
  queue: [],
  order: [],
  position: 0,
  shuffle: false,
  repeat: false,
  isSeeking: false,
};

let root = null; // thẻ #player

const find = (selector) => root.querySelector(selector);

// Đặt tên cho nút: aria-label cho trình đọc màn hình, data-tooltip cho tooltip khi rê chuột
const setLabel = (button, text) => {
  button.setAttribute('aria-label', text);
  button.dataset.tooltip = text;
};

const currentTrack = () => state.queue[state.order[state.position]];

// Server trả link audio dạng http, trong khi trang deploy chạy https nên phải đổi sang https
const toHttps = (url) => url.replace(/^http:\/\//, 'https://');

// ----- Thứ tự phát -----

// Không shuffle: 0, 1, 2... Có shuffle: xáo trộn ngẫu nhiên nhưng bài đang phát đứng đầu
const buildOrder = (currentIndex) => {
  const indexes = state.queue.map((track, index) => index);
  if (!state.shuffle) return indexes;

  const others = indexes.filter((index) => index !== currentIndex);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  return [currentIndex, ...others];
};

const isLastPosition = () => state.position === state.order.length - 1;

// ----- Vẽ giao diện -----

// Class đánh dấu hàng bài hát trong danh sách của trang chi tiết:
//   bài đang phát: "track-row--playing"; đang tạm dừng thì thêm "track-row--paused"
export const getRowStateClass = (trackId) => {
  const track = currentTrack();
  if (!track || track.id !== trackId) return '';
  return audio.paused ? 'track-row--playing track-row--paused' : 'track-row--playing';
};

// Tô sáng hàng bài đang phát ở trang đang mở (trang vẽ lại thì track-list tự gọi getRowStateClass)
const showPlayingRow = () => {
  document.querySelectorAll('.track-row').forEach((row) => {
    const stateClass = getRowStateClass(row.dataset.trackId);
    row.classList.toggle('track-row--playing', stateClass !== '');
    row.classList.toggle('track-row--paused', stateClass.includes('track-row--paused'));
  });
};

const showTrackInfo = () => {
  const track = currentTrack();
  find('[data-role=info]').innerHTML = track
    ? `
      ${track.image ? `<img class="player__cover" src="${escapeHtml(track.image)}" alt="" />` : `<div class="player__cover"></div>`}
      <div class="min-w-0">
        <a class="player__title" href="/track/${escapeHtml(track.id)}">${escapeHtml(track.title)}</a>
        <a class="player__artist" href="/artist/${escapeHtml(track.artistId)}">${escapeHtml(track.artistName)}</a>
      </div>`
    : '';
};

// Thanh tiến độ + thời gian đang phát
const showProgress = (seconds) => {
  const seek = find('[data-role=seek]');
  const max = Number(seek.max) || 1;
  seek.value = seconds;
  seek.style.setProperty('--value', `${(seconds / max) * 100}%`);
  find('[data-role=current]').textContent = formatTime(Math.floor(seconds));
};

// Đặt tổng thời gian của bài (thanh tua và chữ bên phải)
const showDuration = (seconds) => {
  find('[data-role=seek]').max = Math.floor(seconds);
  find('[data-role=total]').textContent = formatTime(Math.floor(seconds));
};

// Nút play / pause, các nút khoá khi chưa có bài, nút shuffle / repeat đang bật
const showControls = () => {
  const hasTrack = state.queue.length > 0;

  find('[data-action=toggle-play]').innerHTML = audio.paused ? iconPlay : iconPause;
  setLabel(find('[data-action=toggle-play]'), audio.paused ? 'Play' : 'Pause');
  find('[data-action=toggle-play]').disabled = !hasTrack;
  find('[data-action=previous]').disabled = !hasTrack;
  // Đang ở bài cuối và không repeat thì không có bài kế tiếp
  find('[data-action=next]').disabled = !hasTrack || (isLastPosition() && !state.repeat);
  find('[data-role=seek]').disabled = !hasTrack;

  find('[data-action=shuffle]').classList.toggle('player__btn--active', state.shuffle);
  find('[data-action=repeat]').classList.toggle('player__btn--active', state.repeat);
  setLabel(find('[data-action=shuffle]'), state.shuffle ? 'Disable shuffle' : 'Enable shuffle');
  setLabel(find('[data-action=repeat]'), state.repeat ? 'Disable repeat' : 'Enable repeat');

  showPlayingRow(); // gọi mỗi khi đổi bài hoặc play / pause
};

const showVolume = () => {
  const isSilent = audio.muted || audio.volume === 0;
  const level = isSilent ? 0 : audio.volume;

  const slider = find('[data-role=volume]');
  slider.value = level;
  slider.style.setProperty('--value', `${level * 100}%`);

  let icon = iconVolumeHigh;
  if (isSilent) icon = iconVolumeMute;
  else if (level < 0.5) icon = iconVolumeLow;
  find('[data-action=mute]').innerHTML = icon;
  setLabel(find('[data-action=mute]'), isSilent ? 'Unmute' : 'Mute');
};

// ----- Điều khiển phát nhạc -----

// Tải bài hiện tại (theo position) và phát
const loadAndPlay = () => {
  const track = currentTrack();
  audio.src = toHttps(track.audioUrl);
  audio.play().catch(() => {}); // lỗi thật được báo ở sự kiện "error" của audio

  showTrackInfo();
  showDuration(track.duration); // tạm dùng thời lượng từ API, khi tải xong sẽ lấy theo file thật
  showProgress(0);
  showControls();
};

const goNext = () => {
  if (!isLastPosition()) {
    state.position += 1;
  } else if (state.repeat) {
    state.position = 0;
  } else {
    return;
  }
  loadAndPlay();
};

// Phát quá 3 giây hoặc đang ở bài đầu thì Previous là phát lại từ đầu bài, giống Spotify
const goPrevious = () => {
  if (audio.currentTime > 3 || state.position === 0) {
    audio.currentTime = 0;
    audio.play().catch(() => {});
    return;
  }
  state.position -= 1;
  loadAndPlay();
};

const togglePlay = () => {
  if (audio.paused) {
    audio.play().catch(() => {});
  } else {
    audio.pause();
  }
};

const toggleShuffle = () => {
  state.shuffle = !state.shuffle;

  // Đang có bài thì xếp lại thứ tự, bài đang phát giữ nguyên
  if (state.queue.length > 0) {
    const currentIndex = state.order[state.position];
    state.order = buildOrder(currentIndex);
    state.position = state.shuffle ? 0 : currentIndex;
  }
  showControls();
};

const toggleRepeat = () => {
  state.repeat = !state.repeat;
  showControls();
};

// Đang im lặng thì bấm để bật tiếng lại (nếu âm lượng đang là 0 thì đặt lại 50%), ngược lại thì tắt tiếng
const toggleMute = () => {
  if (audio.muted || audio.volume === 0) {
    audio.muted = false;
    if (audio.volume === 0) audio.volume = 0.5;
  } else {
    audio.muted = true;
  }
  showVolume();
};

// Phát danh sách rows, bắt đầu từ bài thứ startIndex.
// Bài nào không có audioUrl thì bỏ qua (nếu chính bài được chọn không phát được thì phát từ bài đầu).
export const playTracks = (rows, startIndex = 0) => {
  const queue = rows.filter((row) => row.audioUrl);
  if (queue.length === 0) {
    showToast('This song cannot be played', 'error');
    return;
  }

  const chosen = rows[startIndex];
  const found = queue.findIndex((row) => chosen && row.id === chosen.id);
  const currentIndex = found === -1 ? 0 : found;

  state.queue = queue;
  state.order = buildOrder(currentIndex);
  state.position = state.shuffle ? 0 : currentIndex;
  loadAndPlay();
};

// Gắn nút phát cho một trang chi tiết. getRows trả về danh sách bài hiện tại của trang.
//   - nút Play lớn (.play-btn): phát từ bài đầu
//   - nút ở đầu mỗi hàng bài hát (data-play-index): phát từ bài đó
// Gắn 1 listener cho cả khung (event delegation) nên trang vẽ lại innerHTML cũng không mất sự kiện.
export const bindPlayButtons = (view, getRows) => {
  view.addEventListener('click', (e) => {
    const rowButton = e.target.closest('[data-play-index]');
    if (rowButton) {
      playTracks(getRows(), Number(rowButton.dataset.playIndex));
      return;
    }

    if (e.target.closest('.play-btn')) {
      playTracks(getRows(), 0);
    }
  });
};

// ----- Khởi tạo -----

export const mountPlayer = (element) => {
  root = element;

  // Bố cục: mobile 2 hàng (thông tin + nút / thanh tiến độ), từ md 3 cột (thông tin | điều khiển | âm lượng)
  root.innerHTML = `
    <div class="grid h-full grid-cols-[minmax(0,1fr)_auto] content-center items-center gap-x-4 gap-y-1 px-2 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
      <div class="flex min-w-0 items-center gap-3 md:col-start-1 md:row-start-1 md:row-span-2" data-role="info"></div>

      <div class="flex items-center justify-center gap-2 md:col-start-2">
        <button class="player__btn hidden items-center justify-center md:flex" type="button" data-action="shuffle" data-tooltip-position="top" aria-label="Shuffle">${iconShuffle}</button>
        <button class="player__btn flex items-center justify-center" type="button" data-action="previous" data-tooltip-position="top" aria-label="Previous" data-tooltip="Previous">${iconPrevious}</button>
        <button class="player__play flex items-center justify-center" type="button" data-action="toggle-play" data-tooltip-position="top" aria-label="Play">${iconPlay}</button>
        <button class="player__btn flex items-center justify-center" type="button" data-action="next" data-tooltip-position="top" aria-label="Next" data-tooltip="Next">${iconNext}</button>
        <button class="player__btn hidden items-center justify-center md:flex" type="button" data-action="repeat" data-tooltip-position="top" aria-label="Repeat">${iconRepeat}</button>
      </div>

      <div class="col-span-2 flex items-center gap-2 md:col-span-1 md:col-start-2 md:w-full md:max-w-180 md:justify-self-center">
        <span class="player__time player__time--current" data-role="current">0:00</span>
        <input class="slider" type="range" min="0" max="0" step="1" value="0" data-role="seek" aria-label="Seek" />
        <span class="player__time" data-role="total">0:00</span>
      </div>

      <div class="hidden items-center justify-end gap-2 md:col-start-3 md:row-start-1 md:row-span-2 md:flex">
        <button class="player__btn flex items-center justify-center" type="button" data-action="mute" data-tooltip-position="top" aria-label="Mute"></button>
        <input class="slider player__volume-slider" type="range" min="0" max="1" step="0.01" value="0.7" data-role="volume" aria-label="Volume" />
      </div>
    </div>`;

  // Bấm các nút
  const actions = {
    shuffle: toggleShuffle,
    previous: goPrevious,
    'toggle-play': togglePlay,
    next: goNext,
    repeat: toggleRepeat,
    mute: toggleMute,
  };
  root.addEventListener('click', (e) => {
    const button = e.target.closest('[data-action]');
    if (button && actions[button.dataset.action]) actions[button.dataset.action]();
  });

  // Kéo thanh tua: trong lúc kéo chỉ cập nhật hình, thả ra mới tua nhạc thật
  const seek = find('[data-role=seek]');
  seek.addEventListener('input', () => {
    state.isSeeking = true;
    showProgress(Number(seek.value));
  });
  seek.addEventListener('change', () => {
    audio.currentTime = Number(seek.value);
    state.isSeeking = false;
  });

  // Kéo thanh âm lượng
  const volume = find('[data-role=volume]');
  volume.addEventListener('input', () => {
    audio.muted = false;
    audio.volume = Number(volume.value);
    showVolume();
  });

  // Sự kiện của <audio>
  audio.addEventListener('timeupdate', () => {
    if (!state.isSeeking) showProgress(audio.currentTime);
  });
  audio.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(audio.duration)) showDuration(audio.duration); // thời lượng theo file thật
  });
  audio.addEventListener('play', showControls);
  audio.addEventListener('pause', showControls);
  audio.addEventListener('error', () => {
    if (state.queue.length > 0) showToast('Cannot play this song', 'error');
  });
  // Hết bài: còn bài kế (hoặc đang repeat) thì chuyển bài, hết danh sách thì dừng ở đầu bài cuối
  audio.addEventListener('ended', () => {
    if (!isLastPosition() || state.repeat) {
      goNext();
    } else {
      audio.currentTime = 0;
      showProgress(0);
    }
  });

  showControls();
  showVolume();
};
