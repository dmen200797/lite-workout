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
| Sao lưu cloud | Google Drive, thư mục "Lite backups" (quyền drive.file) |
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
| workouts | tên, giờ bắt đầu, giờ kết thúc, ghi chú, routine gốc, trạng thái (đang tập / đã xong), mốc hết giờ nghỉ, tổng giây nghỉ | buổi đang tập được lưu ngay từ đầu; mỗi lúc chỉ một đồng hồ nghỉ |
| workout\_exercises | buổi tập, bài tập, thứ tự, ghi chú, thời gian nghỉ riêng | nghỉ riêng chỉ áp dụng cho buổi đó |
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
- Kết thúc buổi: xem tóm tắt (thời lượng, tổng khối lượng, số set, kỷ lục mới), lưu; hoặc hủy buổi. Tóm tắt có thẻ tên buổi, các bài theo thứ tự đã tập kèm số set (không tính khởi động) và hình người mặt trước, mặt sau tô nhóm cơ như màn Hồ sơ (Sửa 2026-12-16).

**Yêu cầu chạy nền (bắt buộc)**

- Mỗi thao tác ghi xuống SQLite ngay, không giữ buổi tập chỉ trong bộ nhớ.
- Đồng hồ buổi tập và đồng hồ nghỉ tính theo mốc thời gian lưu sẵn, nên tắt màn hình hay đóng app không làm sai giờ.
- Khi đang tập có thông báo thường trực trên thanh trạng thái; hết giờ nghỉ thì rung và hiện thông báo kể cả khi màn hình tắt.
- Mở lại app thì quay về đúng buổi tập đang dở.

**Quy tắc chi tiết khi ghi buổi tập (chốt 2026-12-15)**

- Mỗi lúc chỉ một buổi đang tập. Bấm bắt đầu khi đã có buổi dở thì hỏi: "Tiếp tục buổi đang dở" hoặc "Hủy buổi cũ và bắt đầu mới".
- Buổi trống (không theo routine) có tên mặc định "Buổi tập dd/mm", sửa được ở màn tóm tắt. Buổi từ routine lấy tên routine.
- Thêm bài: chọn nhiều bài một lúc. Mỗi bài tạo sẵn số set bằng lần tập gần nhất của bài đó; chưa tập lần nào thì 1 set.
- "Thêm set" chép kg và số lần của set ngay trên.
- Cột "Lần trước": lấy từ buổi đã kết thúc gần nhất có bài này. Buổi từ routine chỉ xét các buổi của cùng routine; buổi trống xét mọi buổi. Set thứ n khớp set đã xong thứ n của lần đó, tính cả set khởi động; không có thì hiện "–". Bài xuất hiện nhiều lần trong buổi: lần thứ n khớp lần thứ n của buổi đó, thời gian nghỉ từ routine cũng vậy (Sửa 2026-12-17).
- Đánh dấu xong khi ô còn trống: điền theo "Lần trước" nếu có; nếu không thì không cho đánh dấu và đưa con trỏ tới ô trống. Bài trọng lượng cơ thể được để trống kg.
- Loại set: chạm ký hiệu set mở bảng chọn loại (có nút xóa set). Set khởi động ghi K và không được đánh số.
- Bài trọng lượng cơ thể: cột "+kg", bàn phím có thêm phím ± để nhập tạ trừ (máy hỗ trợ).
- Bài thời gian nhập giây. Cardio nhập thời gian dạng phút:giây (bắt buộc) và quãng đường km (1 chữ số thập phân, để trống được cho bài không có quãng đường); vẫn lưu giây và mét.
- Thời gian nghỉ ưu tiên: riêng trong buổi, rồi routine, rồi bài tập, rồi mặc định Cài đặt (90 giây). Sửa trong buổi chỉ áp dụng cho buổi đó.
- Đồng hồ nghỉ:
  - Đánh dấu xong set thì chạy đồng hồ theo bài đó, thay đồng hồ đang chạy (nếu có).
  - Bỏ đánh dấu set không ảnh hưởng đồng hồ đang chạy. Sửa kg hoặc số lần của set đã xong thì set vẫn xong, không chạy lại đồng hồ. Đánh dấu xong lại thì chạy lại từ đầu.
  - Hết giờ khi đang ở màn đang tập: rung, âm báo, thanh nghỉ đổi thành "Hết giờ nghỉ" khoảng 3 giây rồi ẩn; không hiện thông báo hệ thống.
  - Hết giờ khi app ở nền, tắt màn hình hoặc đang mở màn khác: thông báo hẹn sẵn, rung kèm âm báo mặc định. Quay lại màn đang tập sau đó thì không rung lần nữa (Sửa 2026-12-17).
