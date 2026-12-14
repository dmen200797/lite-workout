# Lite

App Android ghi và theo dõi buổi tập thể hình kiểu Hevy, một người dùng trên một điện thoại, chạy hoàn toàn offline.

Đọc [docs/spec.md](docs/spec.md) trước khi làm tính năng. Nếu file này khác đặc tả thì theo đặc tả.

## Trạng thái

Chưa khởi tạo dự án Expo, chưa có repo GitHub. Việc tiếp theo là giai đoạn 1 trong mục "Thứ tự triển khai" của đặc tả. Cập nhật mục này khi xong mỗi giai đoạn.

## Quyết định đã chốt

- Chỉ Android, cài bằng file APK. GitHub Actions build APK và đăng lên Releases của repo riêng tư `lite-workout`.
- Expo + TypeScript + expo-sqlite + Drizzle.
- Local-first. Mọi bảng có ID dạng UUID, `createdAt`, `updatedAt` và xóa mềm bằng `deletedAt`.
- Giao diện tiếng Việt, nền tối mặc định, đơn vị kg. Tên bài tập giữ tiếng Anh.
- Cùng động tác khác dụng cụ là hai bài riêng: Bench Press (Barbell) và Bench Press (Dumbbell).
- Barbell: nhập tổng khối lượng gồm cả đòn, mặc định đòn 20 kg.
- Dumbbell và kettlebell: nhập khối lượng một quả. Mỗi bài có thuộc tính dùng 1 hay 2 quả; khối lượng set = kg × số quả × số lần.
- Thư viện bài tập tự soạn. Sau MVP có thể nhập free-exercise-db.
- Sao lưu lên Google Drive `appDataFolder` sau mỗi buổi tập và mỗi ngày một lần nếu có thay đổi, giữ 10 bản gần nhất.

## Bắt buộc: buổi tập không bị ngắt

Buổi đang tập phải còn nguyên khi tắt màn hình, chuyển app hoặc khi hệ điều hành đóng app:

- Ghi SQLite ngay sau mỗi thao tác, không giữ buổi tập chỉ trong bộ nhớ.
- Đồng hồ tính từ mốc thời gian đã lưu, không đếm bằng bộ đếm trong bộ nhớ.
- Có thông báo thường trực khi đang tập; hết giờ nghỉ thì rung và báo kể cả khi màn hình tắt.
- Mở lại app thì về đúng buổi đang dở.

## An toàn

Khóa ký APK chỉ lưu trong GitHub Secrets, không commit. Giữ cố định khóa này để bản mới cài đè không mất dữ liệu.
