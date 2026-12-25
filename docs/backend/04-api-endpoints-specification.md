# Phần 2.4 — Đặc tả RESTful API Endpoints (`/api/v1`)

Tất cả các API trả về định dạng JSON chuẩn:
```json
{
  "success": true,
  "message": "Thao tác thành công",
  "data": { ... }
}
```
Khi có lỗi nghiệp vụ hoặc validation (`422`), trả về:
```json
{
  "success": false,
  "message": "Lỗi BR-06: Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ (980)",
  "error_code": "BR_06_INVALID_METER_INDEX",
  "errors": { "new_index": ["..."] }
}
```

---

## 1. Nhóm Auth & Tài khoản (Public & Authenticated)

| Method | Endpoint | Role | Mô tả |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register-landlord` | Public | Đăng ký tài khoản Chủ trọ mới (tùy chọn tạo luôn `first_building_name`) |
| `POST` | `/api/v1/auth/login` | Public | Đăng nhập bằng `email` hoặc `phone` + `password` → trả Sanctum Token & `user` |
| `POST` | `/api/v1/auth/logout` | Auth | Thu hồi token hiện tại |
| `GET` | `/api/v1/auth/me` | Auth | Lấy thông tin user đang đăng nhập + hồ sơ tenant/buildings |
| `POST` | `/api/v1/auth/change-password` | Auth | Đổi mật khẩu cá nhân |
| `POST` | `/api/v1/auth/forgot-password` | Public | Gửi email đặt lại mật khẩu |

---

## 2. Nhóm Quản lý Khu trọ, Loại phòng, Phòng & Thiết bị (`role:LANDLORD`)

| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/api/v1/landlord/buildings` | Danh sách khu trọ của Chủ trọ |
| `POST` | `/api/v1/landlord/buildings` | Tạo khu trọ mới (tên, địa chỉ, tầng, `billing_day`, `due_days`, thông tin VietQR) |
| `PUT` | `/api/v1/landlord/buildings/{building}` | Cập nhật thông tin khu trọ & tài khoản ngân hàng |
| `PUT` | `/api/v1/landlord/buildings/{building}/rules` | Cập nhật `rules_content` (Nội quy khu trọ cho AI Chatbot) |
| `DELETE` | `/api/v1/landlord/buildings/{building}` | Xóa mềm khu trọ (BR-10) |
| `GET` | `/api/v1/landlord/buildings/{building}/room-types` | Danh sách loại phòng + bảng giá dịch vụ từng loại (BR-01) |
| `POST` | `/api/v1/landlord/buildings/{building}/room-types` | Tạo loại phòng (`name`, `max_occupancy`, `base_price`, `description`) |
| `PUT` | `/api/v1/landlord/room-types/{roomType}` | Cập nhật loại phòng |
| `PUT` | `/api/v1/landlord/room-types/{roomType}/service-prices` | Cập nhật hàng loạt `room_type_services` (`[{service_id, unit_price}]`) |
| `GET` | `/api/v1/landlord/buildings/{building}/rooms` | Sơ đồ phòng (lọc `status`, `floor`, `room_type_id`) kèm hợp đồng `ACTIVE` & sĩ số |
| `POST` | `/api/v1/landlord/buildings/{building}/rooms` | Thêm phòng mới (`room_code`, `room_type_id`, `floor`, `area`, `price`) |
| `GET` | `/api/v1/landlord/rooms/{room}` | Chi tiết phòng, hợp đồng hiện tại & thiết bị |
| `PUT` | `/api/v1/landlord/rooms/{room}` | Sửa thông tin phòng |
| `PATCH` | `/api/v1/rooms/{room}/status` | Đặt cọc giữ chỗ (`AVAILABLE` ↔ `RESERVED` kèm `note`) hoặc `MAINTENANCE` (BR-03) |
| `DELETE` | `/api/v1/landlord/rooms/{room}` | Xóa mềm phòng (BR-10) |
| `POST` | `/api/v1/landlord/rooms/{room}/assets` | Thêm thiết bị vào phòng (`name`, `serial_code`, `quantity`, `condition_status`) |
| `PUT` | `/api/v1/landlord/room-assets/{asset}` | Cập nhật thiết bị phòng |
| `DELETE` | `/api/v1/landlord/room-assets/{asset}` | Xóa thiết bị phòng |

---

## 3. Nhóm Hợp đồng, Cư dân & Thanh lý (`role:LANDLORD`)

| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/api/v1/landlord/contracts` | Danh sách hợp đồng (lọc `building_id`, `status`, `expiring_in_days`, từ khóa `q`) |
| `POST` | `/api/v1/landlord/contracts` | Lập hợp đồng mới, tạo tài khoản đại diện & gửi SMTP Email (FR-1.2, FR-3.1) |
| `GET` | `/api/v1/landlord/contracts/{contract}` | Chi tiết hợp đồng, cư dân, dịch vụ đăng ký & bàn giao |
| `PATCH` | `/api/v1/landlord/contracts/{contract}/extend` | Gia hạn `end_date` hợp đồng |
| `POST` | `/api/v1/landlord/contracts/{contract}/tenants` | Thêm người ở ghép (chặn nếu đủ `max_occupancy` — BR-02) |
| `PATCH` | `/api/v1/landlord/contract-tenants/{contractTenant}/leave` | Ghi nhận người ở ghép rời đi (`left_at`, `status = LEFT`) |
| `GET` | `/api/v1/landlord/tenants` | Danh sách toàn bộ cư dân & trạng thái tài khoản / tạm trú |
| `PATCH` | `/api/v1/landlord/tenants/{tenant}` | Cập nhật hồ sơ CCCD, quê quán, `is_temp_registered` |
| `PATCH` | `/api/v1/landlord/users/{user}/toggle-active` | Khóa / mở khóa tài khoản đăng nhập của Khách thuê |
| `POST` | `/api/v1/landlord/users/{user}/reset-password` | Cấp lại mật khẩu ngẫu nhiên mới & gửi qua Email |
| `POST` | `/api/v1/landlord/contracts/{contract}/checkout-preview` | Tính thử quyết toán trả phòng giữa tháng (BR-08) |
| `POST` | `/api/v1/landlord/contracts/{contract}/checkout` | Xác nhận thanh lý, xuất hóa đơn `CHECKOUT`, trả phòng `AVAILABLE` |

---

## 4. Nhóm Dịch vụ & Chốt chỉ số Điện/Nước (`role:LANDLORD`)

| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/api/v1/landlord/buildings/{building}/services` | Danh mục dịch vụ của khu trọ & giá theo loại phòng |
| `POST` | `/api/v1/landlord/buildings/{building}/services` | Tạo dịch vụ mới (`name`, `unit_type`, `unit_label`, bảng giá khởi tạo) |
| `PUT` | `/api/v1/landlord/services/{service}` | Sửa dịch vụ |
| `DELETE` | `/api/v1/landlord/services/{service}` | Xóa mềm dịch vụ (BR-10) |
| `GET` | `/api/v1/landlord/buildings/{building}/meter-readings` | Lấy bảng chốt số theo tháng/năm (tự điền `old_index` kế thừa theo `room_id` — BR-06) |
| `POST` | `/api/v1/landlord/meter-readings/bulk` | Lưu hàng loạt chỉ số điện/nước (`new_index >= old_index`) |
| `POST` | `/api/v1/landlord/meter-readings/{reading}/photo` | Upload ảnh chụp đồng hồ đối chiếu (`meter_image_url`) |
| `POST` | `/api/v1/landlord/meter-readings/import` | Nhập hàng loạt chỉ số từ file Excel (`.xlsx`) |

---

## 5. Nhóm Hóa đơn, Giao dịch & Webhook Thanh toán

### 5.1. Phía Chủ trọ (`role:LANDLORD`)
| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/api/v1/landlord/invoices` | Danh sách hóa đơn theo `building_id`, `month`, `year`, `status` |
| `POST` | `/api/v1/landlord/buildings/{building}/invoices/generate-monthly` | Phát hành hóa đơn tháng hàng loạt (hoặc 1 hợp đồng) + gửi Email VietQR (BR-07) |
| `GET` | `/api/v1/landlord/invoices/{invoice}` | Chi tiết hóa đơn & các dòng `invoice_items` |
| `POST` | `/api/v1/landlord/invoices/{invoice}/cancel` | Hủy hóa đơn `UNPAID` nhập sai & gỡ `invoice_id` khỏi phiếu sửa chữa |
| `POST` | `/api/v1/landlord/invoices/{invoice}/confirm-payment` | Duyệt thu tiền mặt (`CASH`) hoặc chuyển khoản duyệt tay (`MANUAL_TRANSFER`) |
| `POST` | `/api/v1/landlord/invoices/{invoice}/reject-proof` | Từ chối ảnh minh chứng chuyển khoản của khách |
| `POST` | `/api/v1/landlord/invoices/{invoice}/confirm-refund` | Xác nhận đã hoàn tiền cọc thừa (`final_amount < 0`) → `REFUNDED` (BR-08) |
| `POST` | `/api/v1/landlord/invoices/send-reminders` | Gửi email nhắc nợ hàng loạt cho các hóa đơn `UNPAID` |
| `GET` | `/api/v1/landlord/transactions` | Sổ cái giao dịch `payment_transactions` |

### 5.2. Webhook Ngân hàng (External Service)
| Method | Endpoint | Bảo mật | Mô tả |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/webhooks/payment` | `VerifyWebhookSignature` | Nhận HTTP POST từ SePay / PayOS, khớp `invoice_code` & số tiền 100%, chống trùng `transaction_code` → cập nhật `PAID` |

