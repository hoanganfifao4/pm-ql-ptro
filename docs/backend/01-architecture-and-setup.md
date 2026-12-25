# Phần 2.1 — Kiến trúc Backend, Bảo mật & Cấu hình hệ thống (PHP Laravel)

Tài liệu quy định kiến trúc core Backend sử dụng **PHP Laravel RESTful API**, kết hợp **MySQL 8.0+**, xác thực **Laravel Sanctum**, phân quyền bằng **Middleware & Policies**, xử lý bất đồng bộ bằng **Laravel Queue** và kết nối các dịch vụ ngoài (SePay/PayOS Webhook, Email SMTP, Google Gemini API, VietQR).

---

## 1. Tech Stack & Packages

| Thành phần | Công nghệ / Package | Vai trò |
| :--- | :--- | :--- |
| **Core Framework** | PHP 8.2+ & Laravel 11 / 12 | RESTful API, Eloquent ORM, Validation, Policies, Jobs |
| **Database** | MySQL 8.0+ (`InnoDB`, `utf8mb4_unicode_ci`) | Lưu trữ 17 bảng dữ liệu quan hệ, ACID transactions |
| **Authentication** | `laravel/sanctum` | Cấp Personal Access Token (Bearer Token) cho SPA React |
| **PDF Export** | `barryvdh/laravel-dompdf` | Xuất Hợp đồng A4, Hóa đơn + VietQR, Bảng nội quy A4 |
| **Excel Import/Export** | `maatwebsite/excel` | Nhập chỉ số điện nước; Xuất Tạm trú Công an, Doanh thu, Điện nước |
| **HTTP Client** | `Illuminate\Support\Facades\Http` (Guzzle) | Gọi Google Gemini API & kiểm tra/tải QR |
| **Mail & Queue** | Laravel Mail (SMTP) + Database/Redis Queue | Gửi email cấp tài khoản & email hóa đơn kèm VietQR không chặn request |

---

## 2. Cấu trúc thư mục Laravel đề xuất

