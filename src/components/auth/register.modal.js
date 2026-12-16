import { openModal } from "../modal";
import { showToast } from "../toast";
import { register } from "../../services/auth.service";
import { validateEmail, validatePassword, validateRequired } from "../../utils/validators";

// Icon từ Figma design system. "?raw" = lấy nội dung file SVG dưới dạng chuỗi
import iconEye from "../../assets/icons/eye.svg?raw"; // đang ẩn mật khẩu
import iconEyeOff from "../../assets/icons/eye-off.svg?raw"; // đang hiện mật khẩu

// Danh sách ô nhập. Thêm/bớt ô chỉ cần sửa mảng này.
const FIELDS = [
  {
    name: "email",
    label: "Email address",
    type: "email",
    placeholder: "name@domain.com",
    validate: (value) => validateEmail(value),
  },
  {
    name: "username",
    label: "Username",
    type: "text",
    placeholder: "Username",
    validate: (value) => validateRequired(value, "Username"),
  },
  {
    name: "display_name",
    label: "Display name",
    type: "text",
    placeholder: "Display name",
    validate: (value) => validateRequired(value, "Display name"),
  },
  {
    name: "password",
    label: "Password",
    type: "password",
    placeholder: "Password",
    validate: (value) => validatePassword(value),
  },
  {
    name: "bio",
    label: "Bio (optional)",
    type: "textarea",
    placeholder: "Tell us about yourself",
    validate: () => "",
  },
  {
    name: "country",
    label: "Country (optional)",
    type: "text",
    placeholder: "Country",
    validate: () => "",
  },
];

// Vẽ phần nhập liệu: textarea, ô mật khẩu (có nút ẩn/hiện) hoặc input thường
const renderControl = (field) => {
  const id = `register-${field.name}`;

  if (field.type === "textarea") {
    return `<textarea class="field__input field__input--textarea" id="${id}"
      name="${field.name}" placeholder="${field.placeholder}"></textarea>`;
  }

  if (field.type === "password") {
    return `
      <div class="field__control">
        <input class="field__input field__input--password" id="${id}" name="${field.name}"
          type="password" placeholder="${field.placeholder}" />
        <button class="field__toggle" type="button" aria-label="Show password">${iconEye}</button>
      </div>`;
  }

  return `<input class="field__input" id="${id}" name="${field.name}"
    type="${field.type}" placeholder="${field.placeholder}" />`;
};

const renderField = (field) => {
  return `
    <div class="field" data-field="${field.name}">
      <label class="field__label" for="register-${field.name}">${field.label}</label>
      ${renderControl(field)}
      <p class="field__error" hidden></p>
    </div>`;
};

// Hiện (hoặc xoá nếu message rỗng) lỗi dưới một ô nhập
const showFieldError = (form, name, message) => {
  const field = form.querySelector(`[data-field="${name}"]`);
  if (!field) return;

  const errorEl = field.querySelector(".field__error");
  field.classList.toggle("field--error", message !== "");
  errorEl.textContent = message;
  errorEl.hidden = message === "";
};

// onSuccess(user): hàm được gọi sau khi đăng ký thành công
export const openRegisterModal = (onSuccess) => {
  const modal = openModal({
    title: "Sign up to start listening",
    html: `
      <form id="register-form" novalidate>
        <div class="form__error" hidden></div>
        ${FIELDS.map(renderField).join("")}
        <button type="submit" class="btn btn--primary w-full">Sign up</button>
      </form>`,
  });

  const form = modal.el.querySelector("#register-form");
  const formError = form.querySelector(".form__error");
  const submitBtn = form.querySelector("button[type=submit]");

  const setLoading = (isLoading) => {
    submitBtn.disabled = isLoading;
    submitBtn.textContent = isLoading ? "Signing up..." : "Sign up";
  };

  // Người dùng gõ lại vào ô nào thì xoá lỗi của ô đó
  form.addEventListener("input", (e) => {
    showFieldError(form, e.target.name, "");
  });

  // Bấm nút con mắt: đổi ô mật khẩu giữa dạng ẩn (password) và hiện (text)
  form.addEventListener("click", (e) => {
    const toggleBtn = e.target.closest(".field__toggle");
    if (!toggleBtn) return;

    const input = toggleBtn.parentElement.querySelector("input");
    const willShow = input.type === "password";
    input.type = willShow ? "text" : "password";
    toggleBtn.innerHTML = willShow ? iconEyeOff : iconEye;
    toggleBtn.setAttribute("aria-label", willShow ? "Hide password" : "Show password");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const data = Object.fromEntries(new FormData(form));
    data.email = data.email.trim();
    data.username = data.username.trim();
    data.display_name = data.display_name.trim();
    data.bio = data.bio.trim();
    data.country = data.country.trim();

    // 1. Validate từng ô
    formError.hidden = true;
    let isValid = true;
    FIELDS.forEach((field) => {
      const message = field.validate(data[field.name]);
      showFieldError(form, field.name, message);
      if (message !== "") isValid = false;
    });
    if (!isValid) return;

    // 2. Gọi API
    setLoading(true);
    try {
      const user = await register(data);
      modal.close();
      showToast("Sign up successful. Welcome!");
      onSuccess(user);
    } catch (error) {
      // Hiện lỗi lấy từ API (ví dụ: trùng email)
      formError.textContent = error.message;
      formError.hidden = false;
      setLoading(false);
    }
  });

  form.querySelector("input").focus();
};
