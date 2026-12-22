# Tài liệu Chuyển giao Toàn quyền Dự án: Tiệm Nhà Diễm — Gội Đầu Dưỡng Sinh

Tài liệu này đóng gói toàn bộ mã nguồn, quy tắc nghiệp vụ, cấu trúc dữ liệu và tác vụ dự án **Tiệm Nhà Diễm** để tài khoản **Gmail chính / Antigravity mới** có **100% toàn quyền sử dụng, chỉnh sửa và tự triển khai** lên Google Cloud & Firebase riêng mà không phụ thuộc vào bất kỳ tài khoản cũ nào.

---

## 1. Thông tin Tiệm & Tài khoản Ngân hàng
- **Tên tiệm:** Tiệm Nhà Diễm
- **Slogan:** `Thư giãn từ tâm`
- **Ngân hàng VietQR:** Techcombank (`TCB`) — Số TK: `4149393131` — Chủ TK: `HKD HOANG XUAN HUONG`
- **Giao diện chủ đạo:** Hoa mẫu đơn vàng trên nền đỏ son (`#8B1E24` & `#C9933B`), logo `public/logo.jpg` & `src/assets/logo.jpg`.

---

## 2. Toàn bộ Tính năng & Quy tắc Nghiệp vụ đã hoàn thiện
1. **100% Thuần Chuyển Khoản:** Không có tiền mặt, không có lợi nhuận ròng.
2. **Định dạng tiền tệ & Thời gian:** Luôn dùng dấu chấm `.` phân tách hàng nghìn (`120.000₫`); hiển thị đầy đủ ngày tháng năm (`HH:MM • DD/MM/YYYY`).
3. **Biểu đồ Tổng quan:** Biểu đồ 7 ngày với **2 chế độ (Sóng / Cột)**, chạm vào từng ngày để xem chi tiết.
4. **Vật tư & Chi phí:** Bỏ nhà cung cấp; hỗ trợ tải ảnh sản phẩm trực tiếp từ điện thoại/máy tính (tự nén trước khi lưu Firestore).
5. **Chỉnh sửa toàn diện:** Tất cả mục (Dịch vụ, Tiền vào TK, Chi phí, Vật tư, Thông tin tiệm) đều Thêm / Sửa / Xóa được; hộp thoại xác nhận hiện giữa khung hình trong app.
6. **App độc lập trên điện thoại (PWA) & Bảo mật Gmail:**
   - Hỗ trợ cài đặt ra màn hình chính cho **iPhone (Safari)** và **Android (Chrome)**.
   - Tự phát hiện trình duyệt nhúng Zalo/Facebook để hướng dẫn mở sang Safari/Chrome, tránh lỗi trắng trang khi đăng nhập Google.
   - Service Worker (`public/sw.js`) không can thiệp vào luồng Google Auth & API.
7. **Giới hạn 2 thiết bị & Phân quyền Máy chính (iPhone):**
   - Khóa cứng tối đa **2 thiết bị / tài khoản** ở cả `firestore.rules` (`authorizedDevices.size() <= 2`) và giao diện.
   - Tự động ưu tiên **iPhone** làm **Máy chính** (`primaryDeviceId`). Chỉ **Máy chính** mới có quyền **Gỡ máy phụ** hoặc **Chuyển quyền Máy chính**; Máy phụ và thiết bị thứ 3 không thể gỡ Máy chính.
8. **Tự động nhận tiền từ Thông báo Điện thoại (MacroDroid):**
   - Endpoint: `POST /api/webhook/bank/:shopId` kèm header `x-webhook-secret`.
   - Payload MacroDroid: `{"text": "[not_title] [not_text]"}`.
   - Bộ đọc trên `server.js` hỗ trợ mẫu thông báo Techcombank **`+ VND 2,000`**, tự động bóc tách **Số tiền**, **Tên người chuyển** (`CT tu ... toi ...`), **Ngân hàng chuyển** (`MBVCB` → `Vietcombank`, v.v.) và **Mã giao dịch** (`FT...`).

---

## 3. Cấu trúc Mã nguồn trong Gói Đóng gói (`tiem-nha-diem-new-account.zip`)
Gói `.zip` này **sạch hoàn toàn**, đã loại bỏ cấu hình tài khoản cũ (`.firebaserc`, `firebase-applet-config.json`, `node_modules/`, `dist/`):
- `server.js`: Máy chủ Express phục vụ app React + API Webhook `/api/webhook/bank/:shopId` & `/api/webhook/simulate`.
- `firestore.rules`: Luật bảo mật Firestore nghiêm ngặt theo chủ sở hữu (`ownerId == request.auth.uid`) + giới hạn 2 thiết bị.
- `firebase-blueprint.json`: Thiết kế các collection (`shops`, `services`, `transfers`, `expenses`, `supplies`).
- `src/App.jsx`, `src/firebase.js`, `src/data/store.js`, `src/index.css`: Lõi ứng dụng, xác thực Google, phân quyền Máy chính/Máy phụ, PWA.
- `src/components/`: `OverviewTab.jsx`, `PosTab.jsx`, `BankLedgerTab.jsx`, `SuppliesTab.jsx`, `SettingsTab.jsx`.
- `public/`: `manifest.json`, `sw.js`, `logo.jpg`.

---

## 4. Hướng dẫn Tiếp quản Toàn quyền trên Antigravity (Mail chính)
1. Đăng nhập **Antigravity** bằng **Gmail chính của bạn** → mở cuộc trò chuyện mới → kết nối **Google Cloud** bằng chính Gmail đó.
2. Tải tệp **`tiem-nha-diem-new-account.zip`** lên cuộc trò chuyện.
3. Gửi câu lệnh sau cho Antigravity:
   > *"Giải nén gói `tiem-nha-diem-new-account.zip`, đọc tệp `HANDOFF_TIEM_NHA_DIEM.md`, khởi tạo Firebase Web App, Firestore Enterprise và triển khai lên Google Cloud Run bằng tài khoản Google Cloud hiện tại của tôi để tôi toàn quyền quản lý và chỉnh sửa."*
4. Sau khi triển khai xong link mới:
   - Mở link bằng **Safari trên iPhone** → đăng nhập Gmail chính → **Thêm vào màn hình chính** (iPhone sẽ tự làm **Máy chính**).
   - Cập nhật **Link nhận thông báo (URL)** và **Mã bảo mật** mới trong **Cài đặt** vào **MacroDroid** trên máy Android (nếu chuyển sang Cloud Run URL mới).