```text
backend/
├── app/
│   ├── Console/Commands/
│   │   └── MarkExpiredContractsCommand.php # Cron hằng ngày cập nhật hợp đồng quá end_date -> EXPIRED
│   ├── Enums/
│   │   ├── UserRole.php                    # LANDLORD, TENANT
│   │   ├── RoomStatus.php                  # AVAILABLE, RESERVED, OCCUPIED, MAINTENANCE
│   │   ├── AssetCondition.php              # GOOD, DAMAGED, REPAIRING
│   │   ├── ServiceUnitType.php             # PER_METER, PER_ROOM, PER_PERSON, PER_QUANTITY
│   │   ├── ContractStatus.php              # ACTIVE, TERMINATED, EXPIRED
│   │   ├── ContractTenantStatus.php        # ACTIVE, LEFT
│   │   ├── ReadingType.php                 # MONTHLY, CHECKOUT
│   │   ├── InvoiceType.php                 # MONTHLY, CHECKOUT
│   │   ├── InvoiceStatus.php               # UNPAID, PAID, REFUNDED, CANCELLED
│   │   ├── InvoiceItemType.php             # ROOM_RENT, SERVICE, MAINTENANCE, COMPENSATION
│   │   ├── PaymentMethod.php               # CASH, MANUAL_TRANSFER, AUTO_WEBHOOK
│   │   ├── MaintenanceCategory.php         # ELECTRIC, WATER, ASSET, OTHER
│   │   ├── MaintenanceStatus.php           # PENDING, IN_PROGRESS, COMPLETED, REJECTED
│   │   └── MaintenancePayer.php            # LANDLORD, TENANT
│   ├── Exports/
│   │   ├── TemporaryResidenceExport.php    # Excel Tạm trú mẫu Công an
│   │   ├── MonthlyRevenueExport.php        # Excel Doanh thu & Công nợ
│   │   └── MeterReadingsExport.php         # Excel Chốt điện nước
│   ├── Imports/
│   │   └── MeterReadingsImport.php         # Nhập hàng loạt chỉ số từ Excel
│   ├── Http/
│   │   ├── Controllers/Api/V1/
│   │   │   ├── AuthController.php
│   │   │   ├── BuildingController.php
│   │   │   ├── RoomTypeController.php
│   │   │   ├── RoomController.php
│   │   │   ├── RoomAssetController.php
│   │   │   ├── ServiceController.php
│   │   │   ├── ContractController.php
│   │   │   ├── TenantController.php
│   │   │   ├── MeterReadingController.php
│   │   │   ├── InvoiceController.php
│   │   │   ├── PaymentWebhookController.php
│   │   │   ├── MaintenanceRequestController.php
│   │   │   ├── ChatbotController.php
│   │   │   └── ReportController.php
│   │   ├── Middleware/
│   │   │   ├── EnsureUserRole.php          # Kiểm tra role:LANDLORD hoặc role:TENANT
│   │   │   └── VerifyWebhookSignature.php  # Xác thực API Key / chữ ký SePay hoặc PayOS
│   │   ├── Requests/                       # FormRequest validate chi tiết từng API
│   │   └── Resources/                      # API Resource chuẩn hóa JSON trả về
│   ├── Jobs/
│   │   ├── SendTenantAccountEmailJob.php   # Gửi email cấp tài khoản + mật khẩu tạm
│   │   └── SendMonthlyInvoiceEmailJob.php  # Gửi email hóa đơn + bảng kê + ảnh VietQR
│   ├── Models/                             # 17 Eloquent Models tương ứng 17 bảng
│   ├── Policies/                           # Cách ly dữ liệu giữa các Chủ trọ và từng Phòng
│   │   ├── BuildingPolicy.php
│   │   ├── RoomPolicy.php
│   │   ├── ContractPolicy.php
│   │   ├── InvoicePolicy.php
│   │   └── MaintenanceRequestPolicy.php
│   └── Services/                           # Tầng xử lý nghiệp vụ lõi (Business Logic)
│       ├── ContractService.php
│       ├── MeterReadingService.php
│       ├── InvoiceService.php
│       ├── CheckoutService.php
│       ├── PaymentWebhookService.php
│       ├── MaintenanceService.php
│       ├── VietQrService.php
│       ├── GeminiChatbotService.php
│       └── ReportService.php
├── resources/views/pdf/
│   ├── contract.blade.php                  # Mẫu Hợp đồng thuê phòng A4
│   ├── invoice.blade.php                   # Mẫu Hóa đơn + VietQR (đơn lẻ & hàng loạt)
│   └── rules.blade.php                     # Mẫu Bảng Nội quy Khu trọ A4
├── routes/
│   ├── api.php                             # Toàn bộ route /api/v1/...
│   └── console.php                         # Scheduler chạy cron hằng ngày
└── database/migrations/                    # 17 migration files theo thứ tự khóa ngoại
```

---

## 3. Biến môi trường (`.env`)

```env
APP_NAME="SmartStay Kiot API"
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=smartstay_kiot
DB_USERNAME=root
DB_PASSWORD=

QUEUE_CONNECTION=database
FILESYSTEM_DISK=public

# Email SMTP (Gửi tài khoản khách mới & Hóa đơn VietQR)
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=no-reply@smartstaykiot.vn
MAIL_FROM_NAME="SmartStay Kiot"

# Google Gemini API (Trợ lý ảo AI)
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash

# Cổng thanh toán SePay / PayOS Webhook
PAYMENT_PROVIDER=sepay
SEPAY_WEBHOOK_API_KEY=your-sepay-secret-key
PAYOS_CLIENT_ID=
PAYOS_API_KEY=
PAYOS_CHECKSUM_KEY=
```

---

## 4. Kiến trúc Bảo mật & Toàn vẹn dữ liệu

