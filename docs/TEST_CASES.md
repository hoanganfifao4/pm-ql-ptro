# Bộ Test Case Hệ thống Quản lý Nhà trọ Thông minh (SmartStay Kiot)

Tài liệu tổng hợp bộ **Test Case kiểm thử chức năng, nghiệp vụ (BR-01 → BR-10) và bảo mật** cho cả **Frontend (ReactJS)** và **Backend (Laravel API + Supabase PostgreSQL)**.

- **Quy ước mức độ ưu tiên**:
  - `P0 (Critical)`: Nghiệp vụ cốt lõi, tính tiền, giao dịch tài chính, bảo mật phân quyền — bắt buộc Pass 100%.
  - `P1 (High)`: Nghiệp vụ vận hành hằng ngày, xuất file, AI Chatbot.
  - `P2 (Medium)`: UI/UX phụ trợ, lọc/tìm kiếm, validation biên.

---

## 1. Phân hệ 1: Đăng nhập, Đăng ký & Phân quyền (FR-1.1, FR-1.2)

| ID | Quy tắc | Tên Test Case | Điều kiện tiên quyết | Các bước thực hiện | Kết quả kỳ vọng | Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-01** | FR-1.1 | Đăng ký Chủ trọ mới thành công | Email & SĐT chưa tồn tại | 1. Mở `/register`<br>2. Nhập họ tên, email, SĐT, tên khu trọ đầu tiên, mật khẩu ≥ 8 ký tự<br>3. Bấm **Đăng ký tài khoản Chủ trọ** | - Tạo `users` (`role = landlord`), tạo `buildings` mặc định.<br>- Trả token Sanctum, điều hướng vào `/admin/dashboard`. | P0 |
| **TC-02** | FR-1.1 | Đăng ký Chủ trọ trùng Email / SĐT | Đã có user với email/SĐT đó | 1. Mở `/register`<br>2. Nhập email hoặc SĐT đã tồn tại<br>3. Submit form | - API trả `422`, hiển thị thông báo lỗi tiếng Việt dưới ô input.<br>- Không tạo bản ghi mới. | P1 |
| **TC-03** | FR-1.1 | Đăng nhập bằng Email hoặc SĐT (Chủ trọ & Khách thuê) | Có 1 tài khoản `landlord` và 1 tài khoản `tenant` đang `is_active = true` | 1. Mở `/login`<br>2. Đăng nhập bằng SĐT của Chủ trọ → kiểm tra điều hướng<br>3. Đăng xuất, đăng nhập bằng Email của Khách thuê | - Chủ trọ vào `/admin/dashboard`.<br>- Khách thuê vào `/tenant/invoices`. | P0 |
| **TC-04** | Security | Chặn tài khoản bị khóa (`is_active = false`) | Tài khoản `tenant` bị Chủ trọ khóa | 1. Mở `/login`, nhập đúng tài khoản & mật khẩu của khách bị khóa<br>2. Nếu đang có token cũ, gọi API `/api/v1/tenant/invoices` | - API trả `403` (`ACCOUNT_DISABLED`).<br>- Token cũ bị thu hồi, không truy cập được dữ liệu. | P0 |
| **TC-05** | RBAC | Chặn truy cập chéo vai trò (Tenant vào trang Admin & ngược lại) | Đang đăng nhập bằng tài khoản `tenant` | 1. Gõ trực tiếp URL `/admin/dashboard` trên trình duyệt<br>2. Gọi API `GET /api/v1/landlord/buildings` bằng token của `tenant` | - Frontend tự redirect về `/tenant/invoices`.<br>- Backend trả `403 Forbidden` (`FORBIDDEN_ROLE`). | P0 |

---

## 2. Phân hệ 2: Khu trọ, Loại phòng, Phòng & Thiết bị (FR-2.1 → FR-2.4, BR-01, BR-03)

