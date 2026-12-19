import { escapeHtml } from '../utils/dom';
import iconClose from '../assets/icons/close.svg?raw';

// Mở modal. Trả về { el, close }:
//   el: phần tử .modal__dialog, để tìm form bên trong
//   close: hàm đóng modal
export const openModal = ({ title, html }) => {
  const overlay = document.createElement('div');
  overlay.className = 'modal'; // .modal là lớp nền tối phủ toàn màn hình
  overlay.innerHTML = `
    <div class="modal__dialog" role="dialog" aria-modal="true">
      <button class="modal__close" type="button" aria-label="Close">${iconClose}</button>
      <h2 class="modal__title">${escapeHtml(title)}</h2>
      <div class="modal__body">${html}</div>
    </div>`;

  const handleKeydown = (e) => {
    if (e.key === 'Escape') close();
  };

  const close = () => {
    document.removeEventListener('keydown', handleKeydown);
    overlay.remove();
  };

  // Click vào nền tối bên ngoài thì đóng
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) close();
  });
  overlay.querySelector('.modal__close').addEventListener('click', close);
  document.addEventListener('keydown', handleKeydown);

  document.body.append(overlay);

  return { el: overlay.querySelector('.modal__dialog'), close };
};
