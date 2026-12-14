# Đặc tả MVP app tập luyện Lite

Dec 14, 2026 · @Dunn

## Mục tiêu và phạm vi

Lite là app Android ghi và theo dõi buổi tập thể hình, chức năng tương tự Hevy, chỉ một người dùng trên một điện thoại. App hoạt động hoàn toàn offline; dữ liệu được sao lưu tự động lên Google Drive của chính người dùng.

- Nền tảng: chỉ Android, không hỗ trợ iPhone.
- Giao diện tiếng Việt, giao diện tối mặc định, khối lượng tính bằng kg.
- Yêu cầu bắt buộc: buổi tập đang ghi không bị mất hay ngắt khi tắt màn hình, chuyển sang app khác (nghe nhạc, nhắn tin) hoặc khi hệ điều hành đóng app.

## Công nghệ và cách cài đặt

App viết bằng Expo (React Native) + TypeScript, dữ liệu lưu trong SQLite trên máy, cài bằng file APK tải từ GitHub.

| Thành phần | Lựa chọn |
| --- | --- |
| Khung ứng dụng | Expo (React Native) + TypeScript |
| Cơ sở dữ liệu | expo-sqlite + Drizzle ORM (schema, migration) |
| Sao lưu cloud | Google Drive, thư mục ẩn appDataFolder |
| Mã nguồn | Repo GitHub riêng tư `lite-workout` trong tài khoản của anh |
| Build và phát hành | GitHub Actions build APK, đăng lên trang Releases của repo |
| Khóa ký APK | Lưu trong GitHub Secrets, cố định để bản mới cài đè không mất dữ liệu |

Việc anh cần tự làm: tạo OAuth client Android trong Google Cloud Console (gắn với khóa ký APK) để bật đăng nhập Google. Tôi sẽ viết hướng dẫn từng bước khi tới phần sao lưu.

## Mô hình dữ liệu

Mọi bảng dùng ID dạng UUID, có createdAt, updatedAt và xóa mềm deletedAt, để sau này nâng lên đồng bộ nhiều thiết bị mà không phải đổi cấu trúc.

| Bảng | Trường chính | Ghi chú |
| --- | --- | --- |
| exercises | tên, nhóm cơ chính, nhóm cơ phụ, dụng cụ, loại bài, số quả tạ (1 hoặc 2, cho dumbbell/kettlebell), thời gian nghỉ mặc định, nguồn, mã nguồn ngoài | nguồn = có sẵn, người dùng thêm, hoặc nhập từ bộ dữ liệu mở |
| routines | tên, ghi chú, thứ tự | mẫu buổi tập |
| routine\_exercises | routine, bài tập, thứ tự, số set dự kiến, thời gian nghỉ riêng |  |
| workouts | tên, giờ bắt đầu, giờ kết thúc, ghi chú, routine gốc, trạng thái (đang tập / đã xong) | buổi đang tập được lưu ngay từ đầu |
| workout\_exercises | buổi tập, bài tập, thứ tự, ghi chú |  |
| sets | bài trong buổi, thứ tự, loại set, kg, số lần, thời gian (giây), quãng đường (m), đã hoàn thành |  |
| settings | khóa, giá trị | khối lượng đòn barbell, thời gian nghỉ mặc định, lần sao lưu gần nhất |

**Danh mục cố định**

- Loại bài: tạ và số lần; trọng lượng cơ thể (có thể cộng hoặc trừ tạ); thời gian; cardio (quãng đường + thời gian).
- Dụng cụ: Barbell, Dumbbell, Máy, Cáp, Kettlebell, Smith machine, Dây kháng lực, EZ bar, Trap bar, Đĩa tạ, Không dụng cụ, Khác. Cùng động tác khác dụng cụ là hai bài riêng.
- Loại set: thường, khởi động, giảm tạ (drop), tới thất bại (failure).

**Quy tắc tính khối lượng**

- Barbell: nhập tổng gồm cả đòn (mặc định đòn 20 kg, đổi được trong Cài đặt).
- Dumbbell và kettlebell: nhập khối lượng một quả; khối lượng của set = kg × số quả của bài × số lần.
- Set khởi động không tính vào kỷ lục và tổng khối lượng.
- Bài trọng lượng cơ thể: chỉ tính phần tạ cộng thêm vào khối lượng; kỷ lục theo số lần.

## Chức năng MVP chi tiết

MVP gồm 5 nhóm chức năng, sắp theo 4 tab: Bắt đầu tập, Lịch sử, Bài tập, Hồ sơ/Cài đặt.

**1. Thư viện bài tập**

- Có sẵn khoảng 100 đến 150 bài phổ biến: tên tiếng Anh, nhóm cơ và dụng cụ hiển thị tiếng Việt, không có hình ảnh.
- Tìm kiếm theo tên, lọc theo nhóm cơ và dụng cụ.
- Thêm, sửa bài tự tạo; ẩn bài có sẵn không dùng.
- Màn hình chi tiết bài: lịch sử các set, kỷ lục, biểu đồ.

**2. Ghi buổi tập**