- Thông báo thường trực: tên buổi và đồng hồ chạy từng giây (module native `modules/workout-notification`): đang nghỉ thì "Đang nghỉ" đếm ngược tới giờ hết nghỉ, không nghỉ thì "Đang tập" đếm lên từ giờ bắt đầu; hết nghỉ khi app đã đóng thì tự đổi sang đếm lên. Chạm để mở buổi tập. Các nút thao tác trên thông báo (xong set, ±15 giây, bỏ qua) làm ở `v0.9`.
- Quyền Android: lần đầu bắt đầu buổi tập thì xin quyền thông báo và hướng dẫn tắt tối ưu pin cho Lite (điện thoại Samsung: đặt pin "Không hạn chế", không cho vào "Ứng dụng ngủ"). Báo thức đúng giây dùng quyền báo thức chính xác; APK cài ngoài Play nên được khai báo trực tiếp. Bị từ chối thì app vẫn chạy và hiện nhắc "Báo nghỉ có thể trễ" ở màn đang tập, kèm lý do: chưa cho thông báo, hoặc pin chưa "Không hạn chế". Quyền báo thức chính xác (`USE_EXACT_ALARM`) hệ thống cấp sẵn khi cài nên không kiểm; "Ứng dụng ngủ" của Samsung không đọc được.
- Bỏ bài khỏi buổi: chỉ hỏi xác nhận khi bài đã có set xong.
- Kết thúc buổi: các set chưa xong bị bỏ (xóa mềm), bài không còn set nào xong cũng bị bỏ; lưu lại buổi đang sửa cũng vậy. Buổi không có set nào xong thì không cho lưu, chỉ cho hủy. Hủy buổi hỏi xác nhận rồi xóa mềm.

**Routine và lịch sử: quy tắc chi tiết (chốt 2026-12-15)**

- Routine chỉ lưu bài, thứ tự, số set dự kiến (mặc định 3) và thời gian nghỉ riêng; không có reps hay kg mục tiêu. Đổi thứ tự bài và thứ tự routine bằng nút lên/xuống (kéo thả từ `v0.11`).
- Bắt đầu từ routine: mỗi bài tạo đủ số set dự kiến; kg và số lần điền sẵn theo set tương ứng của lần tập routine gần nhất, set chưa tích xong. Lần trước không có set tương ứng thì để trống.
- Kết thúc buổi từ routine mà buổi lệch khỏi routine thì hỏi "Cập nhật routine?" như Hevy. Lệch là thêm hoặc xóa bài, hoặc số dòng set của bài (kể cả set chưa tích) khác số set dự kiến, hoặc thời gian nghỉ sửa trong buổi khác thời gian nghỉ của bài trong routine. Bỏ qua bài hay set (để đó không tích) và đổi thứ tự bài không tính là lệch. Cập nhật: số set dự kiến theo số dòng set, thời gian nghỉ theo giá trị đã sửa trong buổi (không sửa thì giữ của routine), bài bỏ qua giữ nguyên, bài bị xóa khỏi buổi bị bỏ, giữ thứ tự routine, bài mới thêm vào cuối với thời gian nghỉ đã sửa (không sửa thì để trống). Điều kiện lệch tính trước khi set chưa tích bị xóa mềm lúc lưu. Routine đã xóa thì không hỏi. (Sửa 2026-12-16; thời gian nghỉ tính là lệch từ 2026-12-17.)
- "Lưu thành routine mới" ở màn kết thúc buổi và màn chi tiết buổi. Buổi trống được gắn vào routine mới để lần đầu tập routine có cột "Lần trước".
- Sửa buổi đã lưu dùng lại màn đang tập, không đồng hồ và không thông báo; giờ bắt đầu và kết thúc giữ nguyên. Sửa buổi cũ không hỏi cập nhật routine.
- Xóa routine và xóa buổi là xóa mềm, có hỏi xác nhận. Buổi cũ giữ liên kết tới routine đã xóa.
- Lịch tháng đánh dấu ngày bắt đầu buổi (buổi qua nửa đêm tính ngày bắt đầu).

**Thư viện bài tập: quy tắc chi tiết (chốt 2026-12-15)**

- Lọc nhóm cơ và dụng cụ, mỗi bộ lọc chọn một giá trị, có "Tất cả". Tìm tên không phân biệt hoa thường, khớp một phần. Bài đã ẩn nằm trong mục "Đã ẩn" cuối danh sách để bật lại.
- Bài tự tạo đã có set thì khóa loại bài và số quả tạ (đổi sẽ làm sai khối lượng cũ); các trường khác sửa tự do. Xóa bài tự tạo là xóa mềm: biến khỏi thư viện, lịch sử vẫn hiện tên.
- Bài có sẵn chỉ ẩn được, không xóa.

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
  - Biểu đồ mạng nhện (lưới lục giác) số set theo 6 nhóm: Lưng (lưng xô, lưng dưới, cầu vai), Chân (đùi, mông, bắp chân), Ngực, Vai, Tay (tay trước, tay sau, cẳng tay), Core (bụng).
  - Danh sách bài đã tập kèm số set và hình nhóm cơ của từng bài; chạm một bài thì bản đồ lớn chỉ tô nhóm cơ của bài đó.
- Cách tính điểm nhóm cơ: mỗi set đã hoàn thành (không tính khởi động) cho cơ chính 1 điểm, cơ phụ 0,5 điểm. Biểu đồ mạng nhện tính mỗi set một lần cho mỗi nhóm: 1 nếu cơ chính thuộc nhóm, 0,5 nếu chỉ cơ phụ thuộc nhóm. Độ đậm = điểm so với nhóm cơ cao nhất trong kỳ, chia 4 mức đều, làm tròn lên.

**Thống kê, kỷ lục, công cụ tính đĩa: quy tắc chi tiết (chốt 2026-12-16)**

