# Lite

App Android ghi và theo dõi buổi tập thể hình kiểu Hevy, một người dùng trên một điện thoại, chạy hoàn toàn offline.

Đọc [docs/spec.md](docs/spec.md) trước khi làm tính năng. Nếu file này khác đặc tả thì theo đặc tả.

## Trạng thái

Giai đoạn 1 đã nghiệm thu trên điện thoại với APK `v0.1.3`. Giai đoạn 2 (thư viện bài tập, ghi buổi tập, đồng hồ nghỉ, thông báo) đã code xong theo các quyết định ở mục "Quy tắc chi tiết" của đặc tả. APK `v0.2.1` đã thử trên máy ảo (cài đè giữ dữ liệu, báo hết giờ nghỉ đúng giây khi app bị đóng và tắt màn hình, mở lại về buổi đang dở) và trên điện thoại Samsung (báo và rung khi hết giờ nghỉ). Giai đoạn 3 (routine, lịch sử, thông báo thường trực đếm ngược bằng module Kotlin) đã code xong; APK `v0.3.1` đã thử trên máy ảo (routine, hỏi cập nhật routine, lịch sử, sửa buổi, thông báo đếm ngược và tự đổi sang đếm lên khi hết nghỉ lúc app đã bị đóng); đã thử trên điện thoại Samsung, chưa thấy lỗi. Sau `v0.3.1`: chỉ hỏi cập nhật routine khi thêm, xóa bài hoặc set (bỏ qua bài không tính). Giai đoạn 4 tách hai bản: `v0.4.x` kỷ lục, biểu đồ, huy hiệu, công cụ tính đĩa; `v0.5.x` màn Hồ sơ (tab Cài đặt thành Hồ sơ, Cài đặt mở bằng bánh răng). `v0.4.x` đã đẩy tới `v0.4.2`. Màn Hồ sơ và Cài đặt (đòn, nghỉ mặc định, mở màn cấp quyền) có trong APK `v0.5.0`, đã thử trên máy ảo (cài đè giữ dữ liệu, Hồ sơ, Cài đặt, huy hiệu khi tập, tóm tắt, viên kỷ lục ở Lịch sử). `v0.5.1` sửa ô ngày chọn ở Lịch tháng hiện hình vuông (View nền trong suốt bị Android gộp, thêm `collapsable={false}`), đã thử trên máy ảo. `v0.5.2` đổi biểu đồ quạt ở Hồ sơ thành biểu đồ mạng nhện lục giác và thêm thẻ bài đã tập kèm hình nhóm cơ ở Kết thúc buổi, đã thử trên máy ảo. Giai đoạn 4 đã code xong; `v0.5.x` chưa thử trên điện thoại Samsung. Giai đoạn 5 (sao lưu) tách `v0.6` xuất/nhập file JSON và `v0.7` Google Drive. `v0.6` đã code xong (logic bản sao ở `src/workout/backup.ts`, file và hộp thoại ở `backupFile.ts`), APK `v0.6.0` đã thử trên máy ảo (cài đè giữ dữ liệu, xuất vào thư mục chọn, chặn nhập khi đang tập, nhập thay dữ liệu, khôi phục dữ liệu trước lần nhập, báo lỗi file hỏng và file từ bản app mới hơn); chưa thử trên điện thoại Samsung. `v0.7` (Google Drive) đã code (`google.ts`, `drive.ts`, `backupDrive.ts`); OAuth client Android và Web đã tạo theo `docs/google-oauth.md`. APK `v0.7.0` đã thử trên máy ảo (đăng nhập, tự sao lưu sau khi đăng nhập và sau buổi tập, Sao lưu ngay, danh sách bản và khôi phục từ Drive, dòng sao lưu gần nhất ở Hồ sơ); chưa thử trên điện thoại Samsung. `v0.7.1` sửa việc đăng nhập mà không tick ô quyền Drive (app vẫn coi là đã đăng nhập, sao lưu lỗi 403): xin lại quyền, thiếu thì đăng xuất và báo; đã thử trên máy ảo (gỡ quyền Lite trong tài khoản Google rồi từ chối, sau đó cho phép lại và sao lưu được). Sau `v0.7.1` (sửa theo review, chưa build APK): ghi nguồn hình nhóm cơ ở Kết thúc buổi; tự sao lưu chạy lần lượt, không bỏ lần sau buổi tập; khôi phục hủy buổi tập dở có trong bản sao; hết nghỉ khi đang ở màn khác thì hiện thông báo để rung, quay lại màn đang tập không rung lần nữa; bài lặp lại trong buổi lấy "Lần trước" và nghỉ routine theo đúng lần xuất hiện; màn đang tập nhắc "Báo nghỉ có thể trễ" khi chưa cho thông báo hoặc pin còn hạn chế (hàm Kotlin `batteryUnrestricted` mới). APK `v0.7.2` có các sửa trên. APK `v0.7.3` thêm: sửa thời gian nghỉ trong buổi khác routine cũng hỏi cập nhật routine; đã thử xong trên điện thoại Samsung. Màn đồng ý OAuth đã chuyển sang "In production" (2026-12-17). Sau MVP đã chốt 8 bản `v0.8`–`v0.15` (RPE, nút thông báo, bộ đĩa, kéo thả, chỉ số cơ thể và ảnh, free-exercise-db, widget, hiệu năng) ở mục "Sau MVP: quy tắc chi tiết" của đặc tả. `v0.8` (RPE, cột `rpe` ở migration `0002`) đã code; APK `v0.8.1` đã thử trên máy ảo (cài đè giữ dữ liệu, sheet "Set N", "@8,5" dưới ký hiệu set, RPE ở Lần trước, chi tiết buổi và chi tiết bài, không điền sẵn khi bắt đầu từ routine); chưa thử trên điện thoại Samsung. `v0.9` (nút trên thông báo thường trực, cột `completed_at` ở migration `0003`) đã code; khi app đang chạy, Kotlin chuyển việc bấm nút cho JS ghi (hai bản SQLite cùng mở một file có thể hỏng dữ liệu), chỉ ghi thẳng khi app đã bị đóng. APK `v0.9.1` đã thử trên máy ảo (Xong set, ±15 giây, Bỏ qua khi app đang mở ở màn tập và ở tab khác; Xong set khi app đã bị đóng; Mở set mở bàn phím đúng set, không chồng màn; báo hết nghỉ khi tắt màn hình và gỡ báo cũ khi mở app); chưa thử trên điện thoại Samsung. APK `v0.9.2` (sửa theo review: màn đang tập chỉ gửi lại thông báo khi nội dung đổi, không phải mỗi lần ghi SQLite) đã thử trên máy ảo: gõ số thì dòng "Tiếp" đổi theo; app ở nền và tắt màn hình thì Xong set, −15 giây đi qua JS và báo hết nghỉ rung. APK `v0.9.3` gỡ báo "Hết giờ nghỉ" cũ khi quay lại app đang ở nền, đã thử trên máy ảo. `v0.10` (bộ đĩa trong Cài đặt, khóa `plates`; hình đòn đĩa bằng react-native-svg trên bàn phím) đã code, APK `v0.10.0` đã thử trên máy ảo (cài đè giữ dữ liệu, hình đòn đĩa, thiếu đĩa, chỉ đòn, sửa bộ đĩa). `v0.11` (kéo thả bằng `DragList` trong `src/dragList.tsx`, thêm gesture-handler, reanimated, worklets) đã code, APK `v0.11.0` đã thử trên máy ảo (kéo ở màn sắp xếp). `v0.12` (chỉ số cơ thể và ảnh tiến độ: `measurements.ts`, `photos.ts`, màn `measurements`, `measurement-edit`, `photo-compare`; thêm expo-image-picker, expo-image-manipulator, datetimepicker) đã code, APK `v0.12.0` đã thử trên máy ảo (ghi, sửa, xóa, chụp ảnh, biểu đồ, so sánh ảnh; chưa thử tải ảnh khi khôi phục từ Drive). APK `v0.12.1` sửa các lỗi thấy khi thử: bàn phím số tính cả hàng đòn đĩa khi cuộn ô đang nhập lên (trước đó bị che), hàng đòn đĩa cao cố định; kéo thả tính độ dời từ lúc chạm (`translationY` của gesture-handler bỏ quãng đi trong lúc giữ 200 ms nên hàng trễ sau ngón tay và thả sai chỗ khi kéo nhanh); hai cột ô nhập ở Ghi chỉ số bằng nhau. APK `v0.12.1` đã thử trên máy ảo (bàn phím ở ô kg barbell cuối màn, kéo nhanh ở màn Sắp xếp, thẻ routine và màn sửa routine, cột ô nhập). `v0.10`–`v0.12` chưa thử trên điện thoại Samsung. `v0.13`–`v0.15` chưa code. Bản dịch hướng dẫn free-exercise-db làm ở phiên riêng. Cập nhật mục này khi xong mỗi giai đoạn.

