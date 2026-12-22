# Sổ tay công việc

Checklist hằng ngày có bấm giờ. Xong việc, app tự ghi tên việc, ngày và số giờ thành một dòng trong Google Sheet của bạn, cuối tuần không phải ngồi nhớ lại để làm báo cáo.

![Ba màn hình của app: Hôm nay, Kế hoạch và Tổng quan](anh-gioi-thieu.png)

*Dữ liệu trong ảnh là ví dụ.*

## Làm được gì

- **Bấm giờ từng việc:** Start, Tạm dừng, Kết thúc. Mỗi lúc chỉ một việc được tính giờ.
- **Lên plan cả tuần:** thêm từng việc, hoặc dán cả tuần một lần với `T2:`, `T3:` ở đầu dòng.
- **Ghi vào Google Sheet:** app đọc tiêu đề cột và danh sách chọn trong Sheet của bạn, rồi tạo form theo đúng mẫu đó.
- **Nhắc nhở:** tự đặt giờ, nội dung và icon.
- **Tổng quan tuần, tháng:** tổng giờ, số việc, giờ từng ngày, sao chép báo cáo hoặc tải Excel.
- **Tuỳ chỉnh:** 5 bộ màu, sáng hoặc tối, 6 font chữ, tiếng Việt và tiếng Anh.

## Cài app

1. Mở trang web của app (link ở mục About bên phải).
2. Bấm **Cài app** ở góc trên.
   - Máy tính: dùng Chrome hoặc Edge.
   - iPhone: mở bằng Safari, bấm Chia sẻ, chọn Thêm vào Màn hình chính.
3. Vào **Cài đặt > Nhắc nhở**, bấm **Bật thông báo góc màn hình**.

App dùng được ngay, không cần tài khoản.

## Nối với Google Sheet (không bắt buộc)

Làm một lần, khoảng 5 phút, trên máy tính.

1. Mở Google Sheet của bạn, chọn **Tiện ích mở rộng > Apps Script** (Extensions > Apps Script).
2. Trong app, vào **Cài đặt > Mẫu Sheet**, bấm **Sao chép đoạn mã**. Quay lại Apps Script, xoá hết mã có sẵn, dán vào rồi lưu.
3. Bấm **Triển khai > Tuỳ chọn triển khai mới** (Deploy > New deployment), chọn loại **Ứng dụng web** (Web app):
   - Thực thi bằng tên: **Tôi** (Me)
   - Ai có quyền truy cập: **Bất kỳ ai** (Anyone)
4. Google hỏi quyền thì chọn tài khoản của bạn. Nếu hiện cảnh báo ứng dụng chưa được xác minh, đó là đoạn mã bạn vừa dán: bấm **Nâng cao** (Advanced) để tiếp tục.
5. Sao chép **URL ứng dụng web**, dán vào app, bấm **Đọc cột từ Sheet** rồi **Lưu**. Tab đang trống thì bấm **Tạo cột mẫu cho tab trống**.

Tài khoản Google của công ty có thể chặn lựa chọn "Bất kỳ ai". Khi đó hãy hỏi quản trị viên, hoặc dùng app không nối Sheet và tải Excel.

## Dữ liệu của bạn ở đâu

- Công việc và cài đặt nằm trong trình duyệt trên máy bạn. Người làm app không nhận được dữ liệu này.
- Khi nối Sheet, app gửi thẳng đến Apps Script của chính bạn. Đường link `/exec` đi kèm một mã bí mật, đừng gửi cho người khác.
- App tải font từ Google Fonts và thư viện Excel từ cdnjs.
- Xoá dữ liệu duyệt web sẽ mất công việc đã lưu. Dùng **Cài đặt > Sao lưu** thường xuyên.

## Giới hạn hiện tại

- Chưa đồng bộ giữa nhiều máy.
- App phải đang mở (thu nhỏ cũng được) thì mới nhắc.

## Cấu trúc

| File | Vai trò |
|---|---|
| `index.html` | Giao diện và cách hoạt động của app |
| `platform.js` | Lưu dữ liệu, nối Google Sheet, thông báo, cài đặt |
| `google-apps-script.gs` | Đoạn mã người dùng dán vào Sheet |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Để cài được thành app và mở khi mất mạng |

Không cần cài đặt hay build. Muốn chạy thử trên máy: `python3 -m http.server`, rồi mở `http://localhost:8000`.

## English

A daily checklist with a timer. Finish a task and it is logged as a row in your own Google Sheet. It includes weekly planning, reminders, weekly and monthly overviews, and Excel export. Data stays in your browser. No account needed. Switch to English in Settings.
