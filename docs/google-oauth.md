# Tạo OAuth client cho sao lưu Google Drive

Làm một lần. Xong thì gửi **Client ID của client Web** (bước 6) để đưa vào code. Client ID không phải bí mật; khóa ký APK mới là thứ bảo vệ.

Thông tin cần dùng:

- Package: `com.dunn.lite`
- SHA-1 khóa ký release (đọc từ APK `v0.6.0`, chứng chỉ `CN=Lite`):
  `02:5B:F1:68:F4:4B:6B:E5:33:6A:B0:A9:59:1A:F4:FB:C2:DE:74:14`
- Quyền: `https://www.googleapis.com/auth/drive.file` (chỉ thấy file do app tạo, không cần Google duyệt)

Nếu sau này đổi khóa ký thì SHA-1 đổi và phải sửa client Android; giữ cố định khóa trong `D:\dev\lite-keys`.

## 1. Tạo project

1. Mở https://console.cloud.google.com/ và đăng nhập bằng tài khoản Google sẽ dùng để sao lưu.
2. Ô chọn project ở thanh trên → **New project** → tên `Lite` → **Create**. Chọn project vừa tạo.

## 2. Bật Google Drive API

1. Menu ☰ → **APIs & Services** → **Library**.
2. Tìm `Google Drive API` → **Enable**.

## 3. Màn đồng ý (Google Auth Platform)

1. Menu ☰ → **Google Auth Platform** (hoặc **APIs & Services → OAuth consent screen**) → **Get started**.
2. **App information**: tên `Lite`, email hỗ trợ là email của anh → Next.
3. **Audience**: chọn **External** → Next.
4. **Contact information**: email của anh → Next → đồng ý điều khoản → **Create**.

## 4. Khai báo quyền

1. Trong Google Auth Platform → **Data access** → **Add or remove scopes**.
2. Tìm `drive.file` (`.../auth/drive.file`, "See, edit, create, and delete only the specific Google Drive files you use with this app") → tick → **Update** → **Save**.

## 5. Đưa app sang "In production"

1. Google Auth Platform → **Audience** → **Publish app** → **Confirm**.
   Nếu nút **Publish app** bị mờ kèm dòng "complete your configuration on the Branding page": mở **Branding**, điền các ô bắt buộc còn trống (thường là **User support email** và **Developer contact information**), **Save**, rồi quay lại **Audience**. Nếu Branding đòi link trang chủ hoặc chính sách riêng tư thuộc tên miền của anh mà anh không có, bỏ bước này và dùng cách "Testing" ở dưới.
2. Không cần gửi xác minh. Lần đăng nhập đầu trên điện thoại Google sẽ hiện "Google hasn't verified this app": bấm **Advanced** → **Go to Lite (unsafe)** → cho phép. Chỉ một lần.

Để ở "Testing" cũng được (thêm email của anh vào **Test users**), nhưng có thể phải đăng nhập lại mỗi 7 ngày.

## 6. Tạo hai client

**Client Android** (Google kiểm tra APK đúng khóa ký; ID này không dùng trong code):

1. Google Auth Platform → **Clients** → **Create client**.
2. Application type: **Android**. Name: `Lite Android`.
3. Package name: `com.dunn.lite`.
4. SHA-1: dán `02:5B:F1:68:F4:4B:6B:E5:33:6A:B0:A9:59:1A:F4:FB:C2:DE:74:14`.
5. **Create**.

**Client Web** (app dùng ID này khi xin quyền):

1. **Clients** → **Create client**.
2. Application type: **Web application**. Name: `Lite Web`. Không cần điền URI nào.
3. **Create** → chép **Client ID** dạng `xxxxxxxx.apps.googleusercontent.com` (không cần Client secret).

Gửi Client ID của client Web cho Claude.

## Kiểm tra lại SHA-1 (khi cần)

```powershell
& "D:\dev\Android\Sdk\build-tools\37.0.0\apksigner.bat" verify --print-certs lite-v0.6.0.apk
```

Dòng `certificate SHA-1 digest` phải khớp SHA-1 ở trên (không có dấu `:`).