Đã có: 4 tab, schema 9 bảng (migration `0001` thêm cột nghỉ, `0004` thêm `measurements` và `progress_photos`), 134 bài tập có sẵn, logo, ảnh nhóm cơ trong `assets/muscles/` (CC BY-SA 4.0, phải ghi nguồn ở màn dùng hình). Hình nhóm cơ ở màn Hồ sơ chồng ba lớp ảnh tô bằng `tintColor` (xem `assets/muscles/README.md`); biểu đồ mạng nhện vẽ bằng `react-native-svg`.

Cấu trúc: logic thuần trong `src/workout/*.ts` có test bên cạnh (`*.test.ts`, chạy bằng `node --test`, import kèm đuôi `.ts`); `store.ts` là lớp SQLite, `notify.ts` là thông báo; thông báo thường trực có đồng hồ chạy giây do module Kotlin `modules/workout-notification` hiện (tự liên kết qua Expo autolinking). Màn hình trong `src/app/`, các tab trong `src/app/(tabs)/`. Bản thiết kế màn hình: link trong bộ nhớ tự động "Thiết kế giao diện".

Lệch so với bản thiết kế (có ghi `shortcut:` trong code): font hệ thống thay vì Barlow Semi Condensed và Be Vietnam Pro.

Phát hành và kiểm tra:
- Đẩy tag `v*`, GitHub Actions build APK ký sẵn (khoảng 45 phút, giới hạn job 90 phút). Đẩy `main` thì không build.
- Trước khi commit: `npm run check` (kiểm tra kiểu, dữ liệu bài tập và test). Lệnh này và expo-doctor không bắt được lỗi crash lúc mở app (đã xảy ra với `v0.1.0`), nên phải mở app thật mới coi là xong.
- Build release trên Windows lỗi vì đường dẫn dài quá 260 ký tự, kể cả ở thư mục ngắn; build APK qua GitHub Actions. Máy ảo `Pixel_8` dùng để thử APK tải từ Releases.
- Bản sao khóa ký trên máy này: `D:\dev\lite-keys` (ngoài repo).

