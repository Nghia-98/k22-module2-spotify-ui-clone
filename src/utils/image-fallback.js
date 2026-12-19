// Dữ liệu trên server có link ảnh hỏng. Ảnh nào tải lỗi thì thêm class "is-broken"
// (CSS sẽ ẩn icon ảnh hỏng, chỉ còn ô nền xám).
// Sự kiện "error" của ảnh không nổi bọt lên trên, nên phải lắng nghe ở giai đoạn
// "capture" (tham số true) thì mới bắt được từ document.
document.addEventListener(
  "error",
  (e) => {
    if (e.target.tagName === "IMG") {
      e.target.classList.add("is-broken");
    }
  },
  true
);
