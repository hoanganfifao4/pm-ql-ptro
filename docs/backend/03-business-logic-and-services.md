# Phần 2.3 — Đặc tả Nghiệp vụ & Service Layer (Laravel Services)

Tài liệu này mô tả chi tiết thuật toán, luồng xử lý và ràng buộc giao dịch cho toàn bộ **Service Layer** trong Laravel nhằm thực thi chuẩn xác 10 Business Rules (BR-01 → BR-10).

---

## 1. `ContractService` — Hợp đồng, Cư dân & Tự động cấp tài khoản (FR-1.2, FR-3.1, FR-3.2)

### 1.1. Luồng Tạo hợp đồng mới (`createContract`)
Thực thi trong `DB::transaction`:
1. Khóa dòng phòng `Room::lockForUpdate()->findOrFail($data['room_id'])`.
2. **Kiểm tra BR-03 & BR-02**:
   - `$room->status` phải là `AVAILABLE` hoặc `RESERVED`. Nếu không → throw `BusinessException('Phòng không ở trạng thái cho phép lập hợp đồng')`.
   - Kiểm tra không tồn tại hợp đồng nào của `$room->id` đang có `status = 'ACTIVE'`.
   - Kiểm tra tổng số người (`1 đại diện + số người ở ghép đi kèm`) `<= $room->roomType->max_occupancy`.
3. **Cấp tài khoản Người đại diện (FR-1.2)**:
   - Kiểm tra `User::where('email', $rep['email'])->orWhere('phone', $rep['phone'])->first()`:
     - Nếu chưa có user: sinh `$plainPassword = Str::random(8)`, tạo `User` với `role = 'TENANT'`, `is_active = true`, `password = Hash::make($plainPassword)`.
     - Nếu đã có user (khách cũ thuê lại / thuê thêm phòng): tái sử dụng `user_id` hoặc báo lỗi nếu trùng sai người theo chính sách; chỉ gửi email cấp mật khẩu mới khi tạo mới tài khoản.
   - Tạo bản ghi `Tenant` gắn `user_id`.
4. **Sinh mã & Lưu `Contract` (BR-04)**:
   - Sinh `contract_code` duy nhất (VD: `HD` + `Y` + số thứ tự 3 chữ số `HD2026015`).
   - Lưu `agreed_rent_price = $data['agreed_rent_price']` (khóa cứng trên hợp đồng), `deposit_amount`, `handover_note`, `status = 'ACTIVE'`.
5. **Gắn cư dân (`contract_tenants`) & Dịch vụ đăng ký (`contract_services`)**:
   - Tạo dòng `contract_tenants` cho Người đại diện (`is_representative = 1`, `status = 'ACTIVE'`, `joined_at = start_date`).
   - Lặp danh sách người ở ghép (nếu có): tạo `Tenant` (`user_id = null`) + `contract_tenants` (`is_representative = 0`, `status = 'ACTIVE'`).
   - Lưu `contract_services` (VD: số lượng xe máy).
6. **Cập nhật phòng**: `$room->update(['status' => 'OCCUPIED', 'note' => null])`.
7. **Dispatch Queue Job** (`afterCommit`): `SendTenantAccountEmailJob::dispatch($user, $plainPassword, $contract)` gửi qua SMTP.

### 1.2. Thêm người ở ghép (`addRoommate`) & Ghi nhận rời đi (`markTenantLeft`)
- **`addRoommate($contractId, $data)`** (BR-02):
  - Khóa `Contract` (`ACTIVE`).
  - Đếm `activeCount = ContractTenant::where('contract_id', $contractId)->where('status', 'ACTIVE')->count()`.
  - Nếu `$activeCount >= $contract->room->roomType->max_occupancy` → throw `422 BusinessException('Phòng đã đạt giới hạn số người ở tối đa')`.
  - Tạo `Tenant` (`user_id = null`) + `ContractTenant` (`is_representative = 0`, `status = 'ACTIVE'`).
- **`markTenantLeft($contractTenantId, $leftAt)`**:
  - Chặn nếu `$contractTenant->is_representative === true` (Người đại diện muốn đi phải thanh lý hợp đồng).
  - Cập nhật `status = 'LEFT'`, `left_at = $leftAt`. Tự động mở lại chỗ trống và cập nhật số lượng tính phí `PER_PERSON` cho kỳ hóa đơn tiếp theo.

---

## 2. `MeterReadingService` — Chốt chỉ số Điện/Nước (FR-4.2, BR-06)