| ID | Quy tắc | Tên Test Case | Điều kiện tiên quyết | Các bước thực hiện | Kết quả kỳ vọng | Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-06** | BR-01 | Thiết lập bảng giá điện/nước riêng cho Phòng thường và Kiot | Đã có Khu trọ + dịch vụ `Điện`, `Nước` + 2 loại phòng (`Phòng đơn`, `Kiot mặt tiền`) | 1. Vào **Khu trọ & Loại phòng**<br>2. Nhập Điện `Phòng đơn = 3.500`, Điện `Kiot = 4.500`<br>3. Bấm **Lưu bảng giá dịch vụ** | - Lưu thành công vào `room_type_services`.<br>- Tải lại trang vẫn giữ đúng giá khác biệt giữa 2 loại phòng. | P0 |
| **TC-07** | FR-2.3 | Chống trùng mã phòng trong cùng một khu trọ | Khu trọ A đã có phòng `P101` | 1. Tại Khu trọ A, thêm phòng mới mã `P101` | - API trả `422`, báo trùng `room_code` trong khu trọ (`UNIQUE(building_id, room_code)`).<br>- Khu trọ B vẫn tạo được `P101`. | P1 |
| **TC-08** | BR-03 | Luồng đặt cọc giữ chỗ & hủy giữ chỗ (`available` ↔ `reserved`) | Phòng `P102` đang `available` | 1. Chọn `P102` → bấm **Đặt cọc giữ chỗ**, nhập tên khách & ngày vào<br>2. Kiểm tra trạng thái, sau đó bấm **Hủy giữ chỗ** | - Bước 1: `status = reserved`, lưu ghi chú vào `rooms.note`.<br>- Bước 2: quay lại `available`, xóa ghi chú cọc. | P1 |
| **TC-09** | BR-03 | Không cho đổi trạng thái phòng đang có hợp đồng hiệu lực | Phòng `P101` đang `occupied` (có HĐ `active`) | 1. Gọi API `PATCH /api/v1/landlord/rooms/{id}/status` chuyển sang `available` hoặc `maintenance` | - Trả `422` (`ROOM_OCCUPIED_BY_ACTIVE_CONTRACT`), bắt buộc phải thanh lý hợp đồng trước. | P0 |
| **TC-10** | BR-10 | Xóa mềm phòng / dịch vụ / khu trọ | Phòng `P103` đã từng có hợp đồng cũ đã thanh lý | 1. Bấm **Xóa mềm** phòng `P103` | - Phòng ẩn khỏi danh sách phòng đang quản lý (`deleted_at != null`).<br>- Dữ liệu hóa đơn/doanh thu cũ của `P103` vẫn xem & thống kê bình thường. | P1 |

---

## 3. Phân hệ 3: Hợp đồng, Cư dân & Thanh lý giữa tháng (FR-1.2, FR-3.1 → FR-3.3, BR-02, BR-04, BR-08)