- Kỷ lục theo loại bài: tạ và máy có tạ nặng nhất, 1RM Epley (kg × (1 + lần/30), set 1 lần thì bằng kg), khối lượng lớn nhất một set; trọng lượng cơ thể có số lần nhiều nhất và +kg nặng nhất; bài thời gian có thời gian dài nhất; cardio có quãng đường xa nhất và thời gian dài nhất. Set khởi động không tính; set drop và thất bại có tính.
- Kỷ lục tính từ bảng set; sửa, xóa buổi cũ thì kỷ lục tự đúng (từ `v0.15` có bảng phụ `workout_bests` để tính nhanh, không sao lưu).
- Huy hiệu hiện ngay khi tích set, xét mọi kỷ lục của loại bài: phải vượt hẳn kỷ lục các buổi đã lưu và các set trước trong buổi; set sau vượt thì huy hiệu chuyển sang set sau; nhiều kỷ lục cùng set gộp một dòng. Lần đầu tập bài thì không có huy hiệu. Màn kết thúc liệt kê kỷ lục mới theo bài. Màn chi tiết buổi đã tập hiện huy hiệu dưới từng set, so với các buổi bắt đầu trước buổi đó; thẻ ở Lịch sử ghi số kỷ lục của buổi (Sửa 2026-12-16).
- Màn chi tiết bài có ba thẻ Biểu đồ, Kỷ lục, Lịch sử. Biểu đồ mỗi buổi một cột (set tốt nhất của buổi), chip chỉ số theo kỷ lục của loại bài (một chỉ số thì ẩn chip), khoảng 3 tháng (mặc định), 1 năm, tất cả, có chênh lệch so với buổi trước. Kỷ lục ghi kèm set lập kỷ lục.
- Công cụ tính đĩa mở từ bàn phím khi nhập kg bài barbell; đòn 20 kg, đĩa cố định 25/20/15/10/5/2,5/1,25 kg, tính tham lam không giới hạn số đĩa (chỉnh bộ đĩa và vẽ hình từ `v0.10`, phần lẻ thành "Thiếu x kg"); hiện số đĩa mỗi bên, "Chỉ đòn", "Nhẹ hơn đòn" hoặc phần lẻ.
- Màn Hồ sơ ở bản sau (`v0.5.x`): tab Cài đặt thành Hồ sơ, Cài đặt mở bằng bánh răng; tuần tính từ thứ Hai, biểu đồ tuần 6 tuần gần nhất, cột cuối là tuần đang dở.
- Kỳ "7 ngày" và "4 tuần" tính lùi 7 và 28 ngày từ lúc mở màn; "Buổi gần nhất" là buổi đã lưu mới nhất. Bài đã tập xếp theo số set giảm dần; chạm lại bài đang chọn thì bỏ chọn. Biểu đồ mạng nhện vẽ bằng react-native-svg, thứ tự đỉnh Lưng, Ngực, Core, Vai, Tay, Chân, ghi số set dưới tên nhóm (Sửa 2026-12-16: thay biểu đồ quạt). Dòng "Sao lưu gần nhất" ẩn đến giai đoạn 5 (chốt 2026-12-16).
- Cài đặt ở `v0.5.x`: khối lượng đòn barbell (mặc định 20 kg, dùng cho công cụ tính đĩa), thời gian nghỉ mặc định (90 giây), mở màn cấp quyền thông báo. Đăng nhập Google và sao lưu ở giai đoạn 5.

## Sao lưu cloud

App sao lưu toàn bộ dữ liệu vào thư mục "Lite backups" trên Google Drive của anh (Sửa 2026-12-16: thay appDataFolder để Claude đọc được dữ liệu tập qua kết nối Google Drive); không có server riêng, không phát sinh chi phí. Mục đích là sao lưu và khôi phục khi mất hoặc đổi máy, không phải đồng bộ nhiều thiết bị.

- Đăng nhập Google một lần trong Cài đặt.
- Tự sao lưu sau mỗi buổi tập kết thúc và một lần mỗi ngày nếu có thay đổi; giữ 10 bản gần nhất.
- Nút "Sao lưu ngay" và "Khôi phục từ bản sao lưu". Khôi phục thay toàn bộ dữ liệu trên máy, có hỏi xác nhận.
- Nút xuất file JSON ra máy để dự phòng; nhập lại từ file JSON.
- Mất mạng thì bỏ qua, thử lại lần sau; hiển thị thời điểm sao lưu thành công gần nhất.

Giai đoạn 5 tách hai bản (chốt 2026-12-16): `v0.6` xuất/nhập file JSON trên máy, `v0.7` Google Drive. Quy tắc của bản sao, dùng chung cho cả hai:

