# Hướng dẫn Triển khai Bản Chính Thức — Nhà thuốc Đông y Huệ Vương Đường (Đa cửa hàng)

Ứng dụng được thiết kế theo mô hình **Multi-Store (Đa cửa hàng độc lập)**: mỗi tài khoản chủ cửa hàng (`ownerId == uid`) có không gian dữ liệu tách biệt hoàn toàn (`shops/{uid}`, `services`, `supplies`, `transfers`, `expenses`), tự tùy chỉnh tên nhà thuốc, tài khoản VietQR, giao diện và bảo mật 2 lớp đồng bộ qua Email.

---

## 1. Cấu hình Firebase (Bắt buộc cho bản chính thức)
1. Tạo Project trên [Firebase Console](https://console.firebase.google.com/).
2. Bật **Authentication** → **Sign-in method**:
   - Bật **Google**
   - Bật **Email/Password** (để hỗ trợ nút Đăng ký / Đăng nhập bằng Email)
3. Tạo **Firestore Database** và triển khai file bảo mật `firestore.rules` (đã khóa chặt `ownerId == request.auth.uid`, giới hạn 2 thiết bị/cửa hàng, đồng bộ `ownerEmail` & `securityPinHash`).
4. Tạo file `firebase-applet-config.json` tại thư mục gốc theo mẫu `firebase-applet-config.example.json` bằng thông số Firebase Web App của bạn.

---

## 2. Cấu hình Gửi Mã OTP 2 Lớp qua Email (SMTP / Gmail)
Khi triển khai `server.js` (trên Google Cloud Run hoặc VPS/Node), thêm 2 biến môi trường sau để tính năng **Lớp 2: Xác nhận qua Email** gửi mã 6 số trực tiếp về Email đăng nhập của chủ cửa hàng:
- `GMAIL_USER`: Địa chỉ Gmail dùng để gửi thư (VD: `hethong@gmail.com`)
- `GMAIL_APP_PASSWORD`: Mật khẩu ứng dụng 16 ký tự tạo trong Google Account → Bảo mật → Mật khẩu ứng dụng

> Hệ thống kiểm tra `Authorization: Bearer <idToken>` từ Firebase Auth trên máy chủ, đảm bảo mã OTP **chỉ được gửi đến đúng Email đã đăng ký/đăng nhập** của chủ cửa hàng đó.

---

## 3. Lệnh Build & Chạy Bản Chính Thức
```bash
npm install
npm run build
npm start
```
Máy chủ Express (`server.js`) sẽ phục vụ giao diện React đã đóng gói trong `dist/` cùng toàn bộ API `/api/security/*` và Webhook nhận tiền tự động `/api/webhook/bank/:shopId`.