---

## 6. Nhóm Báo hỏng & Bảo trì Sự cố

| Method | Endpoint | Role | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/landlord/maintenance-requests` | `LANDLORD` | Danh sách phiếu báo hỏng toàn khu trọ (lọc `status`, `category`) |
| `POST` | `/api/v1/landlord/maintenance-requests` | `LANDLORD` | Chủ trọ tự tạo phiếu bảo trì chủ động |
| `PATCH` | `/api/v1/landlord/maintenance-requests/{request}/status` | `LANDLORD` | Cập nhật `IN_PROGRESS` / `COMPLETED` (kèm `payer`, `actual_cost`) / `REJECTED` (BR-09) |
| `GET` | `/api/v1/tenant/maintenance-requests` | `TENANT` | Danh sách phiếu báo hỏng của chính phòng khách (Policy) |
| `POST` | `/api/v1/tenant/maintenance-requests` | `TENANT` | Khách thuê gửi yêu cầu báo hỏng kèm `room_asset_id` & ảnh chụp (FR-6.1) |

---

## 7. Nhóm Cổng Khách thuê — Phòng, Hóa đơn & Thanh toán (`role:TENANT` + Policy)

| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/api/v1/tenant/contract` | Hợp đồng `ACTIVE`, thành viên cùng phòng, thiết bị bàn giao & nội quy khu trọ |
| `GET` | `/api/v1/tenant/meter-readings` | Lịch sử điện/nước 6 tháng & link ảnh đồng hồ của phòng |
| `GET` | `/api/v1/tenant/invoices` | Danh sách hóa đơn của phòng |
| `GET` | `/api/v1/tenant/invoices/{invoice}` | Chi tiết hóa đơn, `invoice_items`, link VietQR động & ảnh đồng hồ kỳ đó |
| `GET` | `/api/v1/tenant/invoices/{invoice}/payment-status` | Endpoint nhẹ phục vụ Frontend polling trạng thái `UNPAID` → `PAID` |
| `POST` | `/api/v1/tenant/invoices/{invoice}/submit-proof` | Tải ảnh minh chứng chuyển khoản ngoài QR để Chủ trọ duyệt (FR-5.3) |
| `GET` | `/api/v1/tenant/contract/pdf` | Tải Hợp đồng thuê phòng PDF của chính khách |
| `GET` | `/api/v1/tenant/invoices/{invoice}/pdf` | Tải Hóa đơn / Biên lai PDF của chính khách |

---

## 8. Nhóm AI Chatbot (Gemini API)

| Method | Endpoint | Role | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/chatbot/messages` | Auth | Lấy lịch sử hội thoại `chat_messages` của chính user |
| `DELETE` | `/api/v1/chatbot/messages` | Auth | Xóa/làm mới cuộc hội thoại hiện tại |
| `POST` | `/api/v1/chatbot/tenant/ask` | `TENANT` | Hỏi đáp nội quy, hợp đồng, điện/nước phòng mình (chỉ đọc — FR-7) |
| `POST` | `/api/v1/chatbot/landlord/ask` | `LANDLORD` | Trợ lý điều hành khu trọ: tổng hợp nợ, hợp đồng sắp hết hạn, soạn nhắc nợ |

---

## 9. Nhóm Thống kê & Xuất PDF / Excel (`role:LANDLORD`)

| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/api/v1/landlord/reports/dashboard` | KPI tổng quan, doanh thu 6 tháng, tỷ lệ lấp đầy, cơ cấu hóa đơn, HĐ sắp hết hạn 30 ngày |
| `GET` | `/api/v1/landlord/exports/temporary-residence` | Xuất Excel Danh sách khai báo tạm trú Công an (`.xlsx`) |
| `GET` | `/api/v1/landlord/exports/revenue` | Xuất Excel Báo cáo doanh thu & công nợ theo tháng (`.xlsx`) |
| `GET` | `/api/v1/landlord/exports/meter-readings` | Xuất Excel Bảng chốt chỉ số điện/nước (`.xlsx`) |
| `GET` | `/api/v1/landlord/contracts/{contract}/pdf` | Xuất PDF Hợp đồng thuê phòng chuẩn A4 (`.pdf`) |
| `GET` | `/api/v1/landlord/invoices/{invoice}/pdf` | Xuất PDF Phiếu thu / Hóa đơn kèm mã VietQR (`.pdf`) |
| `GET` | `/api/v1/landlord/buildings/{building}/invoices/pdf-batch` | Xuất PDF gộp hàng loạt Hóa đơn tháng của cả khu trọ (`.pdf`) |
| `GET` | `/api/v1/landlord/buildings/{building}/rules/pdf` | Xuất PDF Bảng Nội quy Khu trọ A4 (`.pdf`) |