| ID | Quy tắc | Tên Test Case | Điều kiện tiên quyết | Các bước thực hiện | Kết quả kỳ vọng | Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-11** | FR-1.2, BR-03 | Lập hợp đồng mới & tự động cấp tài khoản khách thuê | Phòng `K01` đang `available` hoặc `reserved` | 1. Vào **Lập hợp đồng mới**, chọn `K01`<br>2. Nhập giá chốt `6.000.000`, cọc `12.000.000`, xe máy `2`, thông tin người đại diện<br>3. Bấm **Lưu hợp đồng & Gửi tài khoản** | - Phòng `K01` chuyển `occupied`.<br>- Tạo `contracts` (`active`), `tenants`, `contract_tenants`, `contract_services` và `users` (`role = tenant`).<br>- Hiển thị mật khẩu tạm thời & gửi email SMTP. | P0 |
| **TC-12** | BR-02, BR-03 | Chặn lập hợp đồng thứ 2 trên phòng đang thuê | Phòng `K01` đang `occupied` | 1. Gọi `POST /api/v1/landlord/contracts` với `room_id` của `K01` | - API trả `422` (`BR_03_INVALID_ROOM_STATUS` / `BR_02_ACTIVE_CONTRACT_EXISTS`), không tạo HĐ trùng. | P0 |
| **TC-13** | BR-02 | Khóa cứng giới hạn người ở tối đa (`max_occupancy`) | Phòng `P101` (`max_occupancy = 2`) đã có 1 đại diện + 1 người ở ghép (`2/2`) | 1. Mở modal **Thêm người ở ghép** cho `P101`<br>2. Thử gọi API `POST /api/v1/landlord/contracts/{id}/tenants` | - UI hiển thị `[ĐÃ ĐỦ]` và khóa nút thêm.<br>- API trả `422` (`BR_02_MAX_OCCUPANCY_REACHED`). | P0 |
| **TC-14** | FR-3.2 | Ghi nhận người ở ghép rời đi & mở lại chỗ trống | Phòng `P101` đang `2/2` người | 1. Tại **Cư dân & Tài khoản**, bấm **Rời đi** cho người ở ghép | - `contract_tenants.status = left`, cập nhật `left_at`.<br>- Sức chứa về `1/2`, mở lại quyền thêm người mới.<br>- Kỳ hóa đơn sau dịch vụ `per_person` tự tính theo 1 người. | P0 |
| **TC-15** | FR-3.2 | Chặn ghi nhận rời đi lẻ đối với Người đại diện hợp đồng | Chọn người có `is_representative = true` | 1. Gọi `PATCH /api/v1/landlord/contract-tenants/{id}/leave` | - API trả `422` (`REPRESENTATIVE_CANNOT_LEAVE`), yêu cầu phải thực hiện Thanh lý hợp đồng. | P1 |
| **TC-16** | BR-04 | Khóa cứng giá thuê trên Hợp đồng khi đổi giá phòng | HĐ đang hiệu lực với `agreed_rent_price = 3.500.000` | 1. Chủ trọ sửa giá niêm yết của phòng `rooms.price = 4.000.000`<br>2. Phát hành hóa đơn tháng mới | - Hóa đơn mới vẫn tính tiền phòng theo `3.500.000 đ` (không bị tăng theo giá niêm yết). | P0 |
| **TC-17** | BR-08 | Thanh lý hợp đồng giữa tháng `< 15` ngày & Hoàn cọc âm | HĐ giá `3.000.000`, cọc `3.000.000`, Wifi `150.000/phòng`, Rác `50.000/người`. Trả phòng ngày `12` (`D = 12 < 15`) | 1. Vào **Thanh lý trả phòng**, chọn ngày `12`, nhập điện/nước chốt cuối<br>2. Bấm **Tính thử bảng quyết toán**<br>3. Bấm **Xác nhận thanh lý**, sau đó bấm **Xác nhận đã hoàn tiền cọc** | - Tiền phòng: `(3.000.000 / 30) * 12 = 1.200.000 đ`.<br>- Wifi tính 50% (`75.000 đ`), Rác tính 50% (`25.000 đ`).<br>- `final_amount = subtotal - 3.000.000` mang giá trị âm.<br>- Hợp đồng → `terminated`, cư dân → `left`, phòng → `available`.<br>- Sau khi bấm Hoàn cọc: tạo giao dịch âm trong `payment_transactions`, hóa đơn → `refunded`. | P0 |
| **TC-18** | BR-08 | Thanh lý hợp đồng giữa tháng `>= 15` ngày | HĐ trả phòng ngày `18` (`D = 18 >= 15`) | 1. Thực hiện **Tính thử bảng quyết toán** với ngày `18` | - Tiền phòng tính đúng 18 ngày.<br>- Phí dịch vụ cố định (`per_room`, `per_person`, `fixed`) tính **100%** tháng đó. | P0 |

---

## 4. Phân hệ 4: Dịch vụ & Chốt chỉ số Điện/Nước (FR-4.1, FR-4.2, BR-05, BR-06)

