/** System messages MSG01–MSG27 (SRS 5.2, table 22). `{x}` marks a placeholder. */
export const MESSAGES = {
  MSG01: "Không đăng nhập được. Vui lòng thử lại.",
  MSG02: "Vui lòng nhập {field}.",
  MSG03: "Giờ kết thúc phải sau giờ bắt đầu.",
  MSG04: "Cần kết nối mạng để lưu.",
  MSG05: "Đang offline, cập nhật lúc {time}.",
  MSG06: "Xóa việc lặp lại: Chỉ lần này / Cả chuỗi.",
  MSG07: "Đã xóa · Hoàn tác",
  MSG08: "Sắp tới: {task} lúc {time}",
  MSG09: "Hết giờ tập trung",
  MSG10: "Hết giờ nghỉ",
  MSG11: "Hết giờ! Bắt đầu nghỉ ngắn / nghỉ dài?",
  MSG12: "Không tìm thấy kết quả.",
  MSG13: "Xóa hẳn thói quen này? Không thể khôi phục.",
  MSG14: "Xóa {n} việc đã hoàn thành? Không thể khôi phục.",
  MSG15: "Xóa nhãn {label}?",
  MSG16: "Chưa bật được thông báo. Trên iPhone, hãy thêm app vào màn hình chính rồi thử lại.",
  MSG17: "Đã tạo file {file}.",
  MSG18: "Bạn chỉ có thể xem dữ liệu của người ấy.",
  MSG19: "Thời lượng từ 1 đến 180 phút.",
  MSG20: "Chưa có việc nào",
  MSG21: "Cần kết nối mạng để thay đổi.",
  MSG22: "Đã sao chép mã mời.",
  MSG23: "Đã ghép cặp với {name}.",
  MSG24: "Mã không đúng hoặc đã hết hạn.",
  MSG25: "Một trong hai người đã ghép cặp với người khác.",
  MSG26: "Bạn nhập sai quá nhiều lần. Thử lại sau 15 phút.",
  MSG27: "Hủy ghép cặp với {name}? Hai bạn sẽ không còn xem được dữ liệu của nhau.",
} as const;

export type MessageCode = keyof typeof MESSAGES;

export function message(code: MessageCode, values: Record<string, string | number> = {}): string {
  return MESSAGES[code].replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));
}