- File JSON `{ app: "lite", format: 1, schema, exportedAt, tables }` chứa mọi dòng của 7 bảng, kể cả dòng đã xóa mềm và bài có sẵn. `schema` là số migration của app lúc xuất.
- Xuất: chọn thư mục mỗi lần (không nhớ thư mục), lưu `lite-YYYY-MM-DD-HHmm.json` theo giờ trên máy. Luôn cho xuất, kể cả khi đang tập.
- Nhập: chặn khi đang có buổi tập dở ("Kết thúc hoặc hủy buổi đang tập trước"). Chỉ kiểm tra khung file (đúng `app`, `format`, đủ 7 bảng dạng mảng); file từ bản app mới hơn (schema lớn hơn) thì từ chối, bảo cập nhật app; file cũ hơn thì nhận, cột thiếu lấy mặc định, rồi chạy lại phần chèn bài có sẵn.
- Hộp xác nhận ghi ngày xuất, số buổi đã lưu và số routine (không tính dòng đã xóa và buổi đang tập), nút "Khôi phục" màu đỏ.
- Khôi phục xóa hết rồi chèn lại trong một transaction; lỗi ở dòng nào thì dữ liệu trên máy giữ nguyên. Buổi tập dở có trong bản sao (bản làm lúc đang tập) bị hủy như nút "Hủy buổi tập" (Sửa 2026-12-17).
- Trước khi thay, app lưu dữ liệu hiện tại vào bộ nhớ riêng (chỉ một bản). Cài đặt có dòng "Khôi phục dữ liệu trước lần nhập gần nhất", chỉ hiện khi có bản này, đi qua cùng hộp xác nhận.
- Cài đặt có mục "Dữ liệu" gồm "Xuất file JSON", "Nhập từ file JSON" và dòng ở trên. Xuất file tay không tính là sao lưu; dòng "Sao lưu gần nhất" ở Hồ sơ vẫn ẩn đến `v0.7`.
- Khóa settings thuộc về máy (`googleEmail`, `driveBackupAt`, `driveBackupHash`) không xuất và giữ nguyên khi khôi phục.

Quy tắc `v0.7` (chốt 2026-12-16):

- Đăng nhập bằng `@react-native-google-signin/google-signin` (phần miễn phí), quyền `drive.file`; app gọi Drive API v3 bằng fetch. Mọi chỗ chạm thư viện đăng nhập nằm trong `src/workout/google.ts` để dễ đổi nếu Google gỡ Google Sign-In cũ. Cách tạo OAuth client: [google-oauth.md](google-oauth.md).
- File trên Drive giống file xuất tay (`lite-YYYY-MM-DD-HHmm.json`), trong thư mục "Lite backups"; app tìm lại thư mục mỗi lần nên anh xóa hay đổi chỗ thư mục thì app tạo thư mục mới.
- Tự sao lưu sau khi lưu buổi tập, và khi mở hoặc quay lại app nếu bản gần nhất cũ hơn 24 giờ. Chỉ tải lên khi đã đăng nhập, máy có ít nhất một buổi đã lưu, và mã băm SHA-256 của dữ liệu khác lần tải lên trước. Không dùng việc chạy nền của Android. Lỗi (mất mạng...) thì bỏ qua, lần sau thử lại.
- "Sao lưu ngay" luôn tải lên và báo kết quả hoặc lỗi. Sau mỗi lần tải lên xóa bản cũ, giữ 10 bản mới nhất.
- "Khôi phục từ bản sao lưu" hiện danh sách bản trên Drive theo giờ; chọn một bản thì tải về rồi đi qua cùng hộp xác nhận, chặn khi đang tập dở và bản an toàn như nhập file.
- Màn xin quyền của Google để trống ô quyền Drive. Đăng nhập mà không tick thì app xin lại một lần; vẫn thiếu thì đăng xuất và báo cần tick ô đó (`v0.7.1`).
- Đăng nhập trên máy chưa có buổi tập nào mà Drive đã có bản sao lưu thì hỏi khôi phục bản mới nhất.
- Cài đặt có mục "Sao lưu Google Drive": dòng tài khoản (đăng nhập, hoặc email và chạm để đăng xuất), "Sao lưu ngay" kèm "Gần nhất: HH:MM d/M", "Khôi phục từ bản sao lưu". Hồ sơ hiện "Sao lưu gần nhất" hoặc "Chưa sao lưu lên Google Drive".

## Thứ tự triển khai

Mỗi giai đoạn kết thúc bằng một bản APK cài được để anh dùng thử trên máy.

1. Nền móng: tạo repo, dựng Expo + SQLite + Drizzle, schema và dữ liệu bài tập có sẵn, GitHub Actions build APK ký sẵn.
2. Thư viện bài tập và ghi buổi tập, gồm yêu cầu chạy nền, đồng hồ nghỉ, cột "Lần trước". Chỉ buổi trống (routine ở giai đoạn 3). Màn chi tiết bài chỉ có danh sách các lần tập. Tóm tắt: tên, thời lượng, tổng khối lượng, số set, ghi chú, lưu hoặc hủy; lưu xong về tab Tập. Huy hiệu kỷ lục, công cụ tính đĩa, kỷ lục và biểu đồ ở màn chi tiết bài để sang giai đoạn 4, dù bản thiết kế đã vẽ.
3. Routine và lịch sử. Thêm module Android nhỏ để thông báo thường trực đếm ngược giờ nghỉ (chronometer) như bản thiết kế, thay cho dòng "nghỉ tới HH:MM:SS" ở giai đoạn 2.
4. Thống kê, kỷ lục, công cụ tính đĩa.
5. Sao lưu Google Drive và xuất nhập JSON (cần anh tạo OAuth client theo hướng dẫn).

6. Sau MVP, mỗi việc một bản có APK thử trên máy (chốt 2026-12-17): `v0.8` RPE, `v0.9` nút trên thông báo, `v0.10` bộ đĩa và hình đòn đĩa, `v0.11` kéo thả, `v0.12` chỉ số cơ thể và ảnh tiến độ, `v0.13` free-exercise-db, `v0.14` widget, `v0.15` hiệu năng. Quy tắc ở mục dưới.

## Sau MVP: quy tắc chi tiết (chốt 2026-12-17)

**`v0.8` RPE**