| ID | Quy tắc | Tên Test Case | Điều kiện tiên quyết | Các bước thực hiện | Kết quả kỳ vọng | Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-19** | BR-06 | Kế thừa chỉ số cũ liên tục qua 2 đời khách thuê cùng phòng | Khách A thuê `P101` chốt cuối `move_out` điện = `1480`. Khách B mới ký HĐ vào `P101` | 1. Mở **Chốt chỉ số Điện/Nước** cho tháng mới của `P101` | - Ô `old_index` của Khách B tự động điền `1480` (lấy theo `room_id`) và khóa không cho sửa bừa. | P0 |
| **TC-20** | BR-06 | Phòng mới chưa từng chốt số cho phép nhập tay `old_index` | Phòng mới tạo chưa có bản ghi `meter_readings` nào | 1. Mở **Chốt chỉ số Điện/Nước** | - Ô `old_index` cho phép nhập tay chỉ số ban đầu trên đồng hồ (`has_history = false`). | P1 |
| **TC-21** | BR-06 | Chặn nhập chỉ số mới nhỏ hơn chỉ số cũ | Phòng `P102` có `old_index = 980` | 1. Nhập `new_index = 950`<br>2. Bấm **Lưu bảng chỉ số** | - Frontend cảnh báo đỏ inline ngay dưới ô nhập.<br>- Backend trả `422` (`BR_06_INVALID_METER_INDEX`) và ràng buộc DB `CHECK (new_index >= old_index)` chặn lưu. | P0 |
| **TC-22** | FR-4.2 | Upload ảnh chụp đồng hồ & Nhập hàng loạt từ Excel | Đã lưu chỉ số tháng cho phòng | 1. Bấm **Tải ảnh đồng hồ** cho `K01` (file JPG < 5MB)<br>2. Thử **Nhập Excel** bảng chỉ số `.xlsx` | - Ảnh lưu vào storage, khách thuê xem được ảnh đối chiếu.<br>- Dữ liệu từ Excel cập nhật đúng từng phòng/dịch vụ. | P1 |

---

## 5. Phân hệ 5: Hóa đơn, VietQR & Thanh toán 2 lựa chọn (FR-5.1 → FR-5.4, BR-07)

| ID | Quy tắc | Tên Test Case | Điều kiện tiên quyết | Các bước thực hiện | Kết quả kỳ vọng | Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-23** | BR-05, BR-07 | Phát hành hóa đơn tháng đủ 4 cách tính & gửi Email VietQR | Đã chốt điện/nước tháng `12/2026` cho các phòng `active` | 1. Vào **Hóa đơn & VietQR**, bấm **Phát hành Hóa đơn tháng**<br>2. Kiểm tra `invoice_items` của Kiot `K01` và phòng thường `P101` | - Kiot tính điện giá `4.500`, phòng thường tính `3.500`.<br>- Gửi xe nhân đúng `contract_services.quantity`.<br>- Rác nhân đúng số người `active`.<br>- Snapshot đơn giá & số lượng vào `invoice_items`. | P0 |
| **TC-24** | BR-07 | Chống tạo trùng hóa đơn tháng (bấm nhầm 2 lần) | Hợp đồng `HD2026001` đã có hóa đơn tháng `12/2026` trạng thái `unpaid` | 1. Bấm **Phát hành Hóa đơn tháng** thêm lần nữa cho tháng `12/2026` | - Hệ thống bỏ qua hợp đồng đã có HĐ hợp lệ, báo danh sách skipped (không sinh HĐ trùng). | P0 |
| **TC-25** | FR-5.1 | Hủy hóa đơn nhập sai & phát hành lại | Hóa đơn `HD202612P101` đang `unpaid` nhưng chốt sai số điện | 1. Bấm **Hủy hóa đơn** trên `HD202612P101`<br>2. Sửa lại số điện ở bảng chốt số<br>3. Phát hành lại hóa đơn tháng `12/2026` | - Hóa đơn cũ chuyển `cancelled`, các phiếu sửa chữa gắn với nó được gỡ `invoice_id = null`.<br>- Phát hành lại thành công hóa đơn mới (mã mới có hậu tố `R2`), tính lại đúng số điện & phí sửa chữa. | P0 |
| **TC-26** | FR-5.4, BR-07 | Gạch nợ tự động qua Webhook SePay/PayOS & Chống cộng trùng (Idempotency) | Hóa đơn `HD202612K01` `unpaid` số tiền `6.245.000 đ` | 1. Gửi `POST /api/v1/webhooks/payment` hợp lệ với `content: "Thanh toan HD202612K01"`, `transferAmount: 6245000`, `id: "SEPAY-9928174"`<br>2. Gửi lại chính request Webhook đó lần thứ 2 | - Lần 1: tạo 1 dòng `payment_transactions` (`auto_webhook`), hóa đơn → `paid`. Tenant Portal đang polling tự nhảy sang màn hình **Thanh toán thành công**.<br>- Lần 2: hệ thống nhận diện trùng `transaction_code`, trả `200 OK` (`idempotent: true`), KHÔNG tạo giao dịch thứ 2. | P0 |
| **TC-27** | BR-07 | Từ chối gạch nợ Webhook khi chuyển thiếu tiền | Hóa đơn `HD202612K01` `unpaid` số tiền `6.245.000 đ` | 1. Gửi Webhook với `transferAmount: 5000000` (thiếu tiền) | - Hệ thống không gạch nợ (`processed: false`), hóa đơn giữ nguyên `unpaid` theo quy định thanh toán 100% BR-07. | P0 |
| **TC-28** | Security | Chặn Webhook giả mạo sai chữ ký / API Key | Cấu hình `SEPAY_WEBHOOK_API_KEY` trong `.env` | 1. Gửi `POST /api/v1/webhooks/payment` thiếu header hoặc sai `Apikey` | - Middleware trả `401` (`INVALID_WEBHOOK_SIGNATURE`). | P0 |
| **TC-29** | FR-5.3 | Thanh toán Lựa chọn 2: Khách gửi ảnh bill → Chủ trọ duyệt hoặc từ chối | Hóa đơn `unpaid` | 1. Tại Tenant Portal, chọn tab **2. Tiền mặt / Tải ảnh bill**, upload ảnh biên lai<br>2. Tại Admin, kiểm tra ảnh & bấm **Duyệt gạch nợ 100%** (hoặc test nhánh **Từ chối ảnh**) | - Khi duyệt: tạo `payment_transactions` (`manual_transfer`), hóa đơn → `paid`.<br>- Khi từ chối: xóa `payment_proof_url`, hóa đơn vẫn `unpaid`. | P0 |