### 2.1. Lấy `old_index` kế thừa liên tục theo Phòng
```php
public function getPreviousReadingIndex(int $roomId, int $serviceId): ?int
{
    $latest = MeterReading::query()
        ->join('contracts', 'meter_readings.contract_id', '=', 'contracts.id')
        ->where('contracts.room_id', $roomId)
        ->where('meter_readings.service_id', $serviceId)
        ->orderByDesc('meter_readings.reading_date')
        ->orderByDesc('meter_readings.id')
        ->select('meter_readings.new_index')
        ->first();

    return $latest?->new_index; // Trả null nếu phòng mới chưa từng chốt số
}
```
- Khi `getPreviousReadingIndex` trả về số nguyên (`!= null`): Backend ép buộc `old_index` bằng giá trị này (hoặc từ chối nếu client gửi khác), đảm bảo liền mạch qua các đời khách thuê.
- Khi trả về `null`: cho phép Chủ trọ nhập tay `old_index` khởi tạo ban đầu.
- Ràng buộc bắt buộc: `new_index >= old_index`.

---

## 3. `InvoiceService` — Phát hành & Hủy Hóa đơn tháng (FR-5.1, FR-5.2, BR-04, BR-05, BR-07, BR-09)

### 3.1. Thuật toán phát hành hóa đơn tháng (`generateMonthlyInvoices`)
Với mỗi hợp đồng `ACTIVE` thuộc khu trọ trong kỳ `(month, year)`, chạy trong `DB::transaction`:
1. **Chống trùng (BR-07)**:
   - Kiểm tra `Invoice::where('contract_id', $contract->id)->where('invoice_type', 'MONTHLY')->where('billing_month', $month)->where('billing_year', $year)->where('status', '!=', 'CANCELLED')->exists()`. Nếu đã tồn tại → bỏ qua (hoặc báo lỗi nếu gọi đơn lẻ).
2. **Tạo dòng tiền (`invoice_items`)**:
   - **Tiền phòng (`ROOM_RENT`)**: `unit_price = $contract->agreed_rent_price`, `quantity = 1`, `amount = agreed_rent_price`.
   - **Các dịch vụ của loại phòng (`room_type_services` của `$contract->room->room_type_id` — BR-01 & BR-05)**:
     - `PER_METER`: Tìm `meter_readings` của `(contract_id, service_id, month, year, reading_type='MONTHLY')`. `quantity = new_index - old_index`, `amount = unit_price * quantity`.
     - `PER_ROOM`: `quantity = 1`, `amount = unit_price`.
     - `PER_PERSON`: `quantity = số contract_tenants đang ACTIVE`, `amount = unit_price * quantity`.
     - `PER_QUANTITY`: `quantity = contract_services.quantity` (mặc định `0` nếu không đăng ký), `amount = unit_price * quantity`.
   - **Phí sửa chữa bảo trì (`MAINTENANCE` — BR-09)**:
     - Truy vấn `MaintenanceRequest::where('contract_id', $contract->id)->where('status', 'COMPLETED')->where('payer', 'TENANT')->whereNull('invoice_id')->where('actual_cost', '>', 0)->lockForUpdate()->get()`.
     - Với mỗi phiếu: thêm dòng `item_type = 'MAINTENANCE'`, `unit_price = $req->actual_cost`, `quantity = 1`, `amount = $req->actual_cost`.
3. **Tính tổng & Lưu `invoices`**:
   - `subtotal_amount = sum(items.amount)`, `deposit_applied = 0`, `final_amount = subtotal_amount`.
   - Sinh `invoice_code` (VD: `HD202612P101`, đảm bảo unique — nếu tháng đó từng có hóa đơn bị hủy, thêm hậu tố `-R1` hoặc bộ đếm để không trùng `UNIQUE(invoice_code)` và khớp tốt nội dung CK VietQR).
   - `due_date = Carbon::create($year, $month, $building->billing_day)->addDays($building->due_days)`.
4. **Gắn `invoice_id` vào các phiếu sửa chữa đã kéo vào hóa đơn** (BR-09 chống cộng trùng).
5. **Dispatch Queue Job**: `SendMonthlyInvoiceEmailJob::dispatch($invoice)` gửi email kèm link/ảnh VietQR (`VietQrService`).

### 3.2. Hủy hóa đơn nhập sai (`cancelInvoice`)
- Chỉ cho phép hủy khi `$invoice->status === 'UNPAID'` và chưa có giao dịch `payment_transactions`.
- Trong `DB::transaction`:
  - Đặt `$invoice->status = 'CANCELLED'`.
  - **Quan trọng**: Gỡ liên kết `MaintenanceRequest::where('invoice_id', $invoice->id)->update(['invoice_id' => null])` để các khoản phí sửa chữa không bị mất và tự động được tính lại vào hóa đơn phát hành lại!

