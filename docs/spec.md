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
- Thông báo thường trực: tên buổi và đồng hồ chạy từng giây (module native `modules/workout-notification`): đang nghỉ thì "Đang nghỉ" đếm ngược tới giờ hết nghỉ, không nghỉ thì "Đang tập" đếm lên từ giờ bắt đầu; hết nghỉ khi app đã đóng thì tự đổi sang đếm lên. Chạm để mở buổi tập. Các nút thao tác trên thông báo (xong set, ±15 giây, bỏ qua) để sau MVP.
- Quyền Android: lần đầu bắt đầu buổi tập thì xin quyền thông báo và hướng dẫn tắt tối ưu pin cho Lite (điện thoại Samsung: đặt pin "Không hạn chế", không cho vào "Ứng dụng ngủ"). Báo thức đúng giây dùng quyền báo thức chính xác; APK cài ngoài Play nên được khai báo trực tiếp. Bị từ chối thì app vẫn chạy và hiện nhắc "Báo nghỉ có thể trễ" ở màn đang tập, kèm lý do: chưa cho thông báo, hoặc pin chưa "Không hạn chế". Quyền báo thức chính xác (`USE_EXACT_ALARM`) hệ thống cấp sẵn khi cài nên không kiểm; "Ứng dụng ngủ" của Samsung không đọc được.
- Bỏ bài khỏi buổi: chỉ hỏi xác nhận khi bài đã có set xong.
- Kết thúc buổi: các set chưa xong bị bỏ (xóa mềm), bài không còn set nào xong cũng bị bỏ; lưu lại buổi đang sửa cũng vậy. Buổi không có set nào xong thì không cho lưu, chỉ cho hủy. Hủy buổi hỏi xác nhận rồi xóa mềm.

**Routine và lịch sử: quy tắc chi tiết (chốt 2026-12-15)**

- Routine chỉ lưu bài, thứ tự, số set dự kiến (mặc định 3) và thời gian nghỉ riêng; không có reps hay kg mục tiêu. Đổi thứ tự bài và thứ tự routine bằng nút lên/xuống.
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
- Kỷ lục tính khi cần từ bảng set, không lưu bảng riêng; sửa, xóa buổi cũ thì kỷ lục tự đúng.
- Huy hiệu hiện ngay khi tích set, xét mọi kỷ lục của loại bài: phải vượt hẳn kỷ lục các buổi đã lưu và các set trước trong buổi; set sau vượt thì huy hiệu chuyển sang set sau; nhiều kỷ lục cùng set gộp một dòng. Lần đầu tập bài thì không có huy hiệu. Màn kết thúc liệt kê kỷ lục mới theo bài. Màn chi tiết buổi đã tập hiện huy hiệu dưới từng set, so với các buổi bắt đầu trước buổi đó; thẻ ở Lịch sử ghi số kỷ lục của buổi (Sửa 2026-12-16).
- Màn chi tiết bài có ba thẻ Biểu đồ, Kỷ lục, Lịch sử. Biểu đồ mỗi buổi một cột (set tốt nhất của buổi), chip chỉ số theo kỷ lục của loại bài (một chỉ số thì ẩn chip), khoảng 3 tháng (mặc định), 1 năm, tất cả, có chênh lệch so với buổi trước. Kỷ lục ghi kèm set lập kỷ lục.
- Công cụ tính đĩa mở từ bàn phím khi nhập kg bài barbell; đòn 20 kg, đĩa cố định 25/20/15/10/5/2,5/1,25 kg, tính tham lam không giới hạn số đĩa; hiện số đĩa mỗi bên, "Chỉ đòn", "Nhẹ hơn đòn" hoặc phần lẻ.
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

## Để sau MVP

- Nhập bộ dữ liệu bài tập mở (free-exercise-db, có hình ảnh).
- Chỉ số cơ thể, ảnh tiến độ, superset, RPE, đơn vị lb, xuất CSV, widget.
- Đồng bộ nhiều thiết bị hoặc trang web (Supabase), nếu có nhu cầu.