- Thang RPE 6–10, bước 0,5; không bắt buộc. Thêm cột `rpe` (số thực, null là chưa nhập) vào bảng `sets`.
- Chạm số thứ tự set mở sheet "Set N" (trước là "Loại set"): loại set như cũ, thêm một dòng nút 6, 6,5 … 10 và "Xóa". Nhập được cả khi set chưa tích.
- Set có RPE hiện "3 @8" ở ô số thứ tự; cột "Lần trước" hiện "80 × 5 @8"; chi tiết buổi cũng hiện. RPE không dùng cho kỷ lục, khối lượng hay cập nhật routine, không điền sẵn khi bắt đầu từ routine.
- Mọi loại bài đều nhập được RPE; "Lần trước" chỉ thêm " @8" khi set có RPE. Ô số thứ tự hiện hai dòng: ký hiệu set như cũ, dưới là "@8,5" chữ nhỏ màu mờ (dấu phẩy thập phân). Tiêu đề sheet lấy đúng ký hiệu đang hiện ("Set W", "Set 3"). Chạm nút RPE hoặc "Xóa" thì đóng sheet như khi chọn loại set. Chạm "Lần trước" để điền không chép RPE. "Chi tiết buổi" gồm màn chi tiết buổi ở Lịch sử và danh sách các lần tập ở màn chi tiết bài, cùng dạng "80 × 5 @8".

**`v0.9` Nút trên thông báo thường trực**

- Đang nghỉ: "−15 giây", "+15 giây", "Bỏ qua". −15 làm đúng như nút −15 trên thanh nghỉ trong app. Rút ngắn tới hết nghỉ hoặc bấm "Bỏ qua" thì kết thúc nghỉ, không báo "Hết giờ nghỉ" và không rung.
- Đang tập (không nghỉ): "Xong set". Set được tích: set chưa xong đầu tiên của bài có set được tích gần nhất; bài đó hết set chưa xong thì sang bài kế tiếp theo thứ tự có set chưa xong; buổi chưa tích set nào thì bắt đầu từ bài đầu. Không còn set chưa xong thì ẩn nút. Thông báo ghi trước set sẽ tích, ví dụ "Tiếp: Bench Press (Barbell), set 3, 80 kg × 5".
- Set đủ số (theo loại bài: kg và số lần; số lần; thời gian; quãng đường hoặc thời gian) thì nút tích set và bắt đầu nghỉ như khi tích trong app. Chưa đủ số thì nút ghi "Mở set" và mở app tới đúng set đó.
- Các nút chạy được ngay trên màn hình khóa, không cần mở khóa (trừ "Mở set", Android bắt mở khóa).
- App đã bị đóng thì nút ghi thẳng vào SQLite bằng module Kotlin. App đang chạy (kể cả ở nền) thì Kotlin chỉ kiểm tra nút hợp lệ rồi gửi sự kiện `onAction` để JS ghi bằng expo-sqlite như nút trong app: không bao giờ để SQLite của Android và expo-sqlite cùng mở file trong một tiến trình, vì làm hỏng khóa file WAL và có thể hỏng dữ liệu (sqlite.org/howtocorrupt.html, mục 2.2.3). Báo "Hết giờ nghỉ" (rung, kênh `rest`) chuyển từ expo-notifications sang Kotlin để nút đổi được giờ báo khi không có JS. Màn đang tập đọc lại buổi từ SQLite khi quay lại app. Huy hiệu kỷ lục của set tích từ thông báo không hiện lúc đó; màn kết thúc vẫn liệt kê kỷ lục mới.
- Chốt thêm: JS tính sẵn chuỗi set sẽ được tích nếu chỉ bấm từ thông báo (set, số sẽ ghi, giây nghỉ) và gửi cho Kotlin; Kotlin chỉ ghi bước đầu chuỗi rồi sang bước sau, JS tính lại mỗi khi buổi đổi. Dòng "Tiếp: …" hiện cả lúc đang nghỉ, ghi ký hiệu set như cột Set ("set K", "set 3") và số như cột "Lần trước" nhưng có "kg" ("80 kg × 5", "BW × 10", "60 giây", "1,2 km, 5:30"), không ghi RPE; set chưa đủ số chỉ ghi tên bài và set. Hết set chưa xong thì ghi "Đã xong mọi set". Hết giờ nghỉ khi đang ở màn đang tập thì chỉ kêu, ở màn khác hoặc app ở nền thì hiện thông báo và rung (như trước). Bấm nút khi app đang mở thì màn đang tập đọc lại buổi ngay.

**`v0.10` Bộ đĩa và hình đòn đĩa**

