# Gia phả gia đình

Chạy `python3 -m http.server 8000` từ thư mục chứa mã nguồn, rồi mở
`http://localhost:8000`. Trang dùng các tệp JSON qua HTTP.

## Thêm ngày quan trọng

Thêm mỗi sự kiện vào mảng `events` trong [important-dates.json](important-dates.json).
Ví dụ minh họa:

```json
{
  "events": [
    {
      "title": "Ngày giỗ ông",
      "type": "anniversary",
      "calendar": "lunar",
      "date": { "day": 12, "month": 8 },
      "notes": "Tập trung tại nhà thờ họ."
    },
    {
      "title": "Ngày họp đại gia đình",
      "type": "reunion",
      "calendar": "solar",
      "date": { "day": 20, "month": 6, "year": 2027 }
    }
  ]
}
```

- `type` nhận `anniversary` (ngày giỗ), `reunion` (họp đại gia đình) hoặc `other`.
- `calendar` nhận `solar` (dương lịch) hoặc `lunar` (âm lịch Việt Nam, UTC+7).
- Bỏ `year` để lặp hằng năm. Thêm `year` để đặt một ngày cụ thể theo loại lịch đã chọn. Năm hỗ trợ từ 1900 đến 2100.
- Với âm lịch, dùng `daysBeforeMonthEnd` (số nguyên từ 0 đến 28) thay cho `day` để tính từ cuối tháng. Ví dụ, `"date": { "month": 12, "daysBeforeMonthEnd": 1 }` là ngày áp chót của tháng Chạp, tức 29/12 nếu tháng đủ hoặc 28/12 nếu tháng thiếu.
- Thêm `"leapMonth": true` trong `date` để chọn tháng nhuận âm lịch. Sự kiện lặp chỉ xuất hiện khi ngày đã chọn tồn tại, kể cả ngày 30 âm lịch và 29/2 dương lịch.
- `notes` là ghi chú tùy chọn.

Lịch hiển thị cả hai loại ngày. Danh sách **Sắp tới** hiển thị lần diễn ra kế tiếp và số ngày còn lại của mỗi sự kiện.
