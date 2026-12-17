// Router đơn giản dùng History API (đổi URL mà không tải lại trang).
//
// Mỗi route là một object: { path, render, bind }
//   - path: đường dẫn, phần có dấu ":" là tham số, ví dụ "/playlist/:id"
//   - render(params): trả về chuỗi HTML của trang
//   - bind(params): chạy sau khi HTML đã được chèn vào (gắn sự kiện, gọi API...)

let root = null; // phần tử chứa nội dung trang (#main-view)
let routes = [];
let notFoundPage = null;

// So khớp "/playlist/123" với "/playlist/:id".
// Khớp thì trả về params, ví dụ { id: "123" }. Không khớp thì trả về null.
const matchPath = (routePath, pathname) => {
  const routeParts = routePath.split("/");
  const pathParts = pathname.split("/");
  if (routeParts.length !== pathParts.length) return null;

  const params = {};
  for (let i = 0; i < routeParts.length; i++) {
    if (routeParts[i].startsWith(":")) {
      params[routeParts[i].slice(1)] = decodeURIComponent(pathParts[i]);
    } else if (routeParts[i] !== pathParts[i]) {
      return null;
    }
  }
  return params;
};

const renderCurrentRoute = () => {
  // Bỏ dấu "/" ở cuối ("/abc/" -> "/abc"), riêng trang chủ "/" giữ nguyên
  let pathname = location.pathname;
  if (pathname.length > 1 && pathname.endsWith("/")) {
    pathname = pathname.slice(0, -1);
  }

  let page = notFoundPage;
  let params = {};
  for (const route of routes) {
    const result = matchPath(route.path, pathname);
    if (result) {
      page = route;
      params = result;
      break;
    }
  }

  root.innerHTML = page.render(params);
  root.scrollTop = 0; // trang mới luôn bắt đầu từ trên cùng
  if (page.bind) page.bind(params);
};

// Chuyển trang: đổi URL rồi vẽ lại. Dùng ở bất cứ đâu: navigate("/playlist/123")
export const navigate = (path) => {
  if (path !== location.pathname) {
    history.pushState(null, "", path);
  }
  renderCurrentRoute();
};

export const startRouter = (rootElement, routeList, notFound) => {
  root = rootElement;
  routes = routeList;
  notFoundPage = notFound;

  // Bấm nút Back / Forward của trình duyệt
  window.addEventListener("popstate", renderCurrentRoute);

  // Bấm vào thẻ <a href="/..."> thì chuyển trang bằng router, không tải lại trang.
  // Bỏ qua khi: link ngoài, mở tab mới, hoặc giữ Ctrl/Cmd/Shift khi bấm.
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!link) return;

    const href = link.getAttribute("href");
    const isInternal = href && href.startsWith("/");
    const isNewTab = link.target === "_blank" || e.ctrlKey || e.metaKey || e.shiftKey;
    if (!isInternal || isNewTab || e.button !== 0) return;

    e.preventDefault();
    navigate(href);
  });

  renderCurrentRoute();
};