- Cài đặt có mục "Bộ đĩa": mỗi cỡ 25, 20, 15, 10, 5, 2,5, 1,25 và 0,5 kg một ô số cặp đĩa. Mặc định 4 cặp mỗi cỡ, riêng 0,5 kg là 0 (tắt). Lưu trong `settings`.
- Công cụ tính đĩa chỉ dùng số đĩa đang có (vẫn tính tham lam từ đĩa nặng). Không ghép được đúng mức tạ thì dùng mức gần nhất bên dưới và ghi "Thiếu x kg".
- Hình vẽ bằng react-native-svg thay dòng chữ: một bên đòn, đĩa tô màu chuẩn thi đấu (25 đỏ, 20 xanh dương, 15 vàng, 10 xanh lá, 5 trắng, 2,5 đỏ, 1,25 và 0,5 xám; sửa 2026-12-19 theo bản thiết kế), ghi số kg trên mỗi đĩa; giữ dòng "Chỉ đòn", "Nhẹ hơn đòn".
- Chốt thêm (2026-12-19): bố cục theo bản thiết kế, bên trái chữ "Mỗi bên, đòn 20 kg" và dòng "Thiếu x kg" (nếu có), bên phải hình cao 76 px; bỏ dòng liệt kê đĩa. "Thiếu" thay cho "lẻ" cũ, x là tổng hai bên. Nhiều đĩa không vừa chỗ thì thu hẹp đĩa, đĩa hẹp dưới 12 px không ghi số; hình có nhãn cho trình đọc màn hình liệt kê đĩa. "Nhẹ hơn đòn" không vẽ hình. Mục "Bộ đĩa" là một dòng ở nhóm Tập luyện, mở bảng trượt mỗi cỡ một dòng −/+ từ 0 (Tắt) đến 10 cặp và nút Lưu. Lưu một khóa `plates` dạng JSON (`{"25":4,…,"0.5":0}`), giá trị hỏng thì dùng mặc định; khóa đi theo bản sao lưu.
- Sửa sau `v0.12.0` (2026-12-20): hàng đòn đĩa trên bàn phím số cao cố định, có từ lúc mở ô kg của bài barbell; ô chưa có số thì hàng ghi "Nhập tổng kg để xem cách xếp đĩa". Bàn phím không đổi cao khi gõ và cuộn ô đang nhập lên trên cả hàng này.

**`v0.11` Kéo thả**

- Thay nút lên/xuống bằng kéo thả ở màn Sắp xếp bài trong buổi, danh sách routine ở tab Tập và bài trong màn sửa routine: giữ nút ≡ ở mép phải rồi kéo, rung nhẹ khi nhấc lên và khi thả. Bỏ hẳn nút lên/xuống. Buổi đang tập vẫn sắp xếp qua màn Sắp xếp riêng.
- Thêm `react-native-gesture-handler` và `react-native-reanimated`; ba chỗ dùng chung một danh sách kéo thả.
- Chốt thêm (2026-12-20): giữ nút ≡ khoảng 0,2 giây thì nhấc hàng lên, các hàng khác dịch chừa chỗ, thả thì ghi thứ tự mới một lần. Nút ≡ ở mép phải: màn Sắp xếp và sửa routine đặt sau nút ×, thẻ routine đặt sau nút ⋮; menu ⋮ của routine bỏ "Chuyển lên", "Chuyển xuống". Trình đọc màn hình có thao tác "Chuyển lên", "Chuyển xuống" trên nút ≡. Chưa tự cuộn khi kéo tới mép màn hình.

**`v0.12` Chỉ số cơ thể và ảnh tiến độ**

- Bảng mới `measurements`: ngày (mặc định hôm nay, sửa được), cân nặng (kg), % mỡ, vòng eo, ngực, bắp tay, đùi, hông, cổ (cm). Mọi ô không bắt buộc, nhưng mỗi lần ghi cần ít nhất một ô hoặc một ảnh. Bắp tay và đùi đo một bên.
- Hồ sơ có thẻ "Chỉ số cơ thể": cân nặng gần nhất và biểu đồ nhỏ. Chạm vào mở màn riêng: chọn chỉ số để xem biểu đồ, danh sách các lần ghi, sửa, xóa mềm, "Ghi mới".
- Cân nặng không dùng để tính khối lượng bài trọng lượng cơ thể.
- Ảnh tiến độ gắn vào lần ghi, tối đa 3 ảnh: trước, nghiêng, sau. Chụp hoặc chọn từ máy (`expo-image-picker`), nén về cạnh dài khoảng 1080 px, lưu trong bộ nhớ riêng của app (không hiện trong thư viện ảnh). Bảng mới cho ảnh: lần ghi, góc, tên file. Màn so sánh: chọn hai lần ghi, ảnh cùng góc đặt cạnh nhau.
- Sao lưu: file JSON chứa thêm hai bảng mới. Ảnh tải lên thư mục con "Lite backups/photos", mỗi ảnh một lần, không tính vào quy tắc giữ 10 bản; ảnh bị xóa trên máy thì xóa trên Drive ở lần sao lưu sau. Khôi phục từ Drive tải hết ảnh về, có thanh tiến độ. Xuất file tay chỉ có JSON, không kèm ảnh.
- Nhập bản sao: kiểm khung file theo các bảng có ở schema lúc xuất (bản cũ không có hai bảng mới thì coi là rỗng), thay quy tắc "đủ 7 bảng".
- Chốt thêm (2026-12-20): thẻ ở Hồ sơ nằm sau biểu đồ tuần, ghi cân nặng gần nhất kèm ngày và đường nhỏ cân nặng 3 tháng; chưa ghi lần nào thì chạm mở thẳng màn ghi mới. Màn `/measurements`: chip các chỉ số có số liệu, biểu đồ đường (trục dọc từ nhỏ nhất đến lớn nhất), số lần gần nhất và chênh lệch so với lần trước, chip 3 tháng / 1 năm / Tất cả, nút "So sánh ảnh" khi có từ 2 lần ghi có ảnh, danh sách lần ghi mới nhất trước. Màn `/measurement-edit` cả màn hình, chỉ ghi khi bấm Lưu, rời màn khi chưa lưu thì hỏi bỏ thay đổi; ngày chọn bằng hộp chọn ngày của Android (`@react-native-community/datetimepicker`), không chọn ngày tương lai; ngày lưu dạng `YYYY-MM-DD`, một ngày ghi được nhiều lần. Ô số dùng bàn phím hệ thống, nhận dấu phẩy và dấu chấm, làm tròn 1 chữ số thập phân; số ≤ 0, từ 1000 (% mỡ từ 100) thì viền đỏ, không lưu được. Ảnh ở `photos/<uuid>.jpg`, JPEG 0,8 (`expo-image-manipulator`); xóa ảnh hoặc lần ghi thì xóa mềm dòng và xóa file trên máy ngay. Đồng bộ Drive: ảnh tải lên trước JSON (tải lên kiểu resumable); chỉ xóa ảnh trên Drive khi dòng ảnh không còn sống, không xóa vì máy thiếu file. Ảnh có dòng mà không có file thì hiện ô xám "Ảnh chưa có trên máy". Khôi phục từ Drive lỗi giữa chừng thì báo và cho "Thử lại", chỉ tải ảnh còn thiếu. Màn so sánh: thanh chọn góc, mặc định lần có ảnh cũ nhất bên trái và mới nhất bên phải, chạm ngày để đổi lần, dưới ảnh ghi cân nặng nếu có.

