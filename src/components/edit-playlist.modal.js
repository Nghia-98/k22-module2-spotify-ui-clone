import { openModal } from './modal';
import { escapeHtml } from '../utils/dom';
import { validateRequired } from '../utils/validators';
import { renderField, validateFields, bindFormEvents } from './auth/form-fields';
import * as playlistService from '../services/playlist.service';

const FIELDS = [
  {
    name: 'name',
    label: 'Name',
    type: 'text',
    placeholder: 'Add a name',
    validate: (value) => validateRequired(value, 'Name'),
  },
  {
    name: 'description',
    label: 'Description',
    type: 'textarea',
    placeholder: 'Add an optional description',
    validate: () => '', // mô tả không bắt buộc
  },
];

// Phần hiển thị ảnh hiện tại (không có ảnh thì là ô xám)
const renderImage = (imageUrl) => {
  return imageUrl
    ? `<img class="cover-picker__image" src="${escapeHtml(imageUrl)}" alt="" />`
    : `<div class="cover-picker__image"></div>`;
};

// Mở modal sửa playlist: ảnh, tên, mô tả.
// onSaved(updated): hàm được gọi sau khi lưu thành công, updated là playlist đã cập nhật
export const openEditPlaylistModal = (playlist, onSaved) => {
  const modal = openModal({
    title: 'Edit details',
    html: `
      <form id="edit-playlist-form" novalidate>
        <div class="form__error" hidden></div>
        <div class="flex flex-col items-center gap-4 md:flex-row md:items-start">
          <button class="cover-picker cover-picker--small" type="button" data-action="pick-image" aria-label="Choose photo">
            <span class="cover-picker__slot">${renderImage(playlist.image_url)}</span>
            <span class="cover-picker__hint">Choose photo</span>
          </button>
          <div class="w-full min-w-0 flex-1">
            ${FIELDS.map((field) => renderField('edit-playlist', field)).join('')}
          </div>
        </div>
        <input type="file" accept="image/*" hidden />
        <button type="submit" class="btn btn--primary w-full">Save</button>
      </form>`,
  });

  const form = modal.el.querySelector('#edit-playlist-form');
  const formError = form.querySelector('.form__error');
  const fileInput = form.querySelector('input[type=file]');
  const imageSlot = form.querySelector('.cover-picker__slot');
  const submitBtn = form.querySelector('button[type=submit]');

  let chosenFile = null; // ảnh mới người dùng chọn (null = giữ ảnh cũ)

  // Điền sẵn tên và mô tả hiện tại (gán qua value nên không cần escape)
  form.elements.name.value = playlist.name;
  form.elements.description.value = playlist.description || '';

  const setLoading = (isLoading) => {
    submitBtn.disabled = isLoading;
    submitBtn.textContent = isLoading ? 'Saving...' : 'Save';
  };

  bindFormEvents(form);

  // Bấm vào ảnh thì mở hộp thoại chọn ảnh trên máy
  form.querySelector('[data-action=pick-image]').addEventListener('click', () => {
    fileInput.click();
  });

  // Chọn ảnh xong thì hiện ảnh xem trước (chưa upload, chỉ upload khi bấm Save)
  fileInput.addEventListener('change', () => {
    chosenFile = fileInput.files[0] || null;
    if (chosenFile) {
      imageSlot.innerHTML = renderImage(URL.createObjectURL(chosenFile));
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const data = Object.fromEntries(new FormData(form));

    // 1. Validate
    formError.hidden = true;
    if (!validateFields(form, FIELDS, data)) return;

    // 2. Upload ảnh (nếu có) rồi cập nhật playlist
    setLoading(true);
    try {
      const updated = await playlistService.savePlaylist(playlist, {
        name: data.name.trim(),
        description: data.description.trim(),
        file: chosenFile,
      });
      modal.close();
      onSaved(updated);
    } catch (error) {
      formError.textContent = error.message;
      formError.hidden = false;
      setLoading(false);
    }
  });

  form.elements.name.focus();
};
