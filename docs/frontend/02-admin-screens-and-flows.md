# Phần 1.2 — Màn hình & Luồng nghiệp vụ Chủ trọ (Admin Dashboard)

Tài liệu chi tiết toàn bộ màn hình phía **Chủ trọ (`LANDLORD`)** trên cả Web Desktop và Mobile Responsive, đối chiếu đầy đủ 8 phân hệ chức năng (FR-1.x → FR-8.x) và 10 Business Rules (BR-01 → BR-10).

---

## 1. Phân hệ 1: Đăng ký & Đăng nhập Chủ trọ

### 1.1. Màn hình Đăng ký Chủ trọ (`/register`)
- **Mục đích**: Cho phép Chủ trọ tạo tài khoản quản trị mới (FR-1.1). *Hiển thị banner lưu ý: Khách thuê không tự đăng ký tại đây — tài khoản được cấp tự động qua Email khi lập hợp đồng.*
- **Trường form (Zod validation)**:
  - `name` (bắt buộc): Họ và tên Chủ trọ.
  - `email` (bắt buộc, email hợp lệ): Email đăng nhập.
  - `phone` (bắt buộc, SĐT Việt Nam 10 số): Số điện thoại.
  - `first_building_name` (tùy chọn): Tên khu trọ đầu tiên (nếu nhập, Backend tạo sẵn 1 bản ghi `buildings` mặc định).
  - `password` (bắt buộc, tối thiểu 8 ký tự) & `password_confirmation` (khớp mật khẩu).
  - Checkbox đồng ý Điều khoản dịch vụ.
- **API**: `POST /api/v1/auth/register-landlord` → Lưu token, điều hướng vào `/admin/dashboard`.

### 1.2. Màn hình Đăng nhập (`/login`)
- **Trường form**:
  - `login` (Email hoặc Số điện thoại).
  - `password` (có nút ẩn/hiện con mắt).
  - Checkbox `Ghi nhớ đăng nhập` + Link `Quên mật khẩu?`.
- **API**: `POST /api/v1/auth/login` → Tự nhận diện `role` để chuyển hướng.

---

## 2. Phân hệ 2: Tổng quan, Sơ đồ phòng, Khu trọ, Loại phòng & Thiết bị

### 2.1. Tổng quan & Sơ đồ phòng trực quan (`/admin/dashboard` & `/admin/rooms`)
- **Header & Bộ lọc**:
  - Dropdown chọn Khu trọ đang quản lý (`activeBuildingId`).
  - Nút CTA nhanh: `+ Lập hợp đồng mới`, `+ Thêm phòng / Kiot`.
  - Bộ lọc trạng thái: `Tất cả`, `Trống (AVAILABLE)`, `Đã cọc (RESERVED)`, `Đang thuê (OCCUPIED)`, `Bảo trì (MAINTENANCE)`.
  - Bộ lọc tầng (`Tất cả tầng`, `Tầng 1`, `Tầng 2`...) và loại phòng (`Phòng trọ thường`, `Kiot mặt tiền`).
- **4 KPI Cards đầu trang**:
  1. Doanh thu tháng hiện tại (VNĐ, % tăng/giảm so với tháng trước).
  2. Tỷ lệ lấp đầy (`22/25 phòng`, `%`).
  3. Hóa đơn chưa thu (tổng tiền & số phòng).
  4. Hợp đồng sắp hết hạn trong 30 ngày.
- **Lưới thẻ phòng (Room Grid)**:
  - Mỗi card hiển thị: `room_code` (VD: `K01`, `P101`), badge loại (`Kiot KD` hoặc `Phòng trọ`), badge trạng thái màu (BR-03), tên đại diện thuê hoặc ghi chú cọc (`room.note`), sĩ số hiện tại (`2/2 người`), giá niêm yết (`4.500.000 đ`).
  - **Hành động nhanh trên Card / Drawer phải**:
    - Nếu `AVAILABLE`: Nút `Đặt cọc giữ chỗ` (mở modal nhập thông tin người cọc & ngày dọn vào lưu vào `rooms.note`, chuyển `RESERVED`) hoặc nút `Lập hợp đồng`.
    - Nếu `RESERVED`: Nút `Hủy giữ chỗ` (trả về `AVAILABLE`) hoặc `Lập hợp đồng` (chỉ `AVAILABLE`/`RESERVED` mới hiện nút này — BR-03).
    - Chuyển trạng thái `Bảo trì` (`MAINTENANCE`) ↔ `AVAILABLE` (khi phòng không có hợp đồng `ACTIVE`).
