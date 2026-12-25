# SmartStay Kiot — Hệ thống Quản lý Nhà trọ Thông minh (SRS v4.0)

Tài liệu kỹ thuật triển khai **Hệ thống Quản lý Nhà trọ Thông minh (SmartStay Kiot)** được chuẩn hóa từ đặc tả SRS v4.0 (17 bảng MySQL, 10 Business Rules, 8 Phân hệ chức năng), chia làm hai phần độc lập:
- **Phần 1 — Frontend**: ReactJS + Tailwind CSS (giao diện Web & Mobile Responsive cho Chủ trọ và Khách thuê).
- **Phần 2 — Backend**: PHP Laravel RESTful API + MySQL 8.0+ (xử lý nghiệp vụ, phân quyền Sanctum/Policy, Webhook ngân hàng, SMTP, PDF/Excel, Gemini AI).

---

## 1. Mục lục tài liệu

### Phần 1: Frontend (ReactJS + Tailwind CSS)
1. [01 - Kiến trúc Frontend & Design System](docs/frontend/01-architecture-and-design-system.md) — Tech stack, cấu trúc thư mục, bảng màu Warm Terracotta & Espresso, typography, layout Web/Mobile, cấu hình Axios & RBAC Routing.
2. [02 - Màn hình & Luồng nghiệp vụ Chủ trọ (Admin Dashboard)](docs/frontend/02-admin-screens-and-flows.md) — Chi tiết từng màn hình, form, validation, trạng thái UI và API mapping cho Chủ trọ (8 phân hệ).
3. [03 - Màn hình & Luồng nghiệp vụ Khách thuê (Tenant Portal)](docs/frontend/03-tenant-screens-and-flows.md) — Chi tiết cổng thông tin Khách thuê: xem hóa đơn, thanh toán VietQR / gửi minh chứng, hợp đồng & thiết bị, báo hỏng, hỏi đáp AI Chatbot.

### Phần 2: Backend (PHP Laravel + MySQL 8.0+)
1. [01 - Kiến trúc Backend, Bảo mật & Cấu hình hệ thống](docs/backend/01-architecture-and-setup.md) — Tech stack, cấu trúc thư mục Laravel, biến môi trường `.env`, Sanctum RBAC, Policies, `DB::transaction`, Soft Deletes.
2. [02 - Thiết kế Cơ sở dữ liệu (17 bảng MySQL & ERD)](docs/backend/02-database-schema-and-migrations.md) — Đặc tả chi tiết 17 bảng (Nhóm A, B, C, D), kiểu dữ liệu, khóa ngoại, ràng buộc `UNIQUE`, index và sơ đồ ERD.
3. [03 - Đặc tả Nghiệp vụ & Service Layer](docs/backend/03-business-logic-and-services.md) — Pseudocode và thuật toán chi tiết cho 10 Business Rules: tạo hợp đồng & cấp tài khoản, chốt điện nước BR-06, tính hóa đơn 4 loại dịch vụ, thanh lý giữa tháng & hoàn cọc âm, Webhook SePay/PayOS idempotent, bảo trì & chống cộng trùng, Gemini AI chỉ đọc, xuất PDF/Excel.
4. [04 - Đặc tả RESTful API Endpoints](docs/backend/04-api-endpoints-specification.md) — Danh sách đầy đủ API `/api/v1/...`, HTTP method, phân quyền, payload validation, response mẫu và mã lỗi nghiệp vụ.

---

## 2. Kiến trúc tổng thể (Decoupled 3-Tier)

```mermaid
flowchart LR
    subgraph Client["1. Tầng Giao diện (React + Tailwind CSS)"]
        AdminUI["Admin Dashboard\n(Web Sidebar + Mobile Tabs)"]
        TenantUI["Tenant Portal\n(Web TopNav + Mobile Tabs)"]
    end

    subgraph Server["2. Tầng Xử lý (PHP Laravel RESTful API)"]
        API["Laravel API v1\n(Sanctum + Policies + Services)"]
        Queue["Laravel Queue\n(Email SMTP, PDF, Webhook)"]
    end

    subgraph Data["3. Tầng Lưu trữ & Tích hợp ngoài"]
        DB[("MySQL 8.0+\n17 bảng InnoDB")]
        Bank["SePay / PayOS\nWebhook & VietQR"]
        SMTP["Email SMTP"]
        AI["Google Gemini API"]
    end

    AdminUI -->|HTTPS JSON + Bearer Token| API
    TenantUI -->|HTTPS JSON + Bearer Token| API
    API --> DB
    API --> Queue
    Queue --> SMTP
    Bank -->|HTTP POST Webhook| API
    API --> AI
```

---

## 3. Phạm vi hệ thống & Các đối tượng sử dụng

### 3.1. Trong phạm vi (In-Scope) vs Ngoài phạm vi (Out-of-Scope)

