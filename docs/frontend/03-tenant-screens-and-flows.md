# Phần 1.3 — Màn hình & Luồng nghiệp vụ Khách thuê (Tenant Portal)

Tài liệu chi tiết toàn bộ màn hình thuộc **Cổng thông tin Khách thuê (`TENANT`)**, ưu tiên thiết kế Mobile-First (hiển thị gọn gàng trên điện thoại với Bottom Navigation Bar 4 tab) và tương thích tốt trên Desktop Web.

> **Lưu ý phân quyền & Bảo mật**: Khách thuê chỉ thấy dữ liệu của **chính hợp đồng & phòng của mình** (Backend kiểm tra qua Laravel Policy). Không có màn hình đăng ký tự do cho Khách thuê (FR-1.2).

---

## 1. Đăng nhập & Đổi mật khẩu (`/login`, `/tenant/profile`)

### 1.1. Đăng nhập Khách thuê (`/login`)
- Dùng chung trang `/login` của hệ thống. Khách thuê nhập `Email` hoặc `Số điện thoại` và mật khẩu tạm thời nhận qua Email khi Chủ trọ lập hợp đồng.
- Khung lưu ý bên dưới form: *"Hệ thống không mở đăng ký tự do. Tài khoản và mật khẩu sẽ được gửi tự động qua Email khi Chủ trọ lập hợp đồng phòng."*

### 1.2. Đổi mật khẩu lần đầu / Cá nhân
- Cho phép khách thuê đổi mật khẩu tạm thời sang mật khẩu cá nhân (`POST /api/v1/auth/change-password`).

---

## 2. Tab 1: Hóa đơn & Thanh toán 2 lựa chọn (`/tenant/invoices`)

### 2.1. Danh sách & Chi tiết Hóa đơn (`/tenant/invoices` & `/tenant/invoices/:id`)
- Hiển thị thẻ hóa đơn mới nhất nổi bật đầu trang: Mã hóa đơn (VD: `HD202612K01`), Kỳ tháng, Hạn chót (`due_date`), Trạng thái (`Chưa thanh toán`, `Đã thanh toán`, `Đã hoàn cọc`), Tổng số tiền cần thanh toán đủ 100% (`final_amount` — BR-07).
- **Bảng kê chi tiết khoản thu (`invoice_items`)**:
  - Tiền phòng / Kiot (hiển thị `Giá cố định BR-04`).
  - Điện (`(Số cũ → Số mới) = Số kWh × Đơn giá`) + nút **`Xem ảnh chụp đồng hồ`** (mở Lightbox ảnh đồng hồ do Chủ trọ chụp để đối chiếu minh bạch).
  - Nước (`(Số cũ → Số mới) = Số m³ × Đơn giá`) + nút **`Xem ảnh chụp đồng hồ`**.
  - Các dịch vụ cố định khác (Wifi, Rác theo số người, Gửi xe theo số xe đăng ký).
  - Phí sửa chữa sự cố (nếu có phiếu bảo trì lỗi do khách).
- **Lịch sử hóa đơn các tháng trước**: Danh sách dạng accordion/list để xem lại biên lai cũ hoặc tải PDF.