**`v0.13` Bộ dữ liệu free-exercise-db**

- Lấy từ github.com/yuhonas/free-exercise-db, cố định commit `1970b4a8326c2e2f65d289aca7f9b7420fddf48e`. Dữ liệu theo Unlicense. Hình không chắc là miễn bản quyền; chấp nhận vì app chỉ dùng cá nhân, phải ghi nguồn ở màn có hình, xem lại nếu chia sẻ app.
- Nhập mọi bài trừ loại giãn cơ (`stretching`). Bài trùng với bài có sẵn thì ghép: giữ tên và dữ liệu của bài có sẵn, thêm hình và hướng dẫn. Danh sách ghép soạn tay, anh duyệt trước khi code. Bài còn lại thêm với `source: 'import'`, `externalId` là mã bài gốc, hiện chung trong thư viện, ẩn được, sửa được nhóm cơ và số quả.
- Quy đổi: nhóm cơ gốc sang danh mục của app ("lats" và "middle back" thành Lưng xô...); dụng cụ "body only" thành Không dụng cụ, "e-z curl bar" thành EZ bar, bóng, con lăn, medicine ball thành Khác; dumbbell mặc định 2 quả, tên có "One Arm", "Single" hoặc "Alternate" thì 1 quả. Test kiểm mọi giá trị quy đổi đều hợp lệ.
- Đóng gói cả hai hình gốc mỗi bài vào APK (khoảng +90 MB). Màn chi tiết bài hiện hình tư thế đầu và cuối đổi qua lại; thư viện có hình nhỏ khoảng 40 px đầu mỗi dòng (bài không có hình thì hiện hình nhóm cơ chính).
- Hướng dẫn hiện trong mục gập lại được ở màn chi tiết bài: bản tiếng Việt nếu có, kèm nút "Xem bản gốc"; chưa dịch thì hiện tiếng Anh. Bản dịch là file riêng `src/db/freeExerciseVi.json` dạng `{ "<mã bài gốc>": ["Bước 1", ...] }`, làm ở phiên riêng: câu mệnh lệnh ngắn, xưng "bạn" khi cần, giữ số bước như bản gốc; giữ tiếng Anh tên bài, tên dụng cụ và "set"; "rep" thành "lần", tên cơ theo nhãn trong app.
- Chốt thêm (2026-12-20): danh sách ghép và loại bài đã duyệt ở [v0.13-ghep-bai.md](v0.13-ghep-bai.md): 120 bài có sẵn ghép một-một với bài nguồn cùng động tác và dụng cụ, 644 bài nhập. Bài ghép nối với bài nguồn bằng bảng trong code (không ghi DB, khôi phục bản sao cũ vẫn có hình); bài nhập có ID UUID cố định sinh sẵn theo mã bài gốc, chèn bằng `seed()` như bài có sẵn và đi theo bản sao lưu như dòng thường.
- Quy đổi chi tiết: `neck` thành Cầu vai; cơ phụ trùng cơ chính sau quy đổi thì bỏ. Dụng cụ xét tên trước: có "Smith" thành Smith machine, "Trap Bar" thành Trap bar, "EZ" thành EZ bar, dụng cụ `other` mà tên có "Plate" thành Đĩa tạ. Kettlebell mặc định 1 quả, tên có "Double" hoặc "Two" thì 2. Loại bài: nhóm `cardio` thành Cardio; `body only`, hoặc `plyometrics` có dụng cụ `other`, thành Trọng lượng cơ thể; còn lại Tạ và số lần; trừ hai danh sách sửa tay (Thời gian, Trọng lượng cơ thể) trong file ghép. Tên bài giữ nguyên như nguồn.
- Hình thu về cạnh dài khoảng 600 px, JPEG 75 (1500 hình, 45 MB thay cho 90 MB hình gốc) bằng script một lần, lưu ở `assets/free-exercise-db/`. Màn chi tiết: hai hình tự đổi mỗi giây, chạm thì dừng ở hình đang hiện, chạm lại thì chạy tiếp, mở lại màn thì tự chạy; trình đọc màn hình có nhãn. Hình nhỏ 40 px ở cả thư viện và màn Thêm bài; bài không có hình (bài có sẵn chưa ghép, bài tự tạo, 14 bài nguồn) hiện một mặt hình nhóm cơ (trước hoặc sau) tô nhóm cơ chính, cardio và toàn thân hiện mặt trước không tô. Ghi nguồn "Hình và hướng dẫn: free-exercise-db" cuối màn chi tiết (bài có hình) và cuối danh sách thư viện. Bài không có hướng dẫn thì không hiện mục hướng dẫn.
- Bài nhập có nút "Sửa" mở form hiện có: tên, dụng cụ, loại bài khóa; sửa được nhóm cơ chính, phụ, số quả (dumbbell, kettlebell) và nghỉ mặc định. Không xóa được (seed sẽ chèn lại), chỉ ẩn. Bài có sẵn vẫn không sửa được.

