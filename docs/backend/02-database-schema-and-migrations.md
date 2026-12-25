# Phần 2.2 — Thiết kế Cơ sở dữ liệu (17 Bảng MySQL & ERD)

Hệ quản trị CSDL: **MySQL 8.0+**, Engine **InnoDB**, Charset **utf8mb4**, Collation **`utf8mb4_unicode_ci`**.
Quy ước chung: Tất cả 17 bảng đều có khóa chính `id BIGINT UNSIGNED AUTO_INCREMENT` và cặp cột `created_at`, `updated_at TIMESTAMP NULL` (trừ `chat_messages` chỉ cần `created_at` hoặc giữ chuẩn Laravel timestamps).

---

## 1. Sơ đồ quan hệ thực thể (ERD — 17 Bảng)

```mermaid
erDiagram
    users ||--o{ buildings : "landlord_id"
    users ||--o| tenants : "user_id"
    users ||--o{ payment_transactions : "confirmed_by"
    users ||--o{ chat_messages : "user_id"

    buildings ||--o{ room_types : "building_id"
    buildings ||--o{ rooms : "building_id"
    buildings ||--o{ services : "building_id"

    room_types ||--o{ rooms : "room_type_id"
    room_types ||--o{ room_type_services : "room_type_id"
    services ||--o{ room_type_services : "service_id"

    rooms ||--o{ room_assets : "room_id"
    rooms ||--o{ contracts : "room_id"
    rooms ||--o{ maintenance_requests : "room_id"

    contracts ||--o{ contract_tenants : "contract_id"
    tenants ||--o{ contract_tenants : "tenant_id"
    contracts ||--o{ contract_services : "contract_id"
    services ||--o{ contract_services : "service_id"

    contracts ||--o{ meter_readings : "contract_id"
    services ||--o{ meter_readings : "service_id"

    contracts ||--o{ invoices : "contract_id"
    invoices ||--o{ invoice_items : "invoice_id"
    invoices ||--o{ payment_transactions : "invoice_id"
    invoices ||--o{ maintenance_requests : "invoice_id"

    tenants ||--o{ maintenance_requests : "reported_by"
    room_assets ||--o{ maintenance_requests : "room_asset_id"
```

---

## 2. Chi tiết 17 bảng dữ liệu (4 Nhóm)

### Nhóm A: Tài khoản, Khu trọ & Phòng (5 bảng)

#### 1. `users` — Tài khoản đăng nhập
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `name` | `VARCHAR(150)` | `NOT NULL` | Họ tên người dùng |
| `email` | `VARCHAR(150)` | `NOT NULL, UNIQUE` | Email đăng nhập |
| `phone` | `VARCHAR(20)` | `NOT NULL, UNIQUE` | Số điện thoại đăng nhập |
| `password` | `VARCHAR(255)` | `NOT NULL` | Bcrypt / Argon2id hash |
| `role` | `ENUM('LANDLORD','TENANT')` | `NOT NULL` | Phân quyền hệ thống |
| `is_active` | `TINYINT(1)` | `NOT NULL, DEFAULT 1` | `1`: Mở, `0`: Khóa tài khoản |
| `deleted_at` | `TIMESTAMP` | `NULL` | Xóa mềm (BR-10) |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |

#### 2. `buildings` — Khu trọ / Tòa nhà
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `landlord_id` | `BIGINT UNSIGNED` | `FK -> users.id, NOT NULL` | Chủ sở hữu khu trọ |
| `name` | `VARCHAR(150)` | `NOT NULL` | VD: Khu trọ Bình An |
| `address` | `VARCHAR(255)` | `NOT NULL` | Địa chỉ khu trọ |
| `total_floors` | `INT UNSIGNED` | `NOT NULL, DEFAULT 1` | Tổng số tầng |
| `billing_day` | `TINYINT UNSIGNED` | `NOT NULL, DEFAULT 25` | Ngày chốt sổ hàng tháng (1–28) |
| `due_days` | `TINYINT UNSIGNED` | `NOT NULL, DEFAULT 5` | Số ngày hạn đóng tiền sau xuất HĐ |
| `rules_content` | `LONGTEXT` | `NULL` | Nội quy khu trọ (dữ liệu cho AI Chatbot) |
| `bank_code` | `VARCHAR(20)` | `NULL` | Mã ngân hàng VietQR (`MB`, `VCB`, `TCB`...) |
| `bank_account_no` | `VARCHAR(50)` | `NULL` | Số tài khoản nhận tiền |
| `bank_account_name` | `VARCHAR(150)` | `NULL` | Tên chủ tài khoản (VIẾT HOA KHÔNG DẤU) |
| `deleted_at` | `TIMESTAMP` | `NULL` | Xóa mềm (BR-10) |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |

#### 3. `room_types` — Loại phòng & Kiot (BR-01)
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `building_id` | `BIGINT UNSIGNED` | `FK -> buildings.id, NOT NULL` | Thuộc khu trọ |
| `name` | `VARCHAR(100)` | `NOT NULL` | Phòng đơn, Phòng đôi, Kiot mặt tiền |
| `max_occupancy` | `INT UNSIGNED` | `NOT NULL, DEFAULT 2` | Giới hạn người ở tối đa (BR-02) |
| `base_price` | `DECIMAL(15,2)` | `NOT NULL, DEFAULT 0` | Giá thuê tham khảo |
| `description` | `TEXT` | `NULL` | Mô tả loại phòng |
| `deleted_at` | `TIMESTAMP` | `NULL` | Xóa mềm (BR-10) |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |

#### 4. `rooms` — Phòng cụ thể / Kiot
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `building_id` | `BIGINT UNSIGNED` | `FK -> buildings.id, NOT NULL` | Thuộc khu trọ |
| `room_type_id` | `BIGINT UNSIGNED` | `FK -> room_types.id, NOT NULL` | Thuộc loại phòng |
| `room_code` | `VARCHAR(30)` | `NOT NULL` | Mã phòng (`P101`, `K01`) |
| `floor` | `INT` | `NOT NULL, DEFAULT 1` | Tầng |
| `area` | `DECIMAL(8,2)` | `NOT NULL, DEFAULT 0` | Diện tích (m²) |
| `price` | `DECIMAL(15,2)` | `NOT NULL` | Giá thuê niêm yết hiện tại |
| `status` | `ENUM('AVAILABLE','RESERVED','OCCUPIED','MAINTENANCE')` | `NOT NULL, DEFAULT 'AVAILABLE'` | 4 trạng thái (BR-03) |
| `note` | `TEXT` | `NULL` | Ghi chú phòng / thông tin cọc giữ chỗ |
| `deleted_at` | `TIMESTAMP` | `NULL` | Xóa mềm (BR-10) |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |
- **Ràng buộc**: `UNIQUE(building_id, room_code)` (nếu dùng soft delete có thể cân nhắc `UNIQUE(building_id, room_code, deleted_at)` hoặc kiểm tra trong validation bỏ qua bản ghi đã xóa mềm).

#### 5. `room_assets` — Trang thiết bị gắn theo từng phòng
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `room_id` | `BIGINT UNSIGNED` | `FK -> rooms.id, NOT NULL` | Thuộc phòng |
| `name` | `VARCHAR(150)` | `NOT NULL` | Tên thiết bị |
| `serial_code` | `VARCHAR(100)` | `NULL` | Mã serial nếu có |
| `quantity` | `INT UNSIGNED` | `NOT NULL, DEFAULT 1` | Số lượng |
| `condition_status` | `ENUM('GOOD','DAMAGED','REPAIRING')` | `NOT NULL, DEFAULT 'GOOD'` | Đồng bộ với bảo trì (BR-09) |
| `note` | `TEXT` | `NULL` | Ghi chú tình trạng chi tiết |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |

---

### Nhóm B: Dịch vụ, Hợp đồng & Cư dân (6 bảng)

#### 6. `services` — Danh mục dịch vụ của khu trọ
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `building_id` | `BIGINT UNSIGNED` | `FK -> buildings.id, NOT NULL` | Thuộc khu trọ |
| `name` | `VARCHAR(100)` | `NOT NULL` | Điện, Nước, Wifi, Rác, Gửi xe |
| `unit_type` | `ENUM('PER_METER','PER_ROOM','PER_PERSON','PER_QUANTITY')` | `NOT NULL` | 4 cách tính (BR-05) |
| `unit_label` | `VARCHAR(30)` | `NOT NULL` | `kWh`, `m³`, `Phòng`, `Người`, `Xe` |
| `deleted_at` | `TIMESTAMP` | `NULL` | Xóa mềm (BR-10) |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |

#### 7. `room_type_services` — Bảng giá dịch vụ riêng cho từng Loại phòng (BR-01)
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `room_type_id` | `BIGINT UNSIGNED` | `FK -> room_types.id, NOT NULL` | Loại phòng (VD: Kiot vs Thường) |
| `service_id` | `BIGINT UNSIGNED` | `FK -> services.id, NOT NULL` | Dịch vụ |
| `unit_price` | `DECIMAL(15,2)` | `NOT NULL, DEFAULT 0` | Đơn giá áp dụng |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |
- **Ràng buộc**: `UNIQUE(room_type_id, service_id)`.

#### 8. `contracts` — Hợp đồng thuê phòng
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `contract_code` | `VARCHAR(50)` | `NOT NULL, UNIQUE` | VD: `HD2026001` |
| `room_id` | `BIGINT UNSIGNED` | `FK -> rooms.id, NOT NULL` | Phòng thuê |
| `start_date` | `DATE` | `NOT NULL` | Ngày bắt đầu thuê |
| `end_date` | `DATE` | `NOT NULL` | Ngày hết hạn dự kiến |
| `actual_end_date` | `DATE` | `NULL` | Ngày trả phòng thực tế khi thanh lý |
| `agreed_rent_price` | `DECIMAL(15,2)` | `NOT NULL` | Giá thuê chốt cố định (BR-04) |
| `deposit_amount` | `DECIMAL(15,2)` | `NOT NULL, DEFAULT 0` | Tiền đặt cọc |
| `handover_note` | `TEXT` | `NULL` | Ghi chú bàn giao đồ đạc lúc nhận phòng |
| `status` | `ENUM('ACTIVE','TERMINATED','EXPIRED')` | `NOT NULL, DEFAULT 'ACTIVE'` | Trạng thái hợp đồng |
| `deleted_at` | `TIMESTAMP` | `NULL` | Xóa mềm (BR-10) |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |
- **Index**: `INDEX(room_id, status)` để kiểm tra nhanh phòng chỉ có 1 hợp đồng `ACTIVE` (BR-02).

#### 9. `tenants` — Hồ sơ toàn bộ cư dân ở thực tế
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `user_id` | `BIGINT UNSIGNED` | `FK -> users.id, NULL` | Có với người đại diện; người ở ghép để `NULL` |
| `full_name` | `VARCHAR(150)` | `NOT NULL` | Họ và tên |
| `phone` | `VARCHAR(20)` | `NOT NULL` | Số điện thoại |
| `identity_card` | `VARCHAR(30)` | `NOT NULL` | Số CCCD/CMND |
| `date_of_birth` | `DATE` | `NOT NULL` | Ngày sinh |
| `hometown` | `VARCHAR(255)` | `NOT NULL` | Quê quán (xuất Excel tạm trú) |
| `is_temp_registered` | `TINYINT(1)` | `NOT NULL, DEFAULT 0` | `1`: Đã khai báo tạm trú công an |
| `deleted_at` | `TIMESTAMP` | `NULL` | Xóa mềm (BR-10) |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |

#### 10. `contract_tenants` — Gắn cư dân vào hợp đồng
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `contract_id` | `BIGINT UNSIGNED` | `FK -> contracts.id, NOT NULL` | Thuộc hợp đồng |
| `tenant_id` | `BIGINT UNSIGNED` | `FK -> tenants.id, NOT NULL` | Cư dân |
| `is_representative` | `TINYINT(1)` | `NOT NULL, DEFAULT 0` | `1`: Người đại diện ký HĐ, `0`: Ở ghép |
| `joined_at` | `DATE` | `NOT NULL` | Ngày dọn vào |
| `left_at` | `DATE` | `NULL` | Ngày rời đi |
| `status` | `ENUM('ACTIVE','LEFT')` | `NOT NULL, DEFAULT 'ACTIVE'` | Trạng thái cư trú trong HĐ |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |
- **Index**: `INDEX(contract_id, status)`.

#### 11. `contract_services` — Số lượng dịch vụ đăng ký theo hợp đồng
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `contract_id` | `BIGINT UNSIGNED` | `FK -> contracts.id, NOT NULL` | Hợp đồng |
| `service_id` | `BIGINT UNSIGNED` | `FK -> services.id, NOT NULL` | Dịch vụ (VD: Gửi xe máy) |
| `quantity` | `INT UNSIGNED` | `NOT NULL, DEFAULT 1` | Số lượng đăng ký (BR-05 `PER_QUANTITY`) |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |
- **Ràng buộc**: `UNIQUE(contract_id, service_id)`.