## Quyết định đã chốt

- Chỉ Android, cài bằng file APK. GitHub Actions build APK và đăng lên Releases của repo riêng tư `lite-workout`.
- Expo + TypeScript + expo-sqlite + Drizzle.
- Local-first. Mọi bảng có ID dạng UUID, `createdAt`, `updatedAt` và xóa mềm bằng `deletedAt`.
- Giao diện tiếng Việt, nền tối mặc định, đơn vị kg. Tên bài tập giữ tiếng Anh.
- Cùng động tác khác dụng cụ là hai bài riêng: Bench Press (Barbell) và Bench Press (Dumbbell).
- Barbell: nhập tổng khối lượng gồm cả đòn, mặc định đòn 20 kg.
- Dumbbell và kettlebell: nhập khối lượng một quả. Mỗi bài có thuộc tính dùng 1 hay 2 quả; khối lượng set = kg × số quả × số lần.
- Thư viện bài tập tự soạn, `v0.13` nhập thêm free-exercise-db (theo commit cố định trong đặc tả).
- Sao lưu lên thư mục "Lite backups" trên Google Drive (quyền `drive.file`) sau mỗi buổi tập và mỗi ngày một lần nếu có thay đổi, giữ 10 bản gần nhất.

## Bắt buộc: buổi tập không bị ngắt

Buổi đang tập phải còn nguyên khi tắt màn hình, chuyển app hoặc khi hệ điều hành đóng app:

- Ghi SQLite ngay sau mỗi thao tác, không giữ buổi tập chỉ trong bộ nhớ.
- Đồng hồ tính từ mốc thời gian đã lưu, không đếm bằng bộ đếm trong bộ nhớ.
- Có thông báo thường trực khi đang tập; hết giờ nghỉ thì rung và báo kể cả khi màn hình tắt.
- Mở lại app thì về đúng buổi đang dở.

## An toàn

Khóa ký APK chỉ lưu trong GitHub Secrets, không commit. Giữ cố định khóa này để bản mới cài đè không mất dữ liệu.
