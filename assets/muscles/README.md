# Hình cơ bắp

`muscles.glb` lấy từ [gymmetry-muscle-model](https://github.com/kalibismail/gymmetry-muscle-model) (tải 2026-12-15), chuyển từ [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) của Gauthier Kervyn, dựa trên BodyParts3D (The Database Center for Life Science).

Giấy phép: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). BodyParts3D gốc: [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/).

Các file PNG là ảnh dựng từ mô hình này (`node scripts/render-muscles.mjs`), cùng giấy phép CC BY-SA 4.0. App phải hiện dòng ghi nguồn ở màn dùng hình.

- `front.png`, `back.png`: ảnh xám nền trong suốt, 400×880.
- `front-<nhóm>.png`, `back-<nhóm>.png`: mặt nạ từng nhóm cơ, màu trắng, độ trong suốt là độ phủ. Tên nhóm trùng khóa trong `src/db/catalog.ts`.
- `front-body.png`, `back-body.png`: bóng người trắng; `front-shade.png`, `back-shade.png`: lớp đen, độ đục bằng phần tối của ảnh xám.
- App tô bằng `tintColor`: body (màu da), các nhóm cơ (màu theo mức), rồi shade phủ trên cùng; kết quả bằng hòa trộn multiply của bản thiết kế.