- **API**: `GET /api/v1/buildings/{id}/rooms`, `PATCH /api/v1/rooms/{id}/status`.

### 2.2. Chi tiết Phòng & Quản lý Thiết bị (`/admin/rooms/:id`)
- Hiển thị thông số phòng (`floor`, `area`, `price`, `room_type`, `note`), tóm tắt hợp đồng đang hiệu lực (nếu có) và link sang chi tiết hợp đồng.
- **Bảng Thiết bị trong phòng (`room_assets`)**:
  - Tab lọc: `Tất cả`, `Tốt (GOOD)`, `Hư hỏng (DAMAGED)`, `Đang sửa (REPAIRING)`.
  - Cột: Tên thiết bị, Mã Serial (`serial_code`), Số lượng (`quantity`), Tình trạng (`condition_status`), Ghi chú chi tiết.
  - Modal Thêm/Sửa/Xóa thiết bị: `POST /api/v1/rooms/{id}/assets`, `PUT /api/v1/room-assets/{id}`, `DELETE /api/v1/room-assets/{id}`.

### 2.3. Quản lý Khu trọ, Loại phòng & Bảng giá Kiot (`/admin/buildings`)
- **Thông tin Khu trọ (FR-2.1)**:
  - Modal/Form chỉnh sửa: `name`, `address`, `total_floors`, `billing_day` (ngày chốt sổ 1–28), `due_days` (số ngày hạn đóng tiền), cấu hình VietQR (`bank_code`, `bank_account_no`, `bank_account_name`).
- **Danh sách Loại phòng (`room_types`)**:
  - Card hiển thị: Tên loại phòng (VD: `Phòng đơn tiêu chuẩn`, `Phòng đôi gác lửng`, `Kiot mặt tiền`), `max_occupancy`, `base_price`, số phòng thuộc loại này.
  - Modal Thêm/Sửa Loại phòng: `POST /api/v1/buildings/{id}/room-types`, `PUT /api/v1/room-types/{id}`.
- **Ma trận Bảng giá Dịch vụ riêng theo Loại phòng (`room_type_services` — BR-01)**:
  - Bảng so sánh trực tiếp đơn giá giữa các loại phòng (hàng = Dịch vụ: Điện, Nước, Wifi, Rác, Gửi xe; cột = từng Loại phòng).
  - Cho phép nhập trực tiếp đơn giá khác nhau (VD: Điện phòng thường `3.500 đ/kWh` vs Điện Kiot `4.500 đ/kWh`) và nhấn `Lưu bảng giá dịch vụ` (`PUT /api/v1/room-types/{id}/service-prices`).

### 2.4. Soạn thảo Nội quy Khu trọ (`/admin/rules`)
- Rich-text / Markdown editor chỉnh sửa `buildings.rules_content` (FR-2.1).
- Card bên phải: **Trạng thái tri thức Trợ lý AI** (hiển thị lần cập nhật cuối, số ký tự, tóm tắt giờ đóng cổng/giờ Kiot/ngày chốt số và hộp mô phỏng trích dẫn AI).
- Nút `In bảng nội quy (PDF)` và `Lưu & Cập nhật nội quy` (`PUT /api/v1/buildings/{id}/rules`).

---

## 3. Phân hệ 3: Quản lý Hợp đồng & Cư dân