| Trong phạm vi (Sẽ làm) | Ngoài phạm vi (Không làm) |
| :--- | :--- |
| Quản lý đồng thời nhiều khu trọ / tòa nhà | Không làm trang đăng tin tìm phòng công khai cho khách vãng lai |
| Phân loại Phòng trọ thường & Kiot kinh doanh (bảng giá điện/nước riêng) | Không cho thuê lẻ theo từng giường (mô hình ký túc xá) |
| Cho thuê nguyên phòng, giới hạn số người ở tối đa (`max_occupancy`) | Không hỗ trợ trả góp nhiều lần hoặc cộng dồn nợ sang tháng sau |
| Quản lý danh sách trang thiết bị gắn với từng phòng | Không để AI Chatbot tự tạo phiếu báo hỏng hay sửa đổi dữ liệu |
| Tính tiền dịch vụ theo 4 cách (đồng hồ, phòng, đầu người, số lượng đăng ký) | |
| Thanh lý hợp đồng giữa tháng (tính lẻ theo ngày, khấu trừ & hoàn cọc) | |
| Gửi Email hóa đơn kèm VietQR, hỗ trợ duyệt tay & gạch nợ tự động Webhook | |
| Báo hỏng thiết bị cụ thể & tự cộng tiền sửa vào hóa đơn nếu lỗi do khách | |
| Tích hợp AI Chatbot giải đáp nội quy & tra cứu điện/nước cho khách | |
| Xuất PDF (Hợp đồng, Hóa đơn, Nội quy) & Excel (Tạm trú, Doanh thu, Điện nước) | |

### 3.2. Các đối tượng tương tác (Actors & RBAC)

| Đối tượng | Vai trò hệ thống | Quyền hạn chính |
| :--- | :--- | :--- |
| **Chủ trọ (Admin)** | `LANDLORD` | Toàn quyền CRUD khu trọ, loại phòng, phòng, thiết bị, dịch vụ, nội quy; giữ chỗ đặt cọc; lập/gia hạn/thanh lý hợp đồng; quản lý cư dân & tạm trú; chốt điện nước; phát hành/hủy/duyệt/hoàn tiền hóa đơn; xử lý báo hỏng; xem thống kê & xuất PDF/Excel. |
| **Khách thuê (Đại diện)** | `TENANT` | Đăng nhập bằng tài khoản được cấp qua Email. Xem thông tin phòng, hợp đồng, thiết bị, nội quy; xem ảnh đồng hồ điện nước; thanh toán VietQR hoặc gửi ảnh minh chứng; gửi & theo dõi báo hỏng; chat với AI Chatbot. *(Người ở ghép chỉ lưu hồ sơ cư dân, không cấp tài khoản).* |
| **SePay / PayOS** | External Webhook | Gửi HTTP POST Webhook khi khách chuyển khoản thành công để tự động gạch nợ hóa đơn. |
| **Email SMTP** | External Service | Gửi email cấp tài khoản cho khách mới và gửi hóa đơn kèm VietQR hàng tháng. |
| **Google Gemini API** | External AI | Trả lời câu hỏi của Khách thuê (chỉ đọc nội quy & dữ liệu phòng của chính khách đó) và hỗ trợ Chủ trọ tra cứu/soạn nhắc nợ. |

---

## 4. Tóm tắt 10 Quy tắc vận hành cốt lõi (Business Rules)

| Mã | Tên quy tắc | Ràng buộc cốt lõi |
| :--- | :--- | :--- |
| **BR-01** | Phân cấp & Giá riêng cho Kiot | Cây `Chủ trọ → Khu trọ → Loại phòng → Phòng`. Mỗi `room_types` có `max_occupancy` và bảng giá dịch vụ riêng (`room_type_services`). |
| **BR-02** | Thuê nguyên phòng & Giới hạn người | Mỗi phòng tối đa 1 hợp đồng `ACTIVE` tại một thời điểm. Tổng cư dân `ACTIVE` <= `max_occupancy`; đủ người tự khóa nút thêm. |
| **BR-03** | 4 trạng thái phòng | `AVAILABLE` ↔ `RESERVED` → `OCCUPIED` → `MAINTENANCE`. Chỉ `AVAILABLE` hoặc `RESERVED` được tạo hợp đồng mới. |
| **BR-04** | Khóa cứng đơn giá | `contracts.agreed_rent_price` cố định suốt hợp đồng; `invoice_items` snapshot `unit_price` và `quantity` tại thời điểm xuất hóa đơn. |
| **BR-05** | 4 cách tính dịch vụ | `PER_METER`: `(new - old) × price`; `PER_ROOM`: `1 × price`; `PER_PERSON`: `active_tenants × price`; `PER_QUANTITY`: `registered_qty × price`. |
| **BR-06** | Kế thừa chỉ số theo Phòng | Chỉ số gắn `contract_id`, nhưng `old_index` kỳ mới lấy từ `new_index` gần nhất của `room_id`. Phòng mới cho nhập tay; bắt buộc `new_index >= old_index`. |
| **BR-07** | Thanh toán 100% & Chống trùng HĐ | Thanh toán đủ 100% hóa đơn 1 lần. Mỗi `(contract_id, billing_month, billing_year)` tối đa 1 hóa đơn `MONTHLY` chưa `CANCELLED`. |
| **BR-08** | Thanh lý giữa tháng & Hoàn cọc | Ngày trả `D`: điện/nước chốt thực tế; tiền phòng `(agreed_rent_price / 30) × D`; dịch vụ cố định `< 15` ngày tính 50%, `>= 15` ngày tính 100%; `final_amount = subtotal - deposit_applied` (âm = hoàn cọc → `REFUNDED`). |
| **BR-09** | Tài sản, Bảo trì & Chống tính trùng | Báo hỏng thiết bị cụ thể tự đồng bộ `room_assets.condition_status` (trừ khi `REJECTED`). Lỗi do `TENANT` khi `COMPLETED` tự cộng vào hóa đơn kỳ tới và gắn `invoice_id` để chống cộng trùng. |
| **BR-10** | Xóa an toàn (Soft Delete) | Phòng, dịch vụ, hợp đồng, khu trọ, loại phòng, người dùng, cư dân sử dụng `deleted_at`, không xóa vật lý để bảo toàn lịch sử doanh thu. |
