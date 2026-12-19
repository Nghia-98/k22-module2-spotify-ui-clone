import { openModal } from '../modal';
import { showToast } from '../toast';
import * as authService from '../../services/auth.service';
import { validateEmail, validateRequired } from '../../utils/validators';
import { renderField, validateFields, bindFormEvents } from './form-fields';

const FIELDS = [
  {
    name: 'email',
    label: 'Email address',
    type: 'email',
    placeholder: 'name@domain.com',
    validate: (value) => validateEmail(value),
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    placeholder: 'Password',
    // Đăng nhập chỉ cần có nhập, việc đúng/sai để API kiểm tra
    validate: (value) => validateRequired(value, 'Password'),
  },
];

// onSuccess(user): hàm được gọi sau khi đăng nhập thành công
export const openLoginModal = (onSuccess) => {
  const modal = openModal({
    title: 'Log in to Spotify',
    html: `
      <form id="login-form" novalidate>
        <div class="form__error" hidden></div>
        ${FIELDS.map((field) => renderField('login', field)).join('')}
        <button type="submit" class="btn btn--primary w-full">Log in</button>
      </form>`,
  });

  const form = modal.el.querySelector('#login-form');
  const formError = form.querySelector('.form__error');
  const submitBtn = form.querySelector('button[type=submit]');

  const setLoading = (isLoading) => {
    submitBtn.disabled = isLoading;
    submitBtn.textContent = isLoading ? 'Logging in...' : 'Log in';
  };

  bindFormEvents(form);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const data = Object.fromEntries(new FormData(form));
    data.email = data.email.trim();

    // 1. Validate từng ô
    formError.hidden = true;
    if (!validateFields(form, FIELDS, data)) return;

    // 2. Gọi API
    setLoading(true);
    try {
      const user = await authService.login(data);
      modal.close();
      showToast('Log in successful. Welcome back!');
      onSuccess(user);
    } catch (error) {
      // Hiện lỗi lấy từ API (ví dụ: Invalid email or password)
      formError.textContent = error.message;
      formError.hidden = false;
      setLoading(false);
    }
  });

  form.querySelector('input').focus();
};