---

### Nhóm C: Chốt điện nước & Hóa đơn (3 bảng)

#### 12. `meter_readings` — Lịch sử chốt chỉ số điện, nước
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `contract_id` | `BIGINT UNSIGNED` | `FK -> contracts.id, NOT NULL` | Gắn hợp đồng (BR-06 kế thừa `new_index` theo `room_id`) |
| `service_id` | `BIGINT UNSIGNED` | `FK -> services.id, NOT NULL` | Dịch vụ Điện / Nước (`PER_METER`) |
| `billing_month` | `TINYINT UNSIGNED` | `NOT NULL` | Tháng chốt (`1`–`12`) |
| `billing_year` | `SMALLINT UNSIGNED` | `NOT NULL` | Năm chốt (`2026`) |
| `reading_date` | `DATE` | `NOT NULL` | Ngày thực tế đi ghi số |
| `reading_type` | `ENUM('MONTHLY','CHECKOUT')` | `NOT NULL, DEFAULT 'MONTHLY'` | Chốt định kỳ hay thanh lý |
| `old_index` | `INT UNSIGNED` | `NOT NULL` | Chỉ số cũ |
| `new_index` | `INT UNSIGNED` | `NOT NULL` | Chỉ số mới (`>= old_index`) |
| `meter_image_url` | `VARCHAR(500)` | `NULL` | Ảnh chụp đồng hồ đối chiếu |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |
- **Index**: `INDEX(contract_id, service_id, billing_year, billing_month)`.

#### 13. `invoices` — Hóa đơn thu tiền hàng tháng & thanh lý
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `invoice_code` | `VARCHAR(50)` | `NOT NULL, UNIQUE` | VD: `HD202612P101` (Nội dung CK VietQR) |
| `contract_id` | `BIGINT UNSIGNED` | `FK -> contracts.id, NOT NULL` | Hợp đồng |
| `invoice_type` | `ENUM('MONTHLY','CHECKOUT')` | `NOT NULL, DEFAULT 'MONTHLY'` | Hóa đơn tháng hay thanh lý |
| `billing_month` | `TINYINT UNSIGNED` | `NOT NULL` | Tháng lập |
| `billing_year` | `SMALLINT UNSIGNED` | `NOT NULL` | Năm lập |
| `due_date` | `DATE` | `NOT NULL` | Hạn chót thanh toán |
| `subtotal_amount` | `DECIMAL(15,2)` | `NOT NULL` | Tổng tiền phòng + điện/nước + DV + sửa chữa + đền bù |
| `deposit_applied` | `DECIMAL(15,2)` | `NOT NULL, DEFAULT 0` | Tiền cọc khấu trừ (khi `CHECKOUT`) |
| `final_amount` | `DECIMAL(15,2)` | `NOT NULL` | `subtotal_amount - deposit_applied` (Âm = Hoàn cọc) |
| `status` | `ENUM('UNPAID','PAID','REFUNDED','CANCELLED')` | `NOT NULL, DEFAULT 'UNPAID'` | Trạng thái hóa đơn |
| `note` | `TEXT` | `NULL` | Ghi chú thêm (có thể lưu link/note minh chứng chuyển khoản nếu cần) |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |
- **Lưu ý thực thi BR-07 (Chống trùng hóa đơn MONTHLY)**:
  - Trong `DB::transaction`, khóa dòng hợp đồng (`lockForUpdate()`) và kiểm tra chưa tồn tại bản ghi `invoices` với `contract_id`, `invoice_type = 'MONTHLY'`, `billing_month`, `billing_year`, và `status != 'CANCELLED'`.
  - *(Tùy chọn cho luồng Upload ảnh bill ở Lựa chọn 2)*: Có thể bổ sung 1 cột nullable `payment_proof_url VARCHAR(500) NULL` trên `invoices` (hoặc lưu metadata minh chứng vào `note`/bảng media phụ) để Chủ trọ xem ảnh biên lai khách tải lên trước khi bấm Duyệt.