- Bắt đầu buổi trống hoặc từ routine; thêm, bớt, sắp xếp lại bài trong buổi.
- Mỗi set: loại set, kg, số lần (hoặc thời gian, quãng đường tùy loại bài), ô đánh dấu hoàn thành.
- Cột "Lần trước" hiện số liệu set tương ứng của lần tập gần nhất; chạm để điền nhanh. Bắt đầu từ routine thì tự điền sẵn theo lần tập gần nhất của routine đó.
- Đánh dấu hoàn thành set thì tự chạy đồng hồ nghỉ theo bài (mặc định 90 giây), cộng hoặc trừ 15 giây, bỏ qua.
- Công cụ tính đĩa cho bài barbell: nhập tổng kg, hiện số đĩa mỗi bên.
- Huy hiệu khi lập kỷ lục mới ngay trong buổi tập.
- Kết thúc buổi: xem tóm tắt (thời lượng, tổng khối lượng, số set, kỷ lục mới), lưu; hoặc hủy buổi.

**Yêu cầu chạy nền (bắt buộc)**

- Mỗi thao tác ghi xuống SQLite ngay, không giữ buổi tập chỉ trong bộ nhớ.
- Đồng hồ buổi tập và đồng hồ nghỉ tính theo mốc thời gian lưu sẵn, nên tắt màn hình hay đóng app không làm sai giờ.
- Khi đang tập có thông báo thường trực trên thanh trạng thái; hết giờ nghỉ thì rung và hiện thông báo kể cả khi màn hình tắt.
- Mở lại app thì quay về đúng buổi tập đang dở.

**3. Routine**

- Tạo, sửa, nhân bản, xóa routine; mỗi bài có số set dự kiến và thời gian nghỉ riêng.
- Lưu một buổi tập đã xong thành routine mới.

**4. Lịch sử**

- Danh sách buổi tập theo thời gian, xem chi tiết, sửa hoặc xóa buổi đã lưu.
- Lịch tháng đánh dấu ngày có tập.

**5. Thống kê**

- Theo từng bài: mức tạ nặng nhất, 1RM ước tính theo công thức Epley, khối lượng lớn nhất trong một set, biểu đồ theo thời gian.
- Tổng quan: số buổi tập mỗi tuần, tổng khối lượng mỗi tuần.
- Tổng quan theo kỳ (buổi gần nhất, 7 ngày, 4 tuần): thời lượng, tổng khối lượng, số set, và:
  - Bản đồ nhóm cơ (hình người mặt trước và mặt sau, tự vẽ), 4 mức đậm nhạt và màu xám cho nhóm chưa tập.
  - Biểu đồ quạt số set theo 6 nhóm: Lưng (lưng xô, lưng dưới, cầu vai), Chân (đùi, mông, bắp chân), Ngực, Vai, Tay (tay trước, tay sau, cẳng tay), Core (bụng).
  - Danh sách bài đã tập kèm số set và hình nhóm cơ của từng bài; chạm một bài thì bản đồ lớn chỉ tô nhóm cơ của bài đó.
- Cách tính điểm nhóm cơ: mỗi set đã hoàn thành (không tính khởi động) cho cơ chính 1 điểm, cơ phụ 0,5 điểm. Biểu đồ quạt tính mỗi set một lần cho mỗi nhóm: 1 nếu cơ chính thuộc nhóm, 0,5 nếu chỉ cơ phụ thuộc nhóm. Độ đậm = điểm so với nhóm cơ cao nhất trong kỳ, chia 4 mức đều, làm tròn lên.

## Sao lưu cloud

App sao lưu toàn bộ dữ liệu vào thư mục ẩn appDataFolder trên Google Drive của anh; không có server riêng, không phát sinh chi phí. Mục đích là sao lưu và khôi phục khi mất hoặc đổi máy, không phải đồng bộ nhiều thiết bị.

- Đăng nhập Google một lần trong Cài đặt.
- Tự sao lưu sau mỗi buổi tập kết thúc và một lần mỗi ngày nếu có thay đổi; giữ 10 bản gần nhất.
- Nút "Sao lưu ngay" và "Khôi phục từ bản sao lưu". Khôi phục thay toàn bộ dữ liệu trên máy, có hỏi xác nhận.
- Nút xuất file JSON ra máy để dự phòng; nhập lại từ file JSON.
- Mất mạng thì bỏ qua, thử lại lần sau; hiển thị thời điểm sao lưu thành công gần nhất.

## Thứ tự triển khai

Mỗi giai đoạn kết thúc bằng một bản APK cài được để anh dùng thử trên máy.

1. Nền móng: tạo repo, dựng Expo + SQLite + Drizzle, schema và dữ liệu bài tập có sẵn, GitHub Actions build APK ký sẵn.
2. Thư viện bài tập và ghi buổi tập, gồm yêu cầu chạy nền, đồng hồ nghỉ, cột "Lần trước".
3. Routine và lịch sử.
4. Thống kê, kỷ lục, công cụ tính đĩa.
5. Sao lưu Google Drive và xuất nhập JSON (cần anh tạo OAuth client theo hướng dẫn).

## Để sau MVP

- Nhập bộ dữ liệu bài tập mở (free-exercise-db, có hình ảnh).
- Chỉ số cơ thể, ảnh tiến độ, superset, RPE, đơn vị lb, xuất CSV, widget.
- Đồng bộ nhiều thiết bị hoặc trang web (Supabase), nếu có nhu cầu.