### 4.1. Phân quyền đa tầng (RBAC + Ownership Isolation)
1. **Lớp 1 — Authentication (`auth:sanctum`)**: Mọi endpoint (trừ `/auth/login`, `/auth/register-landlord`, `/auth/forgot-password` và `/webhooks/payment`) yêu cầu Bearer Token hợp lệ và `users.is_active === true`. Khi tài khoản bị khóa (`is_active = false`), Middleware từ chối với HTTP `403` và thu hồi token.
2. **Lớp 2 — Role Middleware (`role:LANDLORD`, `role:TENANT`)**: Chặn truy cập chéo phân hệ.
3. **Lớp 3 — Laravel Policy (Cách ly tuyệt đối dữ liệu từng Chủ trọ & từng Phòng)**:
   - **Chủ trọ A** chỉ xem/sửa được `buildings` có `landlord_id === user->id` và các `room_types`, `rooms`, `contracts`, `invoices`, `maintenance_requests` thuộc khu trọ của mình.
   - **Khách thuê (Đại diện)** chỉ xem được:
     - `contracts` có bản ghi `contract_tenants` trỏ tới `tenants.user_id === user->id`.
     - `invoices` & `meter_readings` thuộc `contract_id` của chính mình (hoặc `room_id` thuộc hợp đồng mình đang thuê).
     - `maintenance_requests` thuộc `contract_id` của mình.
   - **AI Chatbot**: Khi `TENANT` gọi `GeminiChatbotService`, Backend tự truy vấn dữ liệu từ `Auth::id()` (không nhận `room_id` hay `contract_id` từ client gửi lên để chống giả mạo IDOR).

### 4.2. Toàn vẹn giao dịch (`DB::transaction`) & Idempotency
- Mọi thao tác thay đổi nhiều bảng đồng thời **bắt buộc** bọc trong `DB::transaction(function () { ... })`:
  - Tạo hợp đồng (tạo `users`, `tenants`, `contracts`, `contract_tenants`, `contract_services`, cập nhật `rooms.status = OCCUPIED`).
  - Phát hành hóa đơn tháng (tạo `invoices`, `invoice_items`, cập nhật `maintenance_requests.invoice_id`).
  - Thanh lý hợp đồng (tạo `meter_readings`, tạo `invoices` loại `CHECKOUT`, `invoice_items`, cập nhật `maintenance_requests.invoice_id`, `contracts.status = TERMINATED`, `contract_tenants.status = LEFT`, `rooms.status = AVAILABLE`).
  - Xử lý Webhook thanh toán: sử dụng `lockForUpdate()` trên dòng `invoices` và kiểm tra trùng `payment_transactions.transaction_code` để đảm bảo **Idempotent** dù cổng thanh toán gửi lặp Webhook nhiều lần.

### 4.3. Xóa mềm (Soft Deletes — BR-10)
- Các bảng `users`, `buildings`, `room_types`, `rooms`, `services`, `contracts`, `tenants` sử dụng trait `Illuminate\Database\Eloquent\SoftDeletes` (`deleted_at`).
- Khi Chủ trọ xóa phòng, dịch vụ hoặc hợp đồng, dữ liệu chỉ đánh dấu `deleted_at = now()`, giúp các truy vấn thống kê doanh thu và chi tiết hóa đơn lịch sử (`invoices` → `contracts` → `rooms`) vẫn truy xuất được qua `withTrashed()`.

### 4.4. Lưu trữ file (File Upload)
- Ảnh đồng hồ điện nước (`meter_image_url`), ảnh báo hỏng (`image_url`) và ảnh minh chứng chuyển khoản được lưu qua `Storage::disk('public')->putFile(...)` theo thư mục phân tách `meters/{year}/{month}/`, `maintenance/{year}/{month}/`, `payment-proofs/{year}/{month}/`.
- Giới hạn MIME `jpeg,png,webp` và dung lượng tối đa `5120 KB` (5MB) trong `FormRequest`.
