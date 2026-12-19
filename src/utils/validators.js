// Mỗi hàm trả về chuỗi lỗi. Chuỗi rỗng "" nghĩa là hợp lệ.

export const validateRequired = (value, label) => {
  if (value.trim() === '') return `${label} is required`;
  return '';
};

export const validateEmail = (value) => {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(value.trim())) return 'Please enter a valid email address';
  return '';
};

export const validatePassword = (value) => {
  if (value.length < 6) return 'Password must be at least 6 characters';

  const hasLower = /[a-z]/.test(value);
  const hasUpper = /[A-Z]/.test(value);
  const hasNumber = /[0-9]/.test(value);
  if (!hasLower || !hasUpper || !hasNumber) {
    return 'Password must include uppercase, lowercase and a number';
  }
  return '';
};
