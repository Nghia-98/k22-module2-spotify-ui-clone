import { escapeHtml } from '../utils/dom';
import iconPlay from '../assets/icons/play.svg?raw';

// Phần đầu của các trang chi tiết: ảnh, loại, tên, mô tả, dòng thông tin.
// Tham số:
//   image, type, title, description: chữ thường (hàm này tự escape)
//   meta: đoạn HTML của dòng thông tin (người gọi tự escape chữ bên trong)
//   round: true thì ảnh bo tròn (dùng cho nghệ sĩ)
//   centered: true thì trên mobile canh giữa ảnh và chữ (từ md trở lên vẫn canh trái)
export const renderDetailHeader = ({ image, type, title, description, meta, round, centered }) => {
  const roundClass = round ? 'detail__cover--round' : '';
  const centerClass = centered ? 'self-center md:self-auto' : '';
  const coverClass = `detail__cover ${roundClass} ${centerClass}`;
  const cover = image
    ? `<img class="${coverClass}" src="${escapeHtml(image)}" alt="" />`
    : `<div class="${coverClass}"></div>`;

  const textClass = centered ? 'text-center md:text-left' : '';

  // Mô tả là tuỳ chọn: chỉ hiện khi có chữ
  const text = (description || '').trim();
  const descriptionHtml = text ? `<p class="detail__description">${escapeHtml(text)}</p>` : '';

  return `
    <div class="flex flex-col gap-4 md:flex-row md:items-end md:gap-6">
      ${cover}
      <div class="min-w-0 ${textClass}">
        <p class="detail__type">${escapeHtml(type)}</p>
        <h1 class="detail__title">${escapeHtml(title)}</h1>
        ${descriptionHtml}
        <p class="detail__meta">${meta}</p>
      </div>
    </div>`;
};

// Hàng nút bên dưới phần đầu: nút Play và các nút riêng của từng trang (extraButtons là HTML)
// centered: true thì trên mobile canh giữa nút (khớp với renderDetailHeader)
export const renderDetailActions = (extraButtons, centered) => {
  const alignClass = centered ? 'justify-center md:justify-start' : '';

  return `
    <div class="detail__actions flex items-center gap-4 ${alignClass}">
      <button class="play-btn" type="button" aria-label="Play">${iconPlay}</button>
      ${extraButtons}
    </div>`;
};
