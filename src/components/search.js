import { escapeHtml } from "../utils/dom";
import { debounce } from "../utils/debounce";
import * as searchService from "../services/search.service";
import iconSearch from "../assets/icons/search.svg?raw";

// Các nhóm kết quả: key là tên trong response API, path là đường dẫn trang chi tiết
const GROUPS = [
  { key: "tracks", title: "Songs", path: "track" },
  { key: "artists", title: "Artists", path: "artist", subtitle: "Artist", round: true },
  { key: "albums", title: "Albums", path: "album" },
  { key: "playlists", title: "Playlists", path: "playlist" },
];

const renderMessage = (text) => `<p class="search__message">${text}</p>`;

// Danh sách từ khoá gợi ý: bấm vào thì điền vào ô tìm kiếm
const renderTrending = (keywords) => {
  if (keywords.length === 0) return renderMessage("No suggestions yet.");

  const items = keywords
    .map(
      (keyword) => `
      <button class="search__item flex w-full items-center gap-3" type="button"
        data-keyword="${escapeHtml(keyword)}">
        <span class="search__icon">${iconSearch}</span>
        <span class="search__title">${escapeHtml(keyword)}</span>
      </button>`
    )
    .join("");

  return `<p class="search__heading">Trending searches</p>${items}`;
};

// Một dòng kết quả: ảnh + tên + mô tả, bấm vào thì sang trang chi tiết
const renderResultItem = (item, group) => {
  const imageClass = group.round ? "search__image search__image--round" : "search__image";
  const image = item.image_url
    ? `<img class="${imageClass}" src="${escapeHtml(item.image_url)}" alt="" />`
    : `<div class="${imageClass}"></div>`;
  const subtitle = group.subtitle || item.subtitle || "";

  return `
    <a class="search__item flex w-full items-center gap-3"
      href="/${group.path}/${escapeHtml(item.id)}">
      ${image}
      <div class="min-w-0">
        <p class="search__title">${escapeHtml(item.title)}</p>
        <p class="search__subtitle">${escapeHtml(subtitle)}</p>
      </div>
    </a>`;
};

const renderResults = (results, keyword) => {
  let html = "";

  GROUPS.forEach((group) => {
    const items = results[group.key] || [];
    if (items.length === 0) return; // nhóm không có kết quả thì bỏ qua

    html += `<p class="search__heading">${group.title}</p>`;
    html += items.map((item) => renderResultItem(item, group)).join("");
  });

  if (html === "") {
    return renderMessage(`No results found for "${escapeHtml(keyword)}"`);
  }
  return html;
};

// Gắn ô tìm kiếm vào phần tử root
export const mountSearch = (root) => {
  root.innerHTML = `
    <label class="search__field flex items-center gap-2">
      <span class="search__icon">${iconSearch}</span>
      <input class="search__input" type="text" autocomplete="off"
        placeholder="What do you want to play?" aria-label="Search" />
    </label>
    <div class="search__panel" hidden></div>`;

  const input = root.querySelector(".search__input");
  const panel = root.querySelector(".search__panel");

  let trending = null; // danh sách gợi ý, tải 1 lần ở lần focus đầu tiên

  const openPanel = (html) => {
    panel.innerHTML = html;
    panel.hidden = false;
  };

  const closePanel = () => {
    panel.hidden = true;
  };

  // Hiện danh sách gợi ý (lúc ô tìm kiếm đang trống)
  const showTrending = async () => {
    if (trending === null) {
      openPanel(renderMessage("Loading..."));
      try {
        trending = await searchService.getTrendingSearches();
      } catch (error) {
        openPanel(renderMessage(escapeHtml(error.message)));
        return;
      }
    }
    // Trong lúc chờ API, người dùng có thể đã gõ chữ: lúc đó không hiện gợi ý nữa
    if (input.value.trim() !== "") return;
    openPanel(renderTrending(trending));
  };

  // Tìm kiếm theo từ khoá và hiện kết quả
  const runSearch = async (keyword) => {
    try {
      const results = await searchService.searchAll(keyword);
      // Nếu người dùng đã gõ từ khoá khác thì bỏ kết quả cũ này đi
      if (keyword !== input.value.trim()) return;
      openPanel(renderResults(results, keyword));
    } catch (error) {
      if (keyword !== input.value.trim()) return;
      openPanel(renderMessage(escapeHtml(error.message)));
    }
  };

  // Chờ người dùng ngừng gõ 300ms rồi mới gọi API
  const debouncedSearch = debounce(runSearch, 300);

  // Ô tìm kiếm trống thì hiện gợi ý, có chữ thì tìm kiếm
  const handleInput = () => {
    const keyword = input.value.trim();

    if (keyword === "") {
      showTrending();
      return;
    }
    debouncedSearch(keyword);
  };

  input.addEventListener("input", handleInput);

  // Bấm vào ô tìm kiếm trống thì hiện danh sách gợi ý
  input.addEventListener("focus", () => {
    if (input.value.trim() === "") {
      showTrending();
    }
  });

  panel.addEventListener("click", (e) => {
    // Bấm vào một từ khoá gợi ý: điền vào ô và tìm ngay
    const keywordBtn = e.target.closest("[data-keyword]");
    if (keywordBtn) {
      const keyword = keywordBtn.dataset.keyword;
      input.value = keyword;
      runSearch(keyword);
      input.focus();
      return;
    }

    // Bấm vào một kết quả: đóng danh sách (router lo việc chuyển trang)
    if (e.target.closest("a")) {
      closePanel();
      input.blur();
    }
  });

  // Bấm ra ngoài ô tìm kiếm thì đóng danh sách
  document.addEventListener("click", (e) => {
    if (!root.contains(e.target)) closePanel();
  });
};