**`v0.14` Widget**

- Widget 4×1 viết bằng Kotlin (RemoteViews), theo phương án A của bản thiết kế [Widget tuần này](https://claude.ai/artifact/RHUC7u1MYmWtyqKJSCCACV): bên trái số buổi tuần này, "buổi tuần này" và "Chuỗi N tuần" (màu vàng, ẩn khi bằng 0); bên phải 7 ô T2–CN, ngày có tập tô xanh có dấu tích, ngày đã qua không tập tô xám, ngày chưa tới chỉ có viền, hôm nay có viền trắng. Nền tối như app.
- Tuần tính từ thứ Hai như Hồ sơ. Chuỗi là số tuần liên tiếp có ít nhất một buổi đã lưu, tính cả tuần này nếu đã tập, tuần này chưa tập thì tính từ tuần trước. Cập nhật khi lưu, sửa, xóa buổi, khi khôi phục bản sao và khi sang ngày mới. Chạm mở app ở tab Tập.
- Chốt thêm (2026-12-20): module Kotlin riêng `modules/week-widget`, tên trong danh sách widget "Tuần này", kéo rộng ngang được. JS gửi số buổi đã lưu theo ngày (`{"YYYY-MM-DD": n}`, ngày của giờ bắt đầu, giờ máy) khi mở app và mỗi khi bảng `workouts` đổi (gom các thay đổi trong 0,5 giây), nên lưu, sửa, xóa buổi và khôi phục bản sao đều tới widget; Kotlin lưu vào SharedPreferences và tự tính tuần, chuỗi lúc vẽ. Sang ngày mới: báo thức không chính xác lúc 0:00:01 (máy đang ngủ thì vẽ khi màn hình sáng lại) và khi đổi giờ, múi giờ. Số lớn là số buổi (hai buổi một ngày tính 2). Hôm nay chưa tập vẽ như ngày chưa tới, có viền trắng. Chạm mở `lite:///`. Widget đặt lên trước khi mở bản app có widget thì hiện 0 tới lần mở app đầu tiên.

**`v0.15` Hiệu năng**

- Viết test tạo 3000 buổi giả để đo Lịch sử và kỷ lục; chỉ sửa khi chậm thật. Nếu sửa: Lịch sử tải từng 30 buổi khi cuộn, lịch tháng chỉ hỏi ngày của tháng đang xem; kỷ lục lưu vào bảng phụ không sao lưu, sửa buổi cũ thì tính lại từ buổi đó trở đi.
- Kết quả đo (2026-12-23, 3000 buổi, 72.000 set, trên máy tính, điện thoại chậm hơn nhiều lần): Lịch sử 4400 ms, Hồ sơ 800 ms, mỗi lần ghi ở màn đang tập khoảng 150 ms; hai tab này còn chạy lại sau mỗi lần ghi khi đang tập. Đều chậm thật nên đã sửa. Sau khi sửa: trang đầu Lịch sử khoảng 70 ms, Hồ sơ 7 ms, màn đang tập khoảng 25 ms; lần mở đầu sau khi khôi phục 3000 buổi mất khoảng 2,3 giây để tính lại bảng phụ. Trên máy ảo với APK `v0.15.0`: khôi phục 3000 buổi khoảng 23 giây, lần mở Lịch sử đầu tiên sau đó khoảng 10 giây (một lần), các lần sau dưới 2 giây.
- Cách làm: bảng `workout_bests` lưu giá trị tốt nhất theo từng chỉ số của mỗi bài trong mỗi buổi đã lưu, số kỷ lục tính bằng cách so với các buổi trước lúc đọc. Vì vậy sửa buổi cũ chỉ phải tính lại đúng buổi đó, các buổi sau tự đúng. Trigger SQLite xóa dòng của buổi khi set, bài hoặc buổi đổi; app tính lại khi cần.
- Làm thêm ngoài dự kiến vì đo thấy chậm: chỉ mục cho `sets`, `workout_exercises`, `workouts`; "Lần trước" chỉ nạp lần tập gần nhất; Hồ sơ chỉ nạp 43 ngày gần nhất và buổi gần nhất; Lịch sử và Hồ sơ không chạy lại khi tab không hiện, quay lại mới cập nhật.

## Để sau nữa

- Superset, đơn vị lb, xuất CSV.
- Đồng bộ nhiều thiết bị hoặc trang web (Supabase), nếu có nhu cầu.