### 3.1. Danh sách Hợp đồng & Cư dân (`/admin/contracts`)
- **Tabs trạng thái**: `Tất cả`, `Đang hiệu lực (ACTIVE)`, `Sắp hết hạn (<= 30 ngày)`, `Hết hạn (EXPIRED)`, `Đã thanh lý (TERMINATED)`.
- Tìm kiếm theo mã hợp đồng (`HD...`), số phòng, họ tên, SĐT.
- **Bảng / Master-Detail**:
  - Cột: Mã HĐ / Phòng, Người đại diện (SĐT), Thời hạn (`start_date` - `end_date`), Giá chốt (`agreed_rent_price`) & Cọc (`deposit_amount`), Sĩ số & Trạng thái tạm trú (`2/2 • Đủ tạm trú`).
  - Panel chi tiết bên phải: nút `Xuất HĐ PDF`, `Gia hạn hợp đồng`, `Thanh lý trả phòng`, danh sách cư dân trong hợp đồng và ghi chú bàn giao (`handover_note`).

### 3.2. Tạo Hợp đồng mới & Cấp tài khoản (`/admin/contracts/create`)
- **Cột trái — Thông tin Phòng & Hợp đồng**:
  - Dropdown chọn phòng (chỉ liệt kê phòng `AVAILABLE` hoặc `RESERVED` — BR-03).
  - `start_date`, `end_date`, `agreed_rent_price` (mặc định điền `room.price`, khóa cứng trên HĐ theo BR-04), `deposit_amount`.
  - Đăng ký dịch vụ theo số lượng (`contract_services`): stepper +/- cho `Gửi xe máy` (tự nhân đơn giá hiển thị tạm tính).
  - `handover_note`: Ghi chú bàn giao tài sản lúc nhận phòng.
- **Cột trái (dưới) — Người đại diện ký hợp đồng**:
  - `full_name`, `email` (để cấp tài khoản & nhận hóa đơn), `phone`, `identity_card` (CCCD), `date_of_birth`, `hometown`, switch `is_temp_registered` (Đã khai báo tạm trú).
  - Nút `+ Thêm người ở ghép ngay` (kiểm tra `số người <= max_occupancy` — BR-02).
- **Cột phải — Xem trước cấp tài khoản tự động (SMTP Preview)**:
  - Hiển thị trước: Vai trò `TENANT`, Tên đăng nhập (`email` / `phone`), Mật khẩu khởi tạo ngẫu nhiên 8 ký tự, nội dung mẫu email sẽ gửi.
- **Sau khi nhấn `Lưu hợp đồng & Gửi tài khoản` (`POST /api/v1/contracts`)**:
  - Hiển thị màn hình xác nhận thành công: phòng chuyển `OCCUPIED`, có nút `Sao chép thông tin gửi Zalo`, `Xuất & In HĐ PDF`, `Xem chi tiết Hợp đồng`.

### 3.3. Quản lý Cư dân & Tài khoản Khách thuê (`/admin/tenants`)
- Tabs: `Tất cả cư dân`, `Người đại diện - Có tài khoản`, `Người ở ghép`, `Chưa khai báo tạm trú`.
- Hiển thị tình trạng tài khoản (`is_active`: Đang hoạt động / Đã khóa), nút:
  - Bật/tắt khóa tài khoản (`PATCH /api/v1/users/{id}/toggle-active`).
  - Cấp lại mật khẩu mới & gửi Email (`POST /api/v1/users/{id}/reset-password`).
  - Cập nhật trạng thái khai báo tạm trú (`PATCH /api/v1/tenants/{id}`).
  - **Modal Thêm người ở ghép** (`POST /api/v1/contracts/{id}/tenants`): hiển thị thanh sức chứa `1/2 → 2/2 người`; **tự động khóa nút Thêm** khi `active_tenants === max_occupancy` (BR-02).
  - **Ghi nhận người ở ghép rời đi**: nút `Ghi nhận rời đi` → nhập `left_at` (`PATCH /api/v1/contract-tenants/{id}/leave`), chuyển sang `LEFT` và mở lại chỗ trống.
- Nút `Xuất Excel Tạm trú (Công an)` ở góc trên.

