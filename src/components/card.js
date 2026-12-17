import { escapeHtml } from "../utils/dom";

// Dữ liệu trên server có link ảnh hỏng. Ảnh nào tải lỗi thì thay bằng ô xám.
// Sự kiện "error" của ảnh không nổi bọt lên trên, nên phải lắng nghe ở giai đoạn
// "capture" (tham số true) thì mới bắt được từ document.
document.addEventListener(
  "error",
  (e) => {
    const img = e.target;
    if (img.tagName !== "IMG" || !img.classList.contains("card__image")) return;

    const placeholder = document.createElement("div");
    placeholder.className = img.className + " card__image--empty";
    img.replaceWith(placeholder);
  },
  true
);

// Thẻ hiển thị 1 bài hát / nghệ sĩ / album / playlist.
// card = { href, image, title, subtitle, round }
//   round: true thì ảnh bo tròn (dùng cho nghệ sĩ)
export const renderCard = ({ href, image, title, subtitle, round }) => {
  const imageClass = round ? "card__image card__image--round" : "card__image";

  // Không có ảnh thì hiện ô xám thay thế
  const imageHtml = image
    ? `<img class="${imageClass}" src="${escapeHtml(image)}" alt="" loading="lazy" />`
    : `<div class="${imageClass} card__image--empty"></div>`;

  return `
    <a class="card" href="${escapeHtml(href)}">
      ${imageHtml}
      <p class="card__title">${escapeHtml(title)}</p>
      <p class="card__subtitle">${escapeHtml(subtitle || "")}</p>
    </a>`;
};

// Xếp nhiều thẻ thành lưới, màn hình càng rộng thì càng nhiều cột.
// Cách đọc: "lg:grid-cols-3" = từ màn hình lg (1024px) trở lên thì 3 cột.
//   mobile: 2 cột | lg: 3 cột | xl: 4 cột | 2xl: 6 cột
// collapsed = true: chỉ hiện 1 hàng đầu (kiểu "Show all" của Spotify):
//   hàng đầu cao theo nội dung, các hàng sau cao 0 và bị cắt đi.
export const renderCardGrid = (cards, collapsed) => {
  const rowClass = collapsed ? "gap-x-2 grid-rows-1 auto-rows-[0] overflow-hidden" : "gap-2";

  return `
    <div class="grid grid-cols-2 ${rowClass} lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
      ${cards.map(renderCard).join("")}
    </div>`;
};