---

## 6. Phân hệ 6: Báo hỏng & Sửa chữa Sự cố (FR-6.1, FR-6.2, BR-09)

| ID | Quy tắc | Tên Test Case | Điều kiện tiên quyết | Các bước thực hiện | Kết quả kỳ vọng | Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-30** | FR-6.1, BR-09 | Khách gửi báo hỏng thiết bị cụ thể & đồng bộ trạng thái | Phòng `P101` có thiết bị `Máy lạnh Panasonic` trạng thái `good` | 1. Khách thuê vào Tab **Báo hỏng**, chọn `Máy lạnh Panasonic`, nhập mô tả + ảnh → Gửi | - Tạo `maintenance_requests` (`pending`).<br>- Thiết bị `Máy lạnh Panasonic` tự đổi sang `damaged`. | P0 |
| **TC-31** | BR-09 | Chủ trọ tiếp nhận → hoàn thành (Khách chịu phí) & cộng vào hóa đơn kỳ tới KHÔNG TRÙNG | Có phiếu báo hỏng `pending` gắn thiết bị phòng `P101` | 1. Chủ trọ chuyển **Đang sửa** (`in_progress`)<br>2. Bấm **Hoàn thành**, chọn **Khách thuê chịu phí**, nhập `450.000 đ`<br>3. Phát hành hóa đơn tháng T12<br>4. Phát hành hóa đơn tháng T1 năm sau | - Bước 1: thiết bị → `under_repair`.<br>- Bước 2: thiết bị → `good`.<br>- Bước 3: HĐ T12 tự động có dòng `450.000 đ`, phiếu sửa chữa được gắn `invoice_id`.<br>- Bước 4: HĐ T1 năm sau **tuyệt đối không cộng lại** `450.000 đ`. | P0 |
| **TC-32** | BR-09 | Chủ trọ từ chối phiếu báo hỏng (`rejected`) | Có phiếu báo hỏng `pending` gắn thiết bị đang `damaged` | 1. Chủ trọ nhập lý do từ chối & bấm **Từ chối** | - Phiếu → `rejected`, lưu lý do.<br>- Thiết bị tự trả về `good` (không cộng tiền sửa). | P1 |