### 3.4. Thanh lý Hợp đồng & Hoàn cọc (`/admin/contracts/:id/checkout`)
- **Bước 1 — Nhập thông số trả phòng**:
  - Chọn `actual_end_date` (hiển thị tự động số ngày ở thực tế `D` trong tháng).
  - Nhập chỉ số điện/nước chốt cuối (`CHECKOUT`, bắt buộc `>= old_index`), hiển thị tiêu thụ phát sinh.
  - Kiểm kê tài sản phòng (`room_assets` danh sách đọc lại để đối chiếu) và ô nhập `compensation_amount` (Phí đền bù hư hỏng phát sinh nếu có).
- **Bước 2 — Phiếu quyết toán trả phòng (Checkout Preview — Realtime qua `POST /api/v1/contracts/{id}/checkout-preview`)**:
  - Hiển thị chi tiết từng dòng:
    1. Tiền phòng lẻ `D` ngày: `(agreed_rent_price / 30) × D`.
    2. Điện chốt cuối & Nước chốt cuối.
    3. Phí dịch vụ cố định (hiển thị rõ badge `Tính 50% (< 15 ngày)` hoặc `Tính 100% (>= 15 ngày)` — BR-08).
    4. Phí sửa chữa sự cố chưa hạch toán (`maintenance_requests` lỗi khách, `invoice_id IS NULL`).
    5. Phí đền bù hư hỏng (nếu > 0).
    6. Tổng chi phí kỳ cuối (`subtotal_amount`) trừ đi Tiền cọc ban đầu (`deposit_applied`).
  - **Trường hợp `final_amount < 0`**: Highlight hộp màu đỏ/xanh dương `"Số tiền Chủ trọ hoàn trả lại khách: -1.488.000 đ (Tiền cọc thừa)"`.
- **Bước 3 — Xác nhận**:
  - Nhấn `Xác nhận thanh lý & Xuất hóa đơn` (`POST /api/v1/contracts/{id}/checkout`).
  - Nếu hóa đơn thanh lý có `final_amount < 0`, hiển thị nút `Xác nhận đã hoàn tiền cọc` (`POST /api/v1/invoices/{id}/confirm-refund`) để ghi nhận giao dịch âm và chuyển trạng thái hóa đơn thành `REFUNDED`.

---

## 4. Phân hệ 4: Dịch vụ & Chốt chỉ số Điện/Nước

### 4.1. Danh mục Dịch vụ (`/admin/utilities/services`)
- Bảng liệt kê dịch vụ theo khu trọ (`services`): Tên dịch vụ, Cách tính (`PER_METER`, `PER_ROOM`, `PER_PERSON`, `PER_QUANTITY` — BR-05), Đơn vị hiển thị (`kWh`, `m³`, `Phòng`, `Người`, `Xe`), Giá phòng chuẩn vs Giá Kiot.
- Modal Thêm/Sửa dịch vụ (`POST /api/v1/buildings/{id}/services`), nút Xóa mềm (BR-10).

### 4.2. Bảng chốt chỉ số Điện/Nước hàng tháng (`/admin/utilities/readings`)
- Thanh điều khiển: Chọn Tháng/Năm, hiển thị tiến độ `Đã chốt: 24/27 phòng`, nút `Nhập nhanh từ Excel`, nút CTA `Lưu chỉ số & Lập hóa đơn`.
- Tabs lọc: `Tất cả tầng`, `Tầng 1`, `Chưa nhập số`, `Có cảnh báo lỗi`.
- **Bảng nhập hàng loạt**:
  - Cột: Phòng / Loại giá (hiển thị badge Giá KD vs Giá thường), Điện (`old_index` khóa nếu đã có lịch sử theo `room_id`, cho nhập tay nếu phòng mới chưa từng chốt — BR-06; input `new_index`; tính realtime `Tiêu thụ × Đơn giá`), Nước (`old_index`, input `new_index`, thành tiền).
  - Validate inline ngay khi gõ: nếu `new_index < old_index` viền input chuyển đỏ và hiện dòng cảnh báo `"Lỗi BR-06: Số mới phải >= số cũ (980)"`.