### 2.2. Luồng Thanh toán 2 Lựa chọn (trên màn hình Chi tiết Hóa đơn `UNPAID`)
- **Lựa chọn 1 — Quét mã VietQR (Gạch nợ tự động 24/7 qua Webhook SePay/PayOS — FR-5.4)**:
  - Hiển thị ảnh mã VietQR động được sinh sẵn với: Ngân hàng, Số tài khoản, Số tiền chính xác `final_amount`, Nội dung chuyển khoản bắt buộc `invoice_code` (kèm nút `Sao chép` từng thông tin và `Tải ảnh mã QR`).
  - Hiển thị đồng hồ đếm ngược phiên chờ (VD: 15 phút) và dòng trạng thái realtime `"Đang chờ hệ thống tự động gạch nợ Webhook..."`.
  - **Cơ chế Polling**: Khi tab VietQR đang mở, Frontend gọi `GET /api/v1/tenant/invoices/{id}/payment-status` mỗi `3–5 giây` (sử dụng `refetchInterval` của TanStack Query).
  - **Khi Webhook khớp thành công (`status === 'PAID'`)**:
    - Tự động chuyển sang **Màn hình Thanh toán thành công**: hiển thị số tiền, `transaction_code` đối soát (VD: `SEPAY-9928174`), thời gian ghi nhận, phương thức, thông báo đã gửi biên lai về email và nút `Tải biên lai PDF`.
  - **Khi quá thời gian chờ / sai nội dung / thiếu tiền**:
    - Hiển thị **Màn hình Thanh toán chưa hoàn tất**: giải thích quy định BR-07 (chuyển đúng 100% và đúng nội dung `invoice_code`), nút `Tạo mã QR mới & Thử lại` hoặc nút chuyển sang `Đã trừ tiền? Gửi ảnh bill cho Chủ trọ`.

- **Lựa chọn 2 — Tiền mặt trực tiếp hoặc Tải ảnh biên lai chuyển khoản (FR-5.3)**:
  - Dành cho khách đóng tiền mặt hoặc chuyển khoản ngoài QR.
  - Dropzone / nút chọn ảnh (`JPG`, `PNG`, tối đa 5MB) tải lên ảnh chụp biên lai chuyển khoản + ô ghi chú tùy chọn.
  - Gọi `POST /api/v1/tenant/invoices/{id}/submit-proof` → Chuyển trạng thái hiển thị sang `"Đã gửi minh chứng — Đang chờ Chủ trọ duyệt"`.

---

## 3. Tab 2: Phòng, Hợp đồng, Điện nước & Nội quy (`/tenant/room`)

Tổ chức theo 3 sub-tabs gọn gàng trên Mobile (hoặc 2 cột trên Desktop):

### 3.1. Thông tin Hợp đồng & Thành viên
- Card Hợp đồng (`contract_code`, `ACTIVE`, `start_date` → `end_date`):
  - `agreed_rent_price` (Giá thuê cố định BR-04), `deposit_amount` (Tiền đặt cọc).
  - Danh sách dịch vụ đang đăng ký (VD: `Gửi 2 xe máy`, `Wifi phòng`, `Rác 2 người`).
  - Nút `Tải Hợp đồng PDF` (`GET /api/v1/tenant/contract/pdf`).
- **Danh sách Thành viên đang ở (`contract_tenants`)**:
  - Hiển thị tên, vai trò (`Bạn - Đại diện` / `Ở ghép`), CCCD (che bớt hoặc hiển thị chuẩn), trạng thái khai báo tạm trú (`Đã khai báo tạm trú` / `Chờ khai báo`).
- **Trang thiết bị bàn giao trong phòng (`room_assets`)**:
  - Danh sách thiết bị (Tên, Số lượng, Trạng thái `Tốt` / `Đang sửa` / `Hư hỏng`). Nếu thiết bị đang sửa, có link `Xem phiếu báo hỏng →`.
  - Hộp `handover_note`: Ghi chú bàn giao lúc nhận phòng.

### 3.2. Lịch sử Chỉ số Điện / Nước (`/tenant/utilities`)
- Biểu đồ cột tiêu thụ điện **6 tháng gần nhất** (`T7` → `T12`).
- Thẻ chi tiết kỳ mới nhất: Điện (`old_index` → `new_index`, tiêu thụ, thành tiền) & Nước (`old_index` → `new_index`, tiêu thụ, thành tiền) kèm nút `Xem ảnh đồng hồ điện/nước`.

### 3.3. Bảng Nội quy Khu trọ (`/tenant/rules`)
- Hiển thị badge tóm tắt nhanh đầu trang: `Giờ đóng cổng`, `Giờ hoạt động Kiot` (nếu có), `Ngày chốt số & Hạn đóng tiền`.
- Ô tìm kiếm nhanh từ khóa trong nội quy (VD: `gửi xe`, `đóng cổng`).
- Nội dung `buildings.rules_content` được render sạch sẽ thành các mục rõ ràng.
- Banner cuối trang: *"Cần giải đáp nhanh về nội quy hoặc hợp đồng?"* + nút `Hỏi Trợ lý AI →`.

