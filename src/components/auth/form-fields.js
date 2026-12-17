// Phần dùng chung cho các form đăng ký / đăng nhập:
// vẽ ô nhập, hiện lỗi dưới ô, nút ẩn/hiện mật khẩu.

// Icon từ Figma design system. "?raw" = lấy nội dung file SVG dưới dạng chuỗi
import iconEye from "../../assets/icons/eye.svg?raw"; // đang ẩn mật khẩu
import iconEyeOff from "../../assets/icons/eye-off.svg?raw"; // đang hiện mật khẩu

// Vẽ phần nhập liệu: textarea, ô mật khẩu (có nút ẩn/hiện) hoặc input thường
const renderControl = (prefix, field) => {
  const id = `${prefix}-${field.name}`;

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

// prefix dùng để tạo id không trùng giữa các form (ví dụ "login", "register")
export const renderField = (prefix, field) => {
  return `
    <div class="field" data-field="${field.name}">
      <label class="field__label" for="${prefix}-${field.name}">${field.label}</label>
      ${renderControl(prefix, field)}
      <p class="field__error" hidden></p>
    </div>`;
};

// Hiện (hoặc xoá nếu message rỗng) lỗi dưới một ô nhập
export const showFieldError = (form, name, message) => {
  const field = form.querySelector(`[data-field="${name}"]`);
  if (!field) return;

  const errorEl = field.querySelector(".field__error");
  field.classList.toggle("field--error", message !== "");
  errorEl.textContent = message;
  errorEl.hidden = message === "";
};

// Validate tất cả ô theo danh sách fields, hiện lỗi dưới từng ô.
// Trả về true nếu hợp lệ hết.
export const validateFields = (form, fields, data) => {
  let isValid = true;
  fields.forEach((field) => {
    const message = field.validate(data[field.name]);
    showFieldError(form, field.name, message);
    if (message !== "") isValid = false;
  });
  return isValid;
};

// Gắn các sự kiện chung cho form:
//  - gõ lại vào ô nào thì xoá lỗi của ô đó
//  - bấm nút con mắt thì đổi ô mật khẩu giữa dạng ẩn (password) và hiện (text)
export const bindFormEvents = (form) => {
  form.addEventListener("input", (e) => {
    showFieldError(form, e.target.name, "");
  });

  form.addEventListener("click", (e) => {
    const toggleBtn = e.target.closest(".field__toggle");
    if (!toggleBtn) return;

    const input = toggleBtn.parentElement.querySelector("input");
    const willShow = input.type === "password";
    input.type = willShow ? "text" : "password";
    toggleBtn.innerHTML = willShow ? iconEyeOff : iconEye;
    toggleBtn.setAttribute("aria-label", willShow ? "Hide password" : "Show password");
  });
};