- **Panel phải — Ảnh chụp đồng hồ đối chiếu**:
  - Chọn dòng phòng nào thì panel phải cho phép upload/thay ảnh đồng hồ Điện và Nước (`meter_image_url`), giúp khách thuê mở app đối chiếu minh bạch.
- **API**: `GET /api/v1/buildings/{id}/meter-readings`, `POST /api/v1/meter-readings/bulk`, `POST /api/v1/meter-readings/import`.

---

## 5. Phân hệ 5: Hóa đơn, VietQR & Sổ cái Giao dịch

### 5.1. Quản lý Hóa đơn & Duyệt thanh toán (`/admin/invoices`)
- **Thanh công cụ**: Chọn kỳ (`Tháng 12/2026`), Tổng phải thu / Đã thu, nút `Gửi nhắc nợ Email hàng loạt`, nút `Phát hành Hóa đơn tự động` (`POST /api/v1/buildings/{id}/invoices/generate-monthly` — chống tạo trùng BR-07).
- **Tabs lọc**: `Tất cả`, `Chờ duyệt thủ công`, `Chưa thanh toán (UNPAID)`, `Quá hạn`, `Đã thanh toán (PAID)`, `Đã hủy (CANCELLED)`.
- **Panel chi tiết Hóa đơn bên phải**:
  - Hiển thị danh sách dòng tiền `invoice_items` (đã snapshot `unit_price × quantity`).
  - Nút `Hủy hóa đơn` (chỉ hiện với `UNPAID` để sửa lại chỉ số điện nước và xuất lại — FR-5.1).
  - Nút `Tải PDF Hóa đơn (có VietQR)`.
  - **Khu vực Xác nhận thu tiền (2 lựa chọn)**:
    - Nếu khách đã gửi ảnh minh chứng chuyển khoản ngoài QR: hiển thị ảnh biên lai phóng to + nút `Từ chối / Yêu cầu gửi lại` và `Duyệt & Gạch nợ đủ 100%`.
    - Nếu khách đóng tiền mặt trực tiếp: nút `Xác nhận thu tiền mặt` mở modal chọn `CASH` / `MANUAL_TRANSFER`, thời điểm nhận, ghi chú (`POST /api/v1/invoices/{id}/confirm-payment`).
  - Nếu là hóa đơn thanh lý âm tiền (`final_amount < 0` & `UNPAID`): hiện nút `Xác nhận đã hoàn tiền cọc`.

### 5.2. Sổ cái Giao dịch Tài chính (`/admin/transactions`)
- Bảng đọc dữ liệu từ `payment_transactions`: `transaction_code` (Unique: `SEPAY-...`, `CASH-...`, `MANUAL-...`, `REFUND-...`), `invoice_code`, Phòng/Khách, Số tiền (xanh dương `+` khi thu, đỏ `-` khi hoàn cọc), Kênh thanh toán (`AUTO_WEBHOOK`, `CASH`, `MANUAL_TRANSFER`), Thời gian & Người xác nhận.

---

## 6. Phân hệ 6: Quản lý Báo hỏng & Sửa chữa Sự cố (`/admin/maintenance`)

- **Tabs trạng thái**: `Tất cả`, `Chờ xử lý (PENDING)`, `Đang sửa (IN_PROGRESS)`, `Hoàn thành (COMPLETED)`, `Từ chối (REJECTED)`.
- Nút `+ Tạo phiếu bảo trì chủ động` (trường hợp Chủ trọ tự phát hiện hỏng hóc).
- **Panel chi tiết xử lý phiếu**:
  - Thông tin phòng, người báo, thiết bị cụ thể (`room_assets.name` + `serial_code`), mô tả, ảnh hiện trạng (click để phóng to).
  - Cập nhật trạng thái: `Tiếp nhận sửa (IN_PROGRESS)`, `Từ chối (REJECTED)` (bắt buộc nhập lý do — thiết bị tự trả về trạng thái gốc theo BR-09), hoặc `Hoàn thành sửa chữa (COMPLETED)`.
  - **Phân định trách nhiệm chi phí khi Hoàn thành (BR-09)**:
    - Radio 2 lựa chọn: `Chủ trọ chịu phí (0 đ / Hao mòn tự nhiên)` hoặc `Khách thuê chịu phí`.
    - Nếu chọn Khách thuê chịu: mở ô nhập `actual_cost` (VNĐ) kèm banner thông báo: *"Hệ thống tự động gộp khoản phí này vào hóa đơn kỳ tiếp theo và gắn `invoice_id` để chống tính trùng"*.
