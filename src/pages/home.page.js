import { renderCardGrid } from '../components/card';
import { showToast } from '../components/toast';
import { escapeHtml } from '../utils/dom';
import * as catalogService from '../services/catalog.service';

// Mỗi mục trên trang chủ gồm: tiêu đề, hàm gọi API, và cách đổi 1 item thành thẻ.
// load(offset): lấy danh sách. paginated: true thì có nút "Show more" để tải thêm.
// Thêm/bớt mục chỉ cần sửa mảng này.
const SECTIONS = [
  {
    id: 'hits',
    title: "Today's biggest hits",
    load: catalogService.getTrendingTracks,
    toCard: (track) => ({
      href: `/track/${track.id}`,
      image: track.image_url,
      title: track.title,
      subtitle: track.artist_name,
    }),
  },
  {
    id: 'artists',
    title: 'Trending artists',
    load: catalogService.getTrendingArtists,
    toCard: (artist) => ({
      href: `/artist/${artist.id}`,
      image: artist.image_url,
      title: artist.name,
      subtitle: 'Artist',
      round: true,
    }),
  },
  {
    id: 'albums',
    title: 'Popular albums',
    load: catalogService.getPopularAlbums,
    toCard: (album) => ({
      href: `/album/${album.id}`,
      image: album.cover_image_url,
      title: album.title,
      subtitle: album.artist_name,
    }),
  },
  {
    id: 'playlists',
    title: 'All playlists',
    load: catalogService.getPlaylists,
    paginated: true,
    toCard: (playlist) => ({
      href: `/playlist/${playlist.id}`,
      image: playlist.image_url,
      title: playlist.name,
      // Một số playlist không có display name thì dùng username
      subtitle: playlist.user_display_name || playlist.user_username,
    }),
  },
];

// Trả về HTML: mỗi mục có tiêu đề, nút Show all, khung chờ dữ liệu
// (và nút Show more nếu mục đó có phân trang)
const render = () => {
  return SECTIONS.map(
    (section) => `
    <section class="section">
      <div class="section__header flex items-baseline justify-between">
        <h2 class="section__title">${section.title}</h2>
        <button class="section__toggle" type="button" id="toggle-${section.id}" hidden>Show all</button>
      </div>
      <div id="home-${section.id}"><p class="section__message">Loading...</p></div>
      ${
        section.paginated
          ? `<div class="mt-4 flex justify-center">
               <button class="btn btn--light" type="button" id="more-${section.id}" hidden>Show more</button>
             </div>`
          : ''
      }
    </section>`
  ).join('');
};

// Gắn dữ liệu và sự kiện cho một mục.
// Trạng thái của mục (items, expanded...) là biến cục bộ, mỗi mục có bộ riêng.
const bindSection = (section) => {
  // Lấy các phần tử ngay bây giờ. Nếu người dùng chuyển sang trang khác trước khi
  // API trả về thì ta chỉ điền vào phần tử cũ (đã bị gỡ), không ảnh hưởng trang mới.
  const box = document.querySelector(`#home-${section.id}`);
  const toggleBtn = document.querySelector(`#toggle-${section.id}`);
  const moreBtn = document.querySelector(`#more-${section.id}`); // null nếu mục không phân trang

  let items = []; // tất cả item đã tải về
  let expanded = false; // false = 1 hàng, true = hiện hết
  let hasMore = false; // còn trang tiếp theo để tải không

  // Vẽ lại danh sách và cập nhật 2 nút theo trạng thái hiện tại
  const draw = () => {
    box.innerHTML = renderCardGrid(
      items.map((item) => section.toCard(item)),
      !expanded
    );
    toggleBtn.hidden = false;
    toggleBtn.textContent = expanded ? 'Show less' : 'Show all';
    if (moreBtn) moreBtn.hidden = !(expanded && hasMore);
  };

  // Tải 1 trang: trả về mảng item mới của trang đó
  const loadPage = async () => {
    const pageItems = await section.load(items.length);
    items = items.concat(pageItems);
    // Trang đầy (đủ PAGE_SIZE item) thì có thể còn trang sau
    hasMore = section.paginated && pageItems.length === catalogService.PAGE_SIZE;
  };

  toggleBtn.addEventListener('click', () => {
    expanded = !expanded;
    draw();
  });

  if (moreBtn) {
    moreBtn.addEventListener('click', async () => {
      moreBtn.disabled = true;
      moreBtn.textContent = 'Loading...';
      try {
        await loadPage();
      } catch (error) {
        showToast(error.message, 'error');
      }
      moreBtn.disabled = false;
      moreBtn.textContent = 'Show more';
      draw();
    });
  }

  // Tải trang đầu tiên
  loadPage()
    .then(() => {
      if (items.length === 0) {
        box.innerHTML = `<p class="section__message">Nothing to show yet.</p>`;
        return;
      }
      draw();
    })
    .catch((error) => {
      box.innerHTML = `<p class="section__message">${escapeHtml(error.message)}</p>`;
    });
};

// Mỗi mục tải riêng, một mục lỗi không làm hỏng các mục còn lại.
const bind = () => {
  SECTIONS.forEach((section) => bindSection(section));
};

export default { path: '/', render, bind };
