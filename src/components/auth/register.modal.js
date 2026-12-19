import { openModal } from "../modal";
import { showToast } from "../toast";
import * as authService from "../../services/auth.service";
import { validateEmail, validatePassword, validateRequired } from "../../utils/validators";
import { renderField, validateFields, bindFormEvents } from "./form-fields";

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

// onSuccess(user): hàm được gọi sau khi đăng ký thành công
export const openRegisterModal = (onSuccess) => {
  const modal = openModal({
    title: "Sign up to start listening",
    html: `
      <form id="register-form" novalidate>
        <div class="form__error" hidden></div>
        ${FIELDS.map((field) => renderField("register", field)).join("")}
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

  bindFormEvents(form);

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
    if (!validateFields(form, FIELDS, data)) return;

    // 2. Gọi API
    setLoading(true);
    try {
      const user = await authService.register(data);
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
