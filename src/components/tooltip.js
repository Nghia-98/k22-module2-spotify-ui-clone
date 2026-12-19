// Tooltip dùng chung cho cả trang. Cách dùng: gắn data-tooltip="Nội dung" lên phần tử bất kỳ.
//   data-tooltip-position="top": ưu tiên hiện phía trên (mặc định hiện phía dưới).
//   Phía ưu tiên không đủ chỗ (ví dụ nút nằm sát đáy màn hình như Player) thì tự hiện phía còn lại.
// Chỉ có 1 phần tử tooltip duy nhất, lắng nghe ở document (event delegation) nên phần tử nào
// được vẽ lại bằng innerHTML cũng không cần gắn lại sự kiện.

const SHOW_DELAY = 100; // ms rê chuột giữ yên thì mới hiện
const GAP = 8; // khoảng cách giữa tooltip và phần tử
const MARGIN = 8; // khoảng cách tối thiểu tới mép cửa sổ

export const mountTooltip = () => {
  // Thiết bị cảm ứng không có hover, tooltip sẽ bị kẹt sau khi chạm nên bỏ qua
  if (!window.matchMedia('(hover: hover)').matches) return;

  const tooltip = document.createElement('div');
  tooltip.className = 'tooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;
  document.body.append(tooltip);

  let target = null; // phần tử đang được rê chuột vào
  let timer = null; // hẹn giờ chờ SHOW_DELAY

  const hide = () => {
    clearTimeout(timer);
    tooltip.hidden = true;
  };

  const show = () => {
    const text = target.dataset.tooltip;

    // Phần tử đang mở menu (aria-expanded) thì không hiện, kẻo che mất menu
    if (!text || target.getAttribute('aria-expanded') === 'true') {
      hide();
      return;
    }

    tooltip.textContent = text;
    tooltip.hidden = false;

    // Canh giữa theo phần tử, không để tràn ra ngoài cửa sổ
    const rect = target.getBoundingClientRect();
    const left = rect.left + rect.width / 2 - tooltip.offsetWidth / 2;
    const maxLeft = window.innerWidth - tooltip.offsetWidth - MARGIN;
    tooltip.style.left = `${Math.max(MARGIN, Math.min(left, maxLeft))}px`;

    const fitsBelow = rect.bottom + GAP + tooltip.offsetHeight <= window.innerHeight;
    const fitsAbove = rect.top - GAP - tooltip.offsetHeight >= 0;
    const prefersTop = target.dataset.tooltipPosition === 'top';
    const showOnTop = prefersTop ? fitsAbove || !fitsBelow : !fitsBelow && fitsAbove;
    tooltip.style.top = showOnTop
      ? `${rect.top - GAP - tooltip.offsetHeight}px`
      : `${rect.bottom + GAP}px`;
  };

  // Rê chuột sang phần tử khác: ẩn tooltip cũ, nếu phần tử mới có data-tooltip thì hẹn giờ hiện
  document.addEventListener('mouseover', (e) => {
    const next = e.target.closest('[data-tooltip]');
    if (next === target) return;

    hide();
    target = next;
    if (target) timer = setTimeout(show, SHOW_DELAY);
  });

  // Bấm vào phần tử đang hiện tooltip: vẽ lại (nếu phần tử đã bị thay hoặc đang mở menu thì ẩn đi)
  document.addEventListener('click', () => {
    if (tooltip.hidden) return;
    if (target && target.isConnected) show();
    else hide();
  });

  // Chữ tooltip đổi khi đang hiện (ví dụ nút Play đổi thành Pause sau khi <audio> báo "pause")
  // thì cập nhật lại ngay
  new MutationObserver(() => {
    if (!tooltip.hidden && target && target.isConnected) show();
  }).observe(document.body, { attributes: true, attributeFilter: ['data-tooltip'], subtree: true });

  // Chuột ra khỏi cửa sổ hoặc cuộn trang thì ẩn
  document.documentElement.addEventListener('mouseleave', () => {
    hide();
    target = null;
  });
  window.addEventListener('scroll', hide, true);
};