---

## 4. Tab 3: Báo hỏng & Sửa chữa Sự cố (`/tenant/maintenance`)

### 4.1. Form Gửi yêu cầu báo hỏng (FR-6.1)
- **Chọn Loại sự cố (`category`)**: 4 nút pill chọn 1: `Điện (ELECTRIC)`, `Nước (WATER)`, `Thiết bị phòng (ASSET)`, `Khác (OTHER)`.
- **Chọn Thiết bị cụ thể (`room_asset_id`)**: Chỉ hiển thị dropdown danh sách `room_assets` của chính phòng khách đang ở khi chọn loại `Thiết bị phòng` (hoặc tùy chọn khi chọn khác). Hiển thị note: *"Hệ thống tự đồng bộ trạng thái thiết bị khi gửi phiếu (BR-09)"*.
- **Mức độ ưu tiên (UI hint)**: `Bình thường` / `Khẩn cấp`.
- **Mô tả tình trạng hư hỏng (`description`)**: Textarea bắt buộc.
- **Ảnh chụp hiện trạng (`image_url`)**: Chụp hoặc tải ảnh sự cố (tối đa 5MB).
- Nút CTA `Gửi yêu cầu sửa chữa` (`POST /api/v1/tenant/maintenance-requests`).

### 4.2. Lịch sử & Tiến độ Sửa chữa
- Danh sách các phiếu đã gửi của phòng, mỗi phiếu hiển thị:
  - Mã phiếu, Tên thiết bị/Loại sự cố, Ngày gửi.
  - **Stepper tiến độ 3 bước**: `Đã gửi (PENDING)` → `Đang sửa (IN_PROGRESS)` → `Hoàn thành (COMPLETED)` (hoặc badge `Từ chối (REJECTED)` kèm lý do của Chủ trọ).
  - Thông tin chi phí sau khi hoàn thành: `Chủ trọ chịu phí (0 đ)` hoặc `Lỗi sử dụng: 450.000 đ — Gộp vào hóa đơn tháng tới`.

---

## 5. Tab 4: Trợ lý ảo AI Chatbot (`/tenant/chatbot`)

- **Header Chatbot**:
  - Tên `Trợ lý AI SmartStay • Tích hợp Google Gemini`.
  - Dải trạng thái ngữ cảnh (Context badge): `Đang kết nối: HĐ HD2026005 • Hóa đơn T12 • Nội quy Bình An`.
  - Nút làm mới cuộc trò chuyện.
- **Danh sách tin nhắn (`chat_messages`)**:
  - Tin nhắn khách (`USER`) căn phải màu cam đất `#D95D24`; tin nhắn AI (`ASSISTANT`) căn trái trên nền trắng có viền.
  - Hỗ trợ hiển thị thẻ tóm tắt đính kèm nếu câu trả lời liên quan tới hóa đơn / tiền điện (VD: card nhỏ hiện `Tổng hóa đơn T12: 7.811.000 đ` + nút `Mở mã VietQR →` hoặc `Xem ảnh đồng hồ điện`).
  - Lời nhắc an toàn (FR-7.3): AI **chỉ đọc và giải đáp**, nếu khách yêu cầu báo hỏng qua chat, AI hướng dẫn khách mở Tab `Báo hỏng` (hoặc cung cấp link điều hướng trực tiếp).
- **Gợi ý câu hỏi nhanh (Quick Chips)** phía trên ô nhập:
  - `"Tiền điện tháng này tính bao nhiêu?"`
  - `"Mấy giờ đóng cổng?"`
  - `"Xem ảnh đồng hồ điện"`
  - `"Hợp đồng khi nào hết hạn?"`
  - `"Cách thanh toán hóa đơn qua VietQR?"`
- **API**: `GET /api/v1/chatbot/messages`, `POST /api/v1/chatbot/tenant/ask`.