---

## 4. `CheckoutService` — Thanh lý giữa tháng & Hoàn cọc (FR-3.3, BR-08)

### 4.1. Công thức quyết toán (`calculateCheckoutPreview`)
Đầu vào: `$contract`, `$actualEndDate`, `$checkoutReadings` (chỉ số điện/nước chốt cuối), `$compensationAmount` (`>= 0`).
1. Tính số ngày ở thực tế trong tháng thanh lý:
   `$D = Carbon::parse($actualEndDate)->day;` (VD: trả phòng ngày `12/12/2026` → `$D = 12`).
   *(Ghi chú: Nếu khách vừa mới vào ở trong chính tháng đó, `D = actual_end_date->day - start_date->day + 1`, hoặc chuẩn theo SRS mục 2.8: `D` là ngày thứ `D` trong tháng).*
2. **Tiền phòng chia lẻ theo ngày (`ROOM_RENT`)**:
   - `unit_price = round($contract->agreed_rent_price / 30, 0)` (hoặc lưu `unit_price = agreed_rent_price`, `quantity = round($D / 30, 2)` và `amount = round(($contract->agreed_rent_price / 30) * $D)`).
3. **Tiền Điện & Nước chốt cuối (`PER_METER`)**:
   - Lấy `old_index` bằng `MeterReadingService::getPreviousReadingIndex($roomId, $serviceId)`.
   - `consumed = $newIndex - $oldIndex` (`>= 0`).
   - `amount = $consumed * $roomTypeService->unit_price`.
4. **Phí dịch vụ cố định (`PER_ROOM`, `PER_PERSON`, `PER_QUANTITY`) — Quy tắc mốc 15 ngày (BR-08)**:
   - `$factor = ($D < 15) ? 0.5 : 1.0;`
   - Với mỗi dịch vụ cố định: `quantity = $baseQty * $factor`, `amount = $unitPrice * $quantity`.
5. **Phí sửa chữa bảo trì chưa hạch toán (`MAINTENANCE`)**:
   - Các `maintenance_requests` `COMPLETED`, `payer = 'TENANT'`, `invoice_id IS NULL`.
6. **Phí đền bù hư hỏng (`COMPENSATION`)**:
   - Nếu `$compensationAmount > 0`, thêm 1 dòng `COMPENSATION`.
7. **Khấu trừ tiền cọc**:
   - `subtotal_amount = sum(all items)`
   - `deposit_applied = $contract->deposit_amount`
   - `final_amount = $subtotal_amount - $deposit_applied`
   - Nếu `final_amount < 0`: thể hiện số tiền Chủ trọ phải hoàn trả lại khách.

### 4.2. Thực thi Thanh lý (`executeCheckout`) & Hoàn tiền cọc (`confirmRefund`)
- **`executeCheckout`** (trong `DB::transaction`):
  - Lưu các bản ghi `meter_readings` với `reading_type = 'CHECKOUT'`.
  - Tạo `invoices` với `invoice_type = 'CHECKOUT'`, `status = 'UNPAID'`, kèm toàn bộ `invoice_items`.
  - Gắn `invoice_id` cho các `maintenance_requests` vừa hạch toán.
  - Cập nhật `contracts`: `actual_end_date = $actualEndDate`, `status = 'TERMINATED'`.
  - Cập nhật toàn bộ `contract_tenants` đang `ACTIVE` → `status = 'LEFT'`, `left_at = $actualEndDate`.
  - Cập nhật `rooms`: `status = 'AVAILABLE'`.
- **`confirmRefund($invoiceId, $landlordUserId)`**:
  - Chỉ áp dụng cho hóa đơn `CHECKOUT` có `final_amount < 0` và `status === 'UNPAID'`.
  - Trong `DB::transaction`: tạo `payment_transactions` với `amount = $invoice->final_amount` (giá trị âm), `payment_method = 'CASH'` hoặc `'MANUAL_TRANSFER'`, `confirmed_by = $landlordUserId`, `transaction_code = 'REFUND-' . ...` và cập nhật `$invoice->status = 'REFUNDED'`.

---

## 5. `PaymentWebhookService` & `VietQrService` (FR-5.2, FR-5.3, FR-5.4)

### 5.1. Sinh ảnh VietQR (`VietQrService`)
Sử dụng chuẩn VietQR QuickLink (`https://img.vietqr.io/image/{bank_code}-{account_no}-compact2.png`):
- Tham số query: `amount = intval($invoice->final_amount)`, `addInfo = $invoice->invoice_code`, `accountName = urlencode($building->bank_account_name)`.

