// Đổi số giây thành dạng phút:giây. Ví dụ: 252 -> "4:12", 65 -> "1:05"
export const formatTime = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const restSeconds = seconds % 60;
  return `${minutes}:${String(restSeconds).padStart(2, "0")}`;
};

// Đổi tổng số giây thành chữ dễ đọc.
// Ví dụ: 1067 -> "17 min 47 sec", 4100 -> "1 hr 8 min"
export const formatTotalTime = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours} hr ${minutes} min`;
  }
  return `${minutes} min ${seconds % 60} sec`;
};