#### 14. `invoice_items` — Chi tiết dòng tiền trên hóa đơn (Snapshot BR-04)
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `invoice_id` | `BIGINT UNSIGNED` | `FK -> invoices.id, NOT NULL` | Thuộc hóa đơn |
| `item_type` | `ENUM('ROOM_RENT','SERVICE','MAINTENANCE','COMPENSATION')` | `NOT NULL` | Loại khoản thu |
| `description` | `VARCHAR(255)` | `NOT NULL` | VD: `"Tiền điện (100 - 150)"` |
| `unit_price` | `DECIMAL(15,2)` | `NOT NULL` | Đơn giá snapshot tại lúc xuất HĐ |
| `quantity` | `DECIMAL(10,2)` | `NOT NULL` | Số lượng / hệ số ngày / `0.5` |
| `amount` | `DECIMAL(15,2)` | `NOT NULL` | Thành tiền (`unit_price * quantity`) |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |

---

### Nhóm D: Thanh toán, Bảo trì & Trợ lý AI (3 bảng)

#### 15. `payment_transactions` — Sổ cái giao dịch thanh toán & hoàn cọc
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `invoice_id` | `BIGINT UNSIGNED` | `FK -> invoices.id, NOT NULL` | Hóa đơn liên quan |
| `transaction_code` | `VARCHAR(100)` | `NOT NULL, UNIQUE` | Mã GD ngân hàng / tự sinh (chống trùng Webhook) |
| `amount` | `DECIMAL(15,2)` | `NOT NULL` | Dương (`+`) khi thu; Âm (`-`) khi hoàn cọc |
| `payment_method` | `ENUM('CASH','MANUAL_TRANSFER','AUTO_WEBHOOK')` | `NOT NULL` | Hình thức thanh toán |
| `paid_at` | `TIMESTAMP` | `NOT NULL` | Thời điểm giao dịch |
| `confirmed_by` | `BIGINT UNSIGNED` | `FK -> users.id, NULL` | ID Chủ trọ xác nhận (null nếu `AUTO_WEBHOOK`) |
| `note` | `TEXT` | `NULL` | Ghi chú giao dịch |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |

#### 16. `maintenance_requests` — Yêu cầu báo hỏng & sửa chữa
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `room_id` | `BIGINT UNSIGNED` | `FK -> rooms.id, NOT NULL` | Phòng bị hỏng |
| `contract_id` | `BIGINT UNSIGNED` | `FK -> contracts.id, NOT NULL` | Hợp đồng tại thời điểm báo |
| `reported_by` | `BIGINT UNSIGNED` | `FK -> tenants.id, NOT NULL` | Cư dân gửi báo hỏng |
| `room_asset_id` | `BIGINT UNSIGNED` | `FK -> room_assets.id, NULL` | Thiết bị cụ thể (null nếu sự cố chung) |
| `category` | `ENUM('ELECTRIC','WATER','ASSET','OTHER')` | `NOT NULL` | Phân loại sự cố |
| `description` | `TEXT` | `NOT NULL` | Mô tả hiện trạng |
| `image_url` | `VARCHAR(500)` | `NULL` | Ảnh chụp hư hỏng |
| `status` | `ENUM('PENDING','IN_PROGRESS','COMPLETED','REJECTED')` | `NOT NULL, DEFAULT 'PENDING'` | Tiến độ xử lý |
| `payer` | `ENUM('LANDLORD','TENANT')` | `NULL` | Bên chịu phí |
| `actual_cost` | `DECIMAL(15,2)` | `NOT NULL, DEFAULT 0` | Chi phí thực tế |
| `invoice_id` | `BIGINT UNSIGNED` | `FK -> invoices.id, NULL` | Gắn ID hóa đơn đã hạch toán (chống cộng trùng BR-09) |
| `created_at`, `updated_at` | `TIMESTAMP` | `NULL` | |

#### 17. `chat_messages` — Lịch sử trò chuyện AI Chatbot
| Cột | Kiểu MySQL | Ràng buộc / Mặc định | Ghi chú |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | `PK, AUTO_INCREMENT` | |
| `user_id` | `BIGINT UNSIGNED` | `FK -> users.id, NOT NULL` | Người dùng đang chat |
| `role` | `ENUM('USER','ASSISTANT')` | `NOT NULL` | Vai trò tin nhắn |
| `content` | `LONGTEXT` | `NOT NULL` | Nội dung tin nhắn |
| `created_at` | `TIMESTAMP` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Thời điểm gửi |
| `updated_at` | `TIMESTAMP` | `NULL` | |