### 5.2. Xử lý Webhook gạch nợ tự động (`handleIncomingWebhook`)
1. Xác thực header chữ ký / API Key từ SePay hoặc PayOS ở Middleware `VerifyWebhookSignature`.
2. Chuẩn hóa payload về: `transaction_code`, `transfer_amount`, `transfer_content`, `paid_at`.
3. Trích xuất `invoice_code` từ `transfer_content` bằng Regex (VD: `/HD\d{6}[A-Z0-9-]+/i`).
4. Trong `DB::transaction`:
   - **Chống ghi nhận trùng (Idempotency)**: Nếu `PaymentTransaction::where('transaction_code', $transactionCode)->exists()` → trả về `200 OK` (already processed).
   - Tìm `Invoice::where('invoice_code', $code)->lockForUpdate()->first()`.
   - Kiểm tra hóa đơn hợp lệ: `status === 'UNPAID'` và `$transferAmount >= $invoice->final_amount` (BR-07 thanh toán đủ 100%).
   - Tạo `PaymentTransaction`: `amount = $transferAmount`, `payment_method = 'AUTO_WEBHOOK'`, `confirmed_by = null`.
   - Cập nhật `$invoice->update(['status' => 'PAID'])`.
   - (Tùy chọn) Gửi email biên lai xác nhận thanh toán thành công cho khách thuê.

---

## 6. `MaintenanceService` — Đồng bộ Thiết bị & Bảo trì (FR-6.1, FR-6.2, BR-09)

- **Khi tạo phiếu (`createRequest`)**:
  - Nếu có `room_asset_id`: lưu trạng thái cũ hoặc chuyển `room_assets.condition_status = 'DAMAGED'`.
- **Khi Chủ trọ cập nhật trạng thái (`updateStatus`)**:
  - `IN_PROGRESS`: nếu có `room_asset_id` → cập nhật `room_assets.condition_status = 'REPAIRING'`.
  - `COMPLETED`: nếu có `room_asset_id` → cập nhật `room_assets.condition_status = 'GOOD'`. Lưu `payer` (`LANDLORD` | `TENANT`) và `actual_cost`.
  - `REJECTED`: nếu có `room_asset_id` → trả `room_assets.condition_status = 'GOOD'` (trả lại trạng thái ban đầu theo BR-09).

---

## 7. `GeminiChatbotService` — Trợ lý ảo An toàn & Chỉ đọc (FR-7.1, FR-7.2, FR-7.3)

### 7.1. Nguyên tắc bảo mật cho Khách thuê (`askAsTenant`)
1. Xác định hợp đồng `ACTIVE` từ `Auth::user()->tenant->activeContract()` (không bao giờ nhận `contract_id` / `room_id` từ request body).
2. Xây dựng **System Instruction + Grounding Context**:
   - Thông tin phòng & hợp đồng: `room_code`, `room_type`, `agreed_rent_price`, `deposit_amount`, `start_date`, `end_date`, `contract_services`.
   - Chỉ số điện/nước kỳ mới nhất (`meter_readings`).
   - Hóa đơn mới nhất & trạng thái thanh toán (`invoices` + `invoice_items`).
   - Toàn văn nội quy khu trọ (`buildings.rules_content`).
   - Chỉ thị cứng: *"Bạn là Trợ lý ảo SmartStay Kiot. Chỉ trả lời dựa trên dữ liệu được cung cấp bên dưới. Tuyệt đối KHÔNG bịa số liệu. Bạn CHỈ có quyền đọc thông tin; nếu khách yêu cầu tạo phiếu báo hỏng, sửa hợp đồng hoặc thay đổi dữ liệu, hãy hướng dẫn khách thao tác trên giao diện ứng dụng."*
3. Lưu câu hỏi vào `chat_messages` (`role = 'USER'`), gọi Google Gemini API `generateContent` kèm tối đa 10 tin nhắn lịch sử gần nhất, lưu câu trả lời vào `chat_messages` (`role = 'ASSISTANT'`).

### 7.2. Trợ lý Điều hành cho Chủ trọ (`askAsLandlord`)
- Nạp ngữ cảnh tổng hợp các khu trọ thuộc `Auth::id()` (`buildings.id` được chọn): danh sách hóa đơn quá hạn/chưa thu, hợp đồng sắp hết hạn 30 ngày, phòng tăng tiêu thụ điện bất thường — giúp Chủ trọ hỏi đáp nhanh và soạn tin nhắn nhắc nợ (chỉ đọc, không tự gửi hay sửa DB).