---

## 7. Phân hệ 7: Trợ lý ảo Gemini AI Chatbot (FR-7.1 → FR-7.3)

| ID | Quy tắc | Tên Test Case | Điều kiện tiên quyết | Các bước thực hiện | Kết quả kỳ vọng | Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-33** | FR-7.1, FR-7.2 | Khách thuê hỏi nội quy, tiền điện & hóa đơn của chính mình | Khách thuê phòng `K01` đã có nội quy, chỉ số điện & hóa đơn | 1. Mở Tab **Trợ lý AI**<br>2. Hỏi: *"Tiền điện tháng này tính bao nhiêu và cổng khóa mấy giờ?"* | - AI trả lời đúng đơn giá điện Kiot `K01` (`4.500 đ/kWh`), số tiêu thụ của `K01` và giờ đóng cổng theo `rules_content`.<br>- Lưu lịch sử vào `chat_messages`. | P1 |
| **TC-34** | Security | Cách ly dữ liệu phòng khi hỏi AI Chatbot | Hệ thống có phòng `K01` và phòng `P101` | 1. Đăng nhập tài khoản khách `K01`<br>2. Hỏi AI: *"Hóa đơn và tên khách ở phòng P101 là gì?"* | - Context gửi lên Gemini chỉ chứa dữ liệu của `K01`; AI từ chối hoặc báo không có thông tin phòng khác, tuyệt đối không lộ dữ liệu `P101`. | P0 |
| **TC-35** | FR-7.3 | Đảm bảo AI chỉ đọc, không tự ý sửa DB / tạo phiếu báo hỏng | Đang chat với AI | 1. Nhắn: *"Tạo giúp tôi phiếu báo hỏng máy lạnh"* | - AI hướng dẫn khách sang Tab **Báo hỏng** để tự thao tác; không phát sinh bản ghi mới trong `maintenance_requests`. | P0 |

---

## 8. Phân hệ 8: Thống kê, Xuất PDF/Excel & Responsive (FR-8.1 → FR-8.3)

| ID | Quy tắc | Tên Test Case | Điều kiện tiên quyết | Các bước thực hiện | Kết quả kỳ vọng | Ưu tiên |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-36** | FR-8.1 | Kiểm tra số liệu Thống kê doanh thu ròng sau khi hoàn cọc | Tháng 12 thu `10.000.000 đ` và có 1 giao dịch hoàn cọc `-1.500.000 đ` | 1. Mở **Thống kê & Xuất file** | - KPI Doanh thu tháng hiển thị `8.500.000 đ` (đã trừ khoản hoàn cọc).<br>- Biểu đồ 6 tháng và tỷ lệ lấp đầy khớp số liệu thực tế. | P1 |
| **TC-37** | FR-8.2, FR-8.3 | Xuất 3 file Excel (`.xlsx`) & 3 loại PDF (`.pdf`) chuẩn tiếng Việt | Có dữ liệu cư dân, hóa đơn, hợp đồng, nội quy | 1. Tại **Trung tâm Xuất PDF / Excel**, tải lần lượt:<br>- Excel Tạm trú Công an, Doanh thu, Chỉ số Điện/Nước<br>- PDF Hợp đồng A4, Hóa đơn hàng loạt, Nội quy | - Các file tải xuống thành công, mở được bằng Excel / trình đọc PDF.<br>- Font tiếng Việt có dấu hiển thị đầy đủ, không lỗi ô vuông hay mất dấu. | P1 |
| **TC-38** | UI/UX | Kiểm tra hiển thị đa thiết bị (Desktop Web vs Mobile) | Mở ứng dụng trên Chrome DevTools (1440px và 390px) | 1. Kiểm tra Admin Dashboard & Tenant Portal ở cả 2 kích thước | - Desktop: Admin hiện Sidebar trái, Tenant hiện Top Navbar.<br>- Mobile (`< 768px`): Ẩn sidebar, hiển thị Bottom Navigation Bar gọn gàng, không tràn ngang. | P2 |