- **API**: `GET /api/v1/maintenance-requests`, `PATCH /api/v1/maintenance-requests/{id}/status`.

---

## 7. Phân hệ 7: Trợ lý Điều hành Gemini AI (`/admin/assistant`)

- Giao diện chat dành cho Chủ trọ (FR-7 mở rộng theo mockup):
  - **Cột trái**: Phạm vi dữ liệu (`Khu trọ đang chọn`) và các nút **Gợi ý tác vụ nhanh**:
    - `Tổng hợp các phòng chưa đóng tiền hoặc quá hạn tháng này`
    - `Soạn tin nhắn nhắc nợ lịch sự gửi Zalo/Email cho khách quá hạn`
    - `Kiểm tra danh sách hợp đồng sắp hết hạn trong 30 ngày tới`
    - `Phát hiện phòng có mức tiêu thụ điện tăng đột biến`
  - **Khung chat chính**: Trả về bảng tóm tắt phòng quá hạn và khung mẫu tin nhắn có nút `Sao chép tin nhắn` và `Gửi nhắc nợ qua Email ngay`.
- **API**: `POST /api/v1/chatbot/landlord/ask`, `GET /api/v1/chatbot/messages`.

---

## 8. Phân hệ 8: Thống kê & Trung tâm Xuất PDF / Excel

### 8.1. Màn hình Thống kê Thu & Vận hành (`/admin/reports`)
- **Tabs con**: `Tổng quan Thống kê` | `Trung tâm Xuất PDF / Excel`.
- **Biểu đồ & KPI (FR-8.1)**:
  - 4 KPI: Tổng doanh thu tháng (đã trừ khoản hoàn cọc), Tỷ lệ thu tiền dứt điểm (BR-07), Tỷ lệ lấp đầy (phân rã Đang thuê / Đã cọc / Trống / Bảo trì), Chi phí bảo trì & sửa chữa (tách phần Chủ trọ chịu vs Thu lại từ khách).
  - **Bar Chart 6 tháng gần nhất** (Recharts): So sánh doanh thu `Phòng trọ` vs `Kiot mặt tiền`.
  - **Donut Chart**: Cơ cấu trạng thái hóa đơn tháng hiện tại (`Đã thu VietQR`, `Đã thu duyệt tay`, `Chưa thanh toán`, `Quá hạn`).
  - **Bảng phân bổ Doanh thu theo Loại phòng & Danh sách HĐ sắp hết hạn 30 ngày**.

### 8.2. Trung tâm Xuất File PDF & Excel (`/admin/reports/exports`)
- **Khối 1 — Xuất Bảng tính Excel (`.xlsx`)**:
  1. `Danh sách Khai báo Tạm trú (Mẫu nộp Công an)`: lọc theo khu trọ / tất cả cư dân `ACTIVE` (đủ CCCD, ngày sinh, quê quán, phòng). Kèm bảng xem trước dữ liệu ngay bên dưới.
  2. `Báo cáo Doanh thu, Tiền cọc & Công nợ chi tiết`: chọn Tháng/Năm.
  3. `Bảng tổng hợp Chỉ số Điện / Nước & Phí dịch vụ`: chọn Kỳ chốt.
- **Khối 2 — Xuất Tài liệu PDF chuẩn A4 (`.pdf`)**:
  1. `In hàng loạt Hóa đơn Thu tiền & Mã VietQR`: chọn kỳ tháng.
  2. `Xuất Hợp đồng Thuê Phòng / Kiot chuẩn A4`: chọn hợp đồng từ dropdown.
  3. `Bảng Nội quy Khu trọ & Kiot (A4)`: in dán bảng tin.
