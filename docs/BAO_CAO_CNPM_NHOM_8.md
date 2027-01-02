# BÁO CÁO MÔN HỌC: CÔNG NGHỆ PHẦN MỀM

**TRƯỜNG ĐẠI HỌC SƯ PHẠM KỸ THUẬT TP. HCM — KHOA CÔNG NGHỆ THÔNG TIN**  
**MÔN HỌC:** CÔNG NGHỆ PHẦN MỀM  
**ĐỀ TÀI:** HỆ THỐNG QUẢN LÝ NHÀ TRỌ & KIOT THÔNG MINH (SMARTSTAY KIOT)  
**GVHD:** Hoàng Thái Xuân Khoa  
**SVTH:** Nhóm 8  

| Họ Và Tên | MSSV |
| :--- | :--- |
| Nguyễn Hoàng An | 25810166 |
| Phạm Võ Đăng Khoa | 25810196 |
| Lê Thanh Tín | 25810242 |
| Lê Mai Tuấn Thành | 25810233 |

*Thành phố Hồ Chí Minh, Tháng 12 năm 2026*

---

# CHƯƠNG 1: TỔNG QUAN

## 1.1. GIỚI THIỆU VỀ ĐỀ TÀI

### 1.1.1. Bối cảnh thực tiễn và tính cấp thiết của đề tài

Cùng với tốc độ đô thị hóa và sự gia tăng lực lượng sinh viên, công nhân, người lao động tại các đô thị và khu công nghiệp, mô hình cho thuê **nhà trọ kết hợp mặt bằng Kiot kinh doanh** ngày càng phổ biến. Nhiều chủ đầu tư hiện nay sở hữu nhiều khu trọ với hàng chục đến hàng trăm phòng cùng các Kiot mặt tiền, kéo theo khối lượng dữ liệu vận hành lớn và yêu cầu quản lý ngày càng chặt chẽ.

Tuy nhiên, qua khảo sát thực tế cho thấy phần lớn chủ trọ vẫn vận hành theo các phương thức kém tối ưu:

- **Quản lý thủ công (sổ sách, Excel rời rạc, Zalo)**: Không kiểm soát được tính toàn vẹn dữ liệu; dễ nhầm lẫn chỉ số điện/nước khi chuyển đổi người thuê; dễ sai sót khi tính tách giá điện/nước sinh hoạt (phòng trọ thường) và giá điện/nước kinh doanh (Kiot); mất nhiều thời gian tổng hợp hồ sơ CCCD, quê quán để khai báo tạm trú và đối soát từng giao dịch chuyển khoản ngân hàng.
- **Website rao vặt / tìm phòng công khai**: Chỉ phục vụ quảng bá tìm khách mới, không giải quyết nghiệp vụ vận hành nội bộ sau khi ký hợp đồng.
- **Phần mềm quản lý nhà trọ truyền thống**: Nhiều hệ thống thiết kế theo mô hình thuê từng giường (ký túc xá) hoặc dùng chung một bảng giá điện nước cho toàn khu; thiếu cơ chế khóa cứng đơn giá lịch sử trên từng hợp đồng và từng dòng hóa đơn (`snapshot`); chưa hỗ trợ tốt quy trình thanh lý hợp đồng giữa tháng (chia lẻ tiền phòng theo ngày, xét tỷ lệ dịch vụ và hoàn trả tiền cọc thừa), cũng như chưa tích hợp gạch nợ tự động qua Webhook ngân hàng và Trợ lý ảo AI hỗ trợ giải đáp theo dữ liệu riêng của từng phòng.

Từ thực tiễn đó, việc nghiên cứu và xây dựng **Hệ thống Quản lý Nhà trọ Thông minh (SmartStay Kiot)** là hết sức cấp thiết nhằm số hóa toàn bộ vòng đời vận hành khép kín, giảm sai sót tài chính, tiết kiệm thời gian cho chủ trọ và nâng cao sự minh bạch cho khách thuê.

---

### 1.1.2. Mục tiêu nghiên cứu và phát triển đề tài

#### a. Mục tiêu tổng quát
Nghiên cứu, phân tích, thiết kế và xây dựng hoàn chỉnh hệ thống web **SmartStay Kiot** theo kiến trúc Client–Server tách rời, hỗ trợ số hóa toàn diện quy trình quản lý nhà trọ kết hợp Kiot mặt tiền cho **Chủ trọ** và **Khách thuê** trên cả máy tính lẫn thiết bị di động.

#### b. Mục tiêu cụ thể theo đối tượng người dùng
- **Đối với Chủ trọ / Quản trị viên (`LANDLORD`)**:
  - Quản lý đồng thời nhiều khu trọ/tòa nhà, thiết lập thông tin ngân hàng nhận VietQR, ngày chốt sổ, hạn đóng tiền và văn bản nội quy khu trọ.
  - Phân tách loại phòng (Phòng đơn, Phòng đôi, Kiot mặt tiền) kèm giới hạn sức chứa (`max_occupancy`) và bảng giá dịch vụ riêng biệt (`BR-01`).
  - Theo dõi trực quan 4 trạng thái phòng (`available`, `reserved`, `occupied`, `maintenance`), đặt cọc giữ chỗ nhanh và quản lý danh sách thiết bị gắn từng phòng.
  - Lập hợp đồng khóa cứng giá thuê (`BR-04`), tự động tạo tài khoản gửi Email SMTP cho khách đại diện, quản lý người ở ghép/tạm trú và thực hiện thanh lý giữa tháng chia lẻ theo ngày kèm hoàn cọc (`BR-08`).
  - Chốt chỉ số điện/nước kế thừa liên tục theo phòng (`BR-06`), phát hành hóa đơn chống trùng (`BR-07`), gạch nợ thủ công hoặc tự động qua Webhook ngân hàng, xử lý báo hỏng thiết bị (`BR-09`), xem biểu đồ thống kê và xuất file PDF/Excel chuẩn hóa.
- **Đối với Khách thuê đại diện (`TENANT`)**:
  - Đăng nhập an toàn bằng tài khoản được cấp qua Email; xem thông tin hợp đồng, thành viên cùng phòng, thiết bị bàn giao và nội quy khu trọ.
  - Đối chiếu minh bạch chỉ số điện/nước qua ảnh chụp đồng hồ do chủ trọ tải lên.
  - Thanh toán hóa đơn nhanh qua mã VietQR động (tự động gạch nợ 24/7) hoặc tải ảnh minh chứng chuyển khoản để chủ trọ duyệt.
  - Gửi yêu cầu báo hỏng gắn đích danh thiết bị trong phòng và theo dõi tiến độ xử lý; hỏi đáp nội quy và tra cứu điện/nước qua Trợ lý ảo AI Chatbot.

#### c. Mục tiêu kỹ thuật và công nghệ
- Thiết kế CSDL quan hệ chuẩn hóa 3NF gồm **17 bảng dữ liệu** trên **PostgreSQL 17 (Supabase)**, áp dụng khóa ngoại, `UNIQUE` và `Partial Unique Index`, hỗ trợ xóa mềm (`Soft Deletes`) bảo toàn lịch sử doanh thu.
- Xây dựng tầng Backend RESTful API bằng **PHP 8.4 & Laravel 13**, bảo mật bằng **Laravel Sanctum**, phân quyền RBAC và cách ly dữ liệu nghiêm ngặt theo từng chủ trọ/từng phòng.
- Đảm bảo tính toàn vẹn giao dịch ACID (`DB::transaction`, `lockForUpdate`) cho nghiệp vụ lập hợp đồng, phát hành hóa đơn, thanh lý và xử lý Webhook Idempotent.
- Xây dựng tầng Frontend bằng **ReactJS 19 + Tailwind CSS + Vite**, áp dụng Code Splitting (`React.lazy`), TanStack Query caching và thiết kế Responsive đa thiết bị (Desktop Sidebar & Mobile Bottom Navigation).

---

### 1.1.3. Đối tượng và phạm vi của đề tài

#### a. Đối tượng nghiên cứu
- Quy trình nghiệp vụ vận hành thực tế tại các khu trọ và Kiot mặt tiền cho thuê: giữ chỗ đặt cọc, ký kết hợp đồng, quản lý cư dân tạm trú, chốt chỉ số đồng hồ, tính cước dịch vụ đa dạng, thanh lý giữa tháng, bảo trì tài sản và đối soát thanh toán.
- Kiến trúc ứng dụng web hiện đại tách biệt Frontend (SPA) và Backend (RESTful API), tích hợp cổng thanh toán Webhook (SePay/PayOS), dịch vụ Email SMTP, xuất tài liệu PDF/Excel và mô hình ngôn ngữ lớn Google Gemini API.

#### b. Phạm vi nghiệp vụ của hệ thống
Hệ thống tập trung hiện thực hóa **8 phân hệ nghiệp vụ cốt lõi** (`FR-1.1` → `FR-8.3`):

1. **Phân hệ Đăng nhập & Cấp tài khoản (`FR-1.1`, `FR-1.2`)**
   - Hỗ trợ đăng ký Chủ trọ và đăng nhập phân quyền bằng Email hoặc Số điện thoại.
   - Tự động cấp tài khoản cho Khách thuê đại diện qua Email khi lập hợp đồng (không mở đăng ký tự do cho khách).
2. **Phân hệ Quản lý Khu trọ, Loại phòng, Phòng & Thiết bị (`FR-2.1` → `FR-2.4`)**
   - Quản lý thông tin nhiều khu trọ, nội quy khu trọ (`rules_content`) và tài khoản ngân hàng VietQR.
   - Thiết lập loại phòng và bảng giá dịch vụ riêng cho Phòng thường và Kiot.
   - Sơ đồ phòng 4 trạng thái, đặt cọc/hủy giữ chỗ và quản lý trang thiết bị theo từng phòng.
3. **Phân hệ Quản lý Hợp đồng & Cư dân (`FR-3.1` → `FR-3.3`)**
   - Lập và gia hạn hợp đồng thuê nguyên phòng với giá thuê chốt cố định.
   - Quản lý cư dân đại diện, người ở ghép (chặn vượt `max_occupancy`), ghi nhận rời đi sớm và trạng thái khai báo tạm trú.
   - Thanh lý hợp đồng giữa tháng, tính thử quyết toán (chia lẻ theo ngày, mốc 15 ngày 50%/100%) và xác nhận hoàn tiền cọc thừa.
4. **Phân hệ Dịch vụ & Chốt chỉ số Điện/Nước (`FR-4.1`, `FR-4.2`)**
   - Cấu hình dịch vụ theo 4 cách tính (`metered`, `per_room`, `per_person`, `fixed`).
   - Chốt chỉ số định kỳ hoặc thanh lý có kế thừa chỉ số cũ theo phòng, nhập Excel hàng loạt và đính kèm ảnh chụp đồng hồ.
5. **Phân hệ Hóa đơn & Thanh toán 2 lựa chọn (`FR-5.1` → `FR-5.4`)**
   - Phát hành hóa đơn tháng chống trùng, hủy hóa đơn chưa thanh toán nhập sai để sửa chỉ số và xuất lại.
   - Gửi Email thông báo kèm bảng kê và mã VietQR; hỗ trợ duyệt tay (tiền mặt/ảnh biên lai) và gạch nợ tự động qua Webhook ngân hàng.
6. **Phân hệ Báo hỏng & Sửa chữa sự cố (`FR-6.1`, `FR-6.2`)**
   - Khách thuê báo hỏng kèm ảnh và chọn đích danh thiết bị trong phòng; hệ thống tự đồng bộ trạng thái thiết bị.
   - Chủ trọ cập nhật tiến độ, từ chối hoặc hoàn thành kèm phân định bên chịu phí (tự cộng vào hóa đơn kỳ tới nếu lỗi do khách và chống cộng trùng).
7. **Phân hệ Trợ lý ảo AI Chatbot — Google Gemini (`FR-7.1` → `FR-7.3`)**
   - Giải đáp tự nhiên nội quy khu trọ, hợp đồng, chỉ số điện/nước và hóa đơn của chính phòng khách đang hỏi.
   - Hỗ trợ Chủ trọ tổng hợp công nợ quá hạn, hợp đồng sắp hết hạn và soạn mẫu tin nhắn nhắc nợ (chỉ đọc, không tự sửa dữ liệu).
8. **Phân hệ Thống kê & Xuất file PDF / Excel (`FR-8.1` → `FR-8.3`)**
   - Biểu đồ doanh thu 6 tháng, tỷ lệ lấp đầy, cơ cấu hóa đơn, chi phí bảo trì và danh sách hợp đồng sắp hết hạn trong 30 ngày.
   - Xuất PDF chuẩn A4 (Hợp đồng, Hóa đơn + VietQR, Nội quy) và Excel `.xlsx` (Danh sách tạm trú Công an, Doanh thu & Công nợ, Bảng chốt điện nước).

*Ranh giới ngoài phạm vi*: Không làm cổng đăng tin tìm phòng công khai cho khách vãng lai; không cho thuê lẻ theo từng giường ký túc xá; không cho phép trả góp hóa đơn nhiều lần hoặc cộng dồn nợ sang tháng sau; không để AI Chatbot tự động sửa đổi dữ liệu hệ thống.

#### c. Phạm vi kỹ thuật và môi trường triển khai
- **Backend**:
  - PHP 8.4 & Laravel Framework 13.x.
  - Các thư viện cốt lõi: Laravel Sanctum 4.x, Barryvdh Laravel DomPDF 3.x, PhpOffice PhpSpreadsheet 5.x, Laravel Mail (SMTP), HTTP Client gọi Google Gemini API.
- **Frontend**:
  - ReactJS 19 + Vite 8 + Tailwind CSS v4.
  - Thư viện hỗ trợ: React Router, TanStack Query v5, Axios, Zustand, Recharts, Lucide React.
- **Cơ sở dữ liệu**:
  - PostgreSQL 17.12 lưu trữ đám mây trên Supabase (kết nối qua Session Pooler IPv4, SSL `require`).
- **Môi trường vận hành & Triển khai**:
  - Backend đóng gói bằng Docker (`php:8.4-apache`) triển khai trên **Render**; Frontend triển khai trên **Vercel**; tương thích trình duyệt hiện đại (Chrome, Edge, Safari, Firefox) trên Desktop và Mobile.

---

### 1.1.4. Ý nghĩa khoa học và giá trị thực tiễn của đề tài

#### a. Giá trị thực tiễn
- **Nâng cao hiệu quả quản trị và giảm sai sót tài chính**: Tự động hóa hoàn toàn khâu tính tiền phòng, điện/nước, dịch vụ đa dạng và quyết toán trả phòng giữa tháng; loại bỏ lỗi tính tay hoặc lập trùng hóa đơn.
- **Minh bạch hóa quan hệ giữa Chủ trọ và Khách thuê**: Khách thuê tự kiểm tra được ảnh chụp đồng hồ điện/nước, từng dòng khoản thu trên hóa đơn, tiến độ sửa chữa thiết bị và thông tin hợp đồng/tạm trú ngay trên điện thoại.
- **Tiết kiệm thời gian thu phí và hành chính**: Gạch nợ tức thì qua VietQR + Webhook giúp chủ trọ không phải dò từng giao dịch thủ công; xuất nhanh file Excel khai báo tạm trú nộp Công an và hợp đồng/hóa đơn PDF chuẩn A4.
- **Sẵn sàng vận hành thực tế**: Hệ thống đã triển khai hoàn chỉnh trên hạ tầng đám mây (Vercel + Render + Supabase), có thể áp dụng trực tiếp vào các dãy trọ, chung cư mini và Kiot kinh doanh.

#### b. Ý nghĩa khoa học và giá trị học thuật
- Vận dụng bài bản quy trình Công nghệ phần mềm vào bài toán thực tế: từ đặc tả yêu cầu chức năng/phi chức năng, phân tích 10 Business Rules đến thiết kế kiến trúc phân tách Client–Server và Service Layer.
- Chuẩn hóa cơ sở dữ liệu quan hệ đạt Dạng chuẩn 3 (3NF) với 17 bảng dữ liệu, kết hợp các kỹ thuật bảo toàn dữ liệu tài chính như Snapshot dữ liệu hóa đơn, Soft Delete, khóa bi quan `lockForUpdate()` trong giao dịch ACID và cơ chế Idempotency cho Webhook.
- Ứng dụng thực tế cơ chế kiểm soát truy cập theo vai trò (RBAC), cách ly dữ liệu theo tài nguyên (Ownership Isolation) và kỹ thuật Context Grounding giới hạn phạm vi tri thức cho AI Chatbot.

---

### 1.1.5. Cấu trúc tổng thể của báo cáo môn học

| Chương | Tên chương | Nội dung chính |
| :--- | :--- | :--- |
| Chương 1 | Tổng quan | Trình bày bối cảnh, tính cấp thiết, mục tiêu nghiên cứu, đối tượng, phạm vi ứng dụng, giá trị thực tiễn của hệ thống SmartStay Kiot và bảng phân công công việc nhóm. |
| Chương 2 | Cơ sở lý thuyết | Trình bày kiến trúc Client–Server tách rời, nền tảng PHP Laravel 13, ReactJS + Tailwind CSS, cơ chế Request Lifecycle và phân tích 4 module kỹ thuật cốt lõi trong hệ thống. |
| Chương 3 | Đặc tả và mô hình hóa yêu cầu hệ thống | Xây dựng sơ đồ Use Case tổng quát và chi tiết theo từng tác nhân; đặc tả danh mục 23 yêu cầu chức năng (8 phân hệ) và yêu cầu phi chức năng. |
| Chương 4 | Thiết kế cơ sở dữ liệu | Trình bày mô hình thực thể kết hợp (ERD), quá trình chuẩn hóa 3NF, sơ đồ quan hệ vật lý, ma trận khóa ngoại, 10 ràng buộc nghiệp vụ nâng cao, từ điển dữ liệu 17 bảng, 15 kiểu ENUM và chiến lược đánh chỉ mục. |
| Chương 5 | Thiết kế và hiện thực giao diện người dùng | Minh họa và mô tả luồng tương tác của các màn hình thực tế trên cả Admin Dashboard (Chủ trọ) và Tenant Portal (Khách thuê) ở chế độ Desktop & Mobile. |
| Chương 6 | Kết luận | Tổng kết kết quả đạt được về lý thuyết và sản phẩm thực tế; đánh giá ưu điểm, hạn chế tồn tại và đề xuất hướng phát triển trong tương lai. |
| Phụ lục | Cấu hình triển khai & CI/CD | Trình bày cấu hình Docker (`Dockerfile`), cấu hình Vercel (`vercel.json`) và Blueprint Render (`render.yaml`). |
| Tài liệu tham khảo | Danh mục tài liệu | Danh mục tài liệu kỹ thuật chính thức của Laravel, React, Tailwind CSS, PostgreSQL/Supabase, VietQR và Google Gemini API. |

---

## 1.2 BẢNG PHÂN CHIA KHỐI LƯỢNG CÔNG VIỆC TRONG NHÓM

| STT | Tên chức năng | Module | Tên người đảm nhiệm |
| :---: | :--- | :--- | :--- |
| 1 | Đăng ký Chủ trọ & Đăng nhập phân quyền | Phân hệ 1: Xác thực & Cấp tài khoản | An |
| 2 | Cấp tài khoản tự động qua Email & Đổi/Khóa/Reset mật khẩu | Phân hệ 1: Xác thực & Cấp tài khoản | An |
| 3 | Quản lý thông tin Khu trọ, cấu hình VietQR & Nội quy | Phân hệ 2: Khu trọ, Phòng & Thiết bị | An |
| 4 | Quản lý Loại phòng & Ma trận bảng giá Kiot riêng (BR-01) | Phân hệ 2: Khu trọ, Phòng & Thiết bị | An |
| 5 | Sơ đồ phòng 4 trạng thái & Đặt cọc/Hủy giữ chỗ (BR-03) | Phân hệ 2: Khu trọ, Phòng & Thiết bị | Thành |
| 6 | Quản lý danh sách Trang thiết bị trong từng phòng | Phân hệ 2: Khu trọ, Phòng & Thiết bị | Thành |
| 7 | Lập hợp đồng mới (khóa giá thuê BR-04) & Gia hạn hợp đồng | Phân hệ 3: Hợp đồng & Cư dân | Khoa |
| 8 | Quản lý cư dân, thêm người ở ghép (BR-02) & ghi nhận rời đi | Phân hệ 3: Hợp đồng & Cư dân | Khoa |
| 9 | Cập nhật trạng thái khai báo tạm trú & Tài khoản khách thuê | Phân hệ 3: Hợp đồng & Cư dân | Tín |
| 10 | Thanh lý giữa tháng, Xem trước quyết toán & Hoàn cọc âm (BR-08) | Phân hệ 3: Hợp đồng & Cư dân | Khoa |
| 11 | Cấu hình danh mục dịch vụ theo 4 cách tính (BR-05) | Phân hệ 4: Dịch vụ & Chốt điện nước | Khoa |
| 12 | Chốt chỉ số điện/nước kế thừa theo phòng (BR-06), ảnh & nhập Excel | Phân hệ 4: Dịch vụ & Chốt điện nước | Khoa |
| 13 | Phát hành hóa đơn tháng chống trùng (BR-07) & Hủy hóa đơn sai | Phân hệ 5: Hóa đơn & Thanh toán | Khoa |
| 14 | Gửi Email hóa đơn kèm mã VietQR & Gửi nhắc nợ hàng loạt | Phân hệ 5: Hóa đơn & Thanh toán | Khoa |
| 15 | Thanh toán Lựa chọn 1: Quét VietQR & Webhook gạch nợ tự động | Phân hệ 5: Hóa đơn & Thanh toán | Khoa |
| 16 | Thanh toán Lựa chọn 2: Upload ảnh bill, Duyệt tay & Sổ cái giao dịch | Phân hệ 5: Hóa đơn & Thanh toán | Thành |
| 17 | Khách thuê gửi báo hỏng gắn thiết bị cụ thể & ảnh hiện trạng | Phân hệ 6: Báo hỏng & Sửa chữa | Tín |
| 18 | Chủ trọ xử lý tiến độ, đồng bộ thiết bị & cộng phí kỳ tới (BR-09) | Phân hệ 6: Báo hỏng & Sửa chữa | Thành |
| 19 | Trợ lý ảo Gemini AI cho Khách thuê (chỉ đọc, cách ly theo phòng) | Phân hệ 7: Trợ lý ảo AI Chatbot | Tín |
| 20 | Trợ lý điều hành Gemini AI cho Chủ trọ (tổng hợp nợ, soạn nhắc nợ) | Phân hệ 7: Trợ lý ảo AI Chatbot | An |
| 21 | Dashboard thống kê doanh thu 6 tháng, công suất & hợp đồng sắp hết hạn | Phân hệ 8: Thống kê & Xuất PDF/Excel | Thành |
| 22 | Xuất PDF chuẩn A4 (Hợp đồng, Hóa đơn VietQR, Nội quy) | Phân hệ 8: Thống kê & Xuất PDF/Excel | An |
| 23 | Xuất Excel (Tạm trú Công an, Doanh thu công nợ, Chỉ số điện nước) | Phân hệ 8: Thống kê & Xuất PDF/Excel | Thành |
| 24 | Xây dựng bộ Test Case (`TC-01` → `TC-38`), kiểm thử & triển khai | Kiểm thử & Triển khai hệ thống | Tín |

---

# CHƯƠNG 2: CƠ SỞ LÝ THUYẾT

## 2.1. TỔNG QUAN VỀ LARAVEL FRAMEWORK VÀ KIẾN TRÚC DECOUPLED API

### 2.1.1. Giới thiệu Laravel Framework
Laravel là framework phát triển ứng dụng web PHP mã nguồn mở phổ biến và hiện đại nhất hiện nay. Trong đề tài **SmartStay Kiot**, phiên bản **Laravel 13** trên nền **PHP 8.4** được lựa chọn làm lõi xử lý nghiệp vụ Backend dựa trên các nguyên lý kiến trúc then chốt:

- **Service Container và Dependency Injection (DI)**: Laravel quản lý việc khởi tạo và tiêm phụ thuộc tự động thông qua IoC Container. Các lớp xử lý nghiệp vụ như `ContractServiceManager`, `InvoiceService`, `CheckoutService`, `PaymentWebhookService`, `GeminiChatbotService` được tiêm trực tiếp vào hàm khởi tạo của Controller (`Constructor Injection`), giúp giảm sự phụ thuộc cứng giữa các lớp và thuận tiện cho bảo trì, kiểm thử.
- **Eloquent ORM**: Cung cấp cơ chế ánh xạ quan hệ đối tượng (Object-Relational Mapping) cho phép thao tác với 17 bảng dữ liệu PostgreSQL bằng mô hình hướng đối tượng rõ ràng, hỗ trợ Soft Deletes, Eager Loading (`with`) chống truy vấn N+1 và giao dịch ACID (`DB::transaction`, `lockForUpdate`).
- **Tách tầng nghiệp vụ (Controller – Service – Model)**: Controller chỉ đảm nhận tiếp nhận HTTP Request, kiểm tra phân quyền và validate dữ liệu đầu vào; toàn bộ logic tính toán phức tạp được tập trung tại tầng `app/Services/`.

### 2.1.2. Laravel và triết lý "Convention over Configuration"
Laravel tuân thủ triết lý ưu tiên quy ước chuẩn hóa nhằm tăng tốc độ phát triển và tính đồng nhất của mã nguồn:
- **Cấu trúc thư mục chuẩn hóa**: Phân định rành mạch `app/Http/Controllers/Api/V1/`, `app/Http/Middleware/`, `app/Models/`, `app/Services/`, `app/Mail/`, `routes/api.php`, `resources/views/pdf/`.
- **Route Model Binding**: Tự động ánh xạ tham số trên URL (như `{building}`, `{room}`, `{contract}`, `{invoice}`) thành đối tượng Eloquent tương ứng, tự động trả lỗi `404` nếu không tồn tại.
- **Artisan CLI & Package Auto-Discovery**: Tự động nạp các gói mở rộng như `laravel/sanctum`, `barryvdh/laravel-dompdf`, `phpoffice/phpspreadsheet` mà không cần cấu hình XML phức tạp.

---

## 2.2. MÔ HÌNH MVC / CLIENT–SERVER KHI ÁP DỤNG TRONG LARAVEL & REACTJS

### 2.2.1. Khái niệm và Nguyên lý hoạt động
Thay vì kết xuất HTML thuần phía máy chủ, hệ thống áp dụng mô hình **Client–Server tách rời (Decoupled SPA + RESTful API)** dựa trên nền tảng phân tách trách nhiệm của MVC:

*(Ghi chú chèn sơ đồ luồng kiến trúc: `React SPA (View)` ↔ `HTTP JSON + Bearer Token` ↔ `Routes & Middleware` → `Controller` → `Service Layer` → `Eloquent Model` → `Supabase PostgreSQL`)*

- **Model (Tầng Dữ liệu và Thực thể)**: Gồm 17 lớp Eloquent trong `app/Models/` ánh xạ trực tiếp với 17 bảng trên PostgreSQL (kèm `public $timestamps = false` phù hợp cấu trúc bảng thực tế trên Supabase, ngoại trừ `ChatMessage` có `created_at`), định nghĩa quan hệ (`hasMany`, `belongsTo`, `hasOne`) và `SoftDeletes`.
- **Service Layer (Tầng Xử lý Nghiệp vụ)**: Tập trung các thuật toán lõi (tính tiền điện nước, thanh lý giữa tháng, xác thực Webhook idempotent, xây dựng ngữ cảnh cho AI Chatbot).
- **Controller (Tầng Điều phối API)**: Tiếp nhận HTTP Request (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), kiểm tra quyền sở hữu (`landlord_id` / `tenant_id`), validate tham số, gọi Service và trả phản hồi JSON chuẩn `{ success, message, data }`.
- **View (Tầng Giao diện ReactJS + Tailwind CSS)**: Đóng vai trò giao diện độc lập chạy trên trình duyệt, giao tiếp với Laravel API thông qua Axios kèm Bearer Token của Sanctum và quản lý cache dữ liệu bằng TanStack Query.

### 2.2.2. Luồng xử lý một Request trong hệ thống (Request Lifecycle)
Quá trình xử lý một yêu cầu HTTP từ trình duyệt đến máy chủ API diễn ra theo các bước tuần tự:

- **Bước 1**: Người dùng thao tác trên giao diện ReactJS (ví dụ: bấm nút **Phát hành Hóa đơn tháng** hoặc **Gửi báo hỏng**). Axios tự động gắn header `Authorization: Bearer <sanctum_token>` và gửi HTTP Request đến `/api/v1/...`.
- **Bước 2 & 3**: Máy chủ Apache/Laravel nhận request tại `public/index.php`, đi qua chuỗi Middleware cấu hình trong `bootstrap/app.php`: kiểm tra CORS (`config/cors.php`), `auth:sanctum` giải mã token, `EnsureUserActive` kiểm tra `is_active = true`, và `EnsureUserRole` kiểm tra đúng vai trò (`landlord` hoặc `tenant`).
- **Bước 4 & 5**: Router trong `routes/api.php` định tuyến tới phương thức Controller tương ứng (ví dụ `InvoiceController@generateMonthly`). Controller kiểm tra quyền sở hữu khu trọ (`$building->landlord_id === $request->user()->id`) và thực thi `$request->validate(...)`.
- **Bước 6**: Controller gọi tầng Service (`InvoiceService::generateMonthlyForBuilding`). Service mở giao dịch `DB::transaction`, khóa bản ghi bằng `lockForUpdate()`, kiểm tra quy tắc BR-07/BR-05/BR-09 và lưu xuống Supabase PostgreSQL.
- **Bước 7**: Nếu vi phạm quy tắc nghiệp vụ, `BusinessException` được ném ra và tự động trả về JSON mã lỗi `422` kèm thông báo tiếng Việt rõ ràng; nếu thành công, dữ liệu được gửi qua Email (nếu có) và trả về JSON `200`/`201`.
- **Bước 8**: Axios nhận JSON Response, TanStack Query cập nhật cache và React render lại giao diện tức thì.

### 2.2.3. Hiện thực hóa kiến trúc phân tầng trong mã nguồn dự án
Cấu trúc thư mục thực tế của Backend và Frontend được tổ chức tường minh:

```text
pm-ql-ptro/
├── backend/
│   ├── app/
│   │   ├── Exceptions/BusinessException.php   # Chuẩn hóa lỗi nghiệp vụ BR-xx
│   │   ├── Http/
│   │   │   ├── Controllers/Api/V1/            # 14 RESTful Controllers
│   │   │   └── Middleware/                    # EnsureUserRole, EnsureUserActive, VerifyWebhookSignature
│   │   ├── Mail/                              # TenantAccountMail, MonthlyInvoiceMail
│   │   ├── Models/                            # 17 Eloquent Models ánh xạ 17 bảng Supabase
│   │   └── Services/                          # ContractServiceManager, InvoiceService, CheckoutService,
│   │                                          # MeterReadingService, PaymentWebhookService,
│   │                                          # MaintenanceService, GeminiChatbotService, VietQrService
│   ├── resources/views/                       # Template Email & PDF (DomPDF)
│   └── routes/api.php                         # 80 API endpoints /api/v1/*
└── frontend/
    └── src/
        ├── api/axiosClient.js                 # Cấu hình Axios, Bearer Token & downloadBlob
        ├── components/                        # StatusBadge, ToastContainer, RouteGuards
        ├── features/                          # auth/, admin/*, tenant/* (Code-split theo route)
        ├── layouts/                           # AdminLayout (Sidebar), TenantLayout (TopNav/Mobile Tabs)
        └── stores/useAuthStore.js             # Quản lý Token, User & activeBuildingId (Zustand)
```

*(Ghi chú: Có thể chụp ảnh đoạn mã thực tế từ `backend/app/Http/Controllers/Api/V1/ContractController.php` và `frontend/src/features/tenant/invoices/TenantInvoicesPage.jsx` để chèn minh họa tại mục này trong bản Word).*

### 2.2.4. Ưu điểm nổi bật của việc áp dụng mô hình phân tầng trong hệ thống
- **Phân tách trách nhiệm độc lập (Separation of Concerns)**: Nhóm phát triển Frontend (React/Tailwind) và Backend (Laravel API) làm việc song song thông qua hợp đồng API thống nhất mà không xung đột mã nguồn.
- **Tái sử dụng logic nghiệp vụ cao**: Các hàm nghiệp vụ như `MeterReadingService::getPreviousIndexForRoom()` được tái sử dụng đồng thời cho cả màn hình chốt điện nước hàng tháng lẫn màn hình thanh lý hợp đồng trả phòng giữa tháng.
- **Dễ dàng bảo trì và mở rộng đa nền tảng**: Nhờ tách hoàn toàn API JSON `/api/v1`, hệ thống sẵn sàng kết nối thêm ứng dụng Mobile Native (React Native/Flutter) trong tương lai mà không phải viết lại tầng xử lý nghiệp vụ.
- **Tối ưu hiệu năng phản hồi**: Tận dụng Lazy Loading route phía React kết hợp tổng hợp SQL phía Laravel Service giúp giảm kích thước gói tải xuống và giảm số lần truy vấn qua mạng.

---

## 2.3. CÁC MODULE VÀ KỸ THUẬT CỐT LÕI ĐÃ ÁP DỤNG TRONG ĐỀ TÀI

Hệ thống ứng dụng **4 nhóm kỹ thuật nòng cốt**:
1. Laravel RESTful API, Validation & Transaction (`BR-01` → `BR-10`).
2. Laravel Sanctum, RBAC & Cách ly dữ liệu theo Phòng/Chủ trọ.
3. Eloquent ORM, Supabase PostgreSQL 17 & Chiến lược Index.
4. ReactJS SPA, Tailwind CSS, TanStack Query & Tích hợp ngoài (VietQR Webhook, Gemini AI, PDF/Excel).

### 2.3.1. Module 1: Laravel Routing, Validation & RESTful API

#### a. Vai trò và chức năng
Là cửa ngõ tiếp nhận toàn bộ 80 API endpoint `/api/v1/...`, định tuyến rõ ràng theo phân hệ Chủ trọ (`/api/v1/landlord/*`), Khách thuê (`/api/v1/tenant/*`), Trợ lý AI (`/api/v1/chatbot/*`) và Webhook ngân hàng (`/api/v1/webhooks/payment`).

#### b. Các kỹ thuật đã ứng dụng
- **Định tuyến phân nhóm theo tiền tố và Middleware**: Gom nhóm route qua `Route::prefix('v1')`, áp dụng `['auth:sanctum', 'active']` và tách nhánh `role:landlord` / `role:tenant`.
- **Xác thực dữ liệu đầu vào (`$request->validate`)**: Kiểm tra chặt chẽ định dạng email, số điện thoại, ràng buộc `UNIQUE` phòng theo khu trọ (`Rule::unique('rooms', 'room_code')->where(...)`), ngày kết thúc hợp đồng `after:start_date`, định dạng ảnh `jpg,jpeg,png,webp` tối đa 5MB.
- **Chuẩn hóa ngoại lệ nghiệp vụ (`BusinessException`)**: Mọi vi phạm quy tắc kinh doanh (ví dụ: `BR_06_INVALID_METER_INDEX`, `BR_02_MAX_OCCUPANCY_REACHED`, `BR_07_DUPLICATE_INVOICE`) đều trả về HTTP `422` kèm `error_code` và thông điệp tiếng Việt thân thiện để React hiển thị trực tiếp cho người dùng.

### 2.3.2. Module 2: Laravel Sanctum & Phân quyền RBAC / Cách ly dữ liệu

#### a. Vai trò và chức năng
Đảm bảo an toàn xác thực người dùng, kiểm soát truy cập theo vai trò (Role-Based Access Control) và ngăn chặn tuyệt đối hành vi truy cập chéo dữ liệu (IDOR) giữa các chủ trọ hoặc giữa các phòng trọ.

#### b. Các kỹ thuật và kiến trúc đã áp dụng
- **Xác thực Token với Laravel Sanctum (`HasApiTokens`)**: Khi đăng nhập thành công, máy chủ cấp Personal Access Token lưu trong bảng `personal_access_tokens`. Khi đăng xuất hoặc bị Chủ trọ khóa tài khoản (`toggleUserActive`), token bị thu hồi ngay lập tức.
- **Chuỗi Middleware kiểm soát truy cập (`bootstrap/app.php`)**:
  - `EnsureUserActive`: Chặn mọi request từ tài khoản có `is_active = false` với mã `403 ACCOUNT_DISABLED`.
  - `EnsureUserRole`: Kiểm tra vai trò `landlord`/`admin` hoặc `tenant` trên từng nhóm route.
- **Cách ly dữ liệu cấp bản ghi (Ownership Isolation)**:
  - Mọi endpoint phía Chủ trọ đều xác minh `$building->landlord_id === $request->user()->id` (hoặc truy ngược qua quan hệ phòng/hợp đồng).
  - Mọi endpoint phía Khách thuê (`TenantPortalController`, `MaintenanceRequestController@tenantStore`, `GeminiChatbotService@askAsTenant`) đều truy xuất hợp đồng và hóa đơn từ `Auth::user()->tenant`, tuyệt đối không tin tưởng `room_id` hay `contract_id` do client truyền lên; mọi truy vấn hóa đơn trái phép của phòng khác đều bị chặn `403`.
- **Mã hóa mật khẩu một chiều**: Sử dụng `Hash::make()` (BCrypt với cost `BCRYPT_ROUNDS=12`) trước khi lưu vào bảng `users`.

### 2.3.3. Module 3: Eloquent ORM & Supabase PostgreSQL 17

#### a. Vai trò và chức năng
Đảm bảo giao tiếp ổn định, an toàn và hiệu năng cao giữa ứng dụng Laravel và cơ sở dữ liệu PostgreSQL 17.12 trên Supabase qua kết nối Session Pooler IPv4 (`sslmode=require`).

#### b. Các kỹ thuật và mẫu thiết kế đã áp dụng
- **Ánh xạ Eloquent Models phù hợp cấu trúc PostgreSQL**: Khai báo `casts()` chuẩn kiểu (`boolean`, `float`, `date:Y-m-d`, `datetime`, `hashed`), sử dụng `SoftDeletes` (`deleted_at`) trên 7 bảng cốt lõi (`users`, `buildings`, `room_types`, `rooms`, `services`, `contracts`, `tenants`).
- **Giao dịch ACID và Khóa bi quan (`DB::transaction` + `lockForUpdate`)**:
  - Khi lập hợp đồng (`ContractServiceManager::createContract`), bản ghi `rooms` được khóa bằng `lockForUpdate()` để ngăn hai yêu cầu đồng thời ký cùng một phòng.
  - Khi phát hành hóa đơn hoặc thanh lý hợp đồng, toàn bộ thao tác tạo `invoices`, `invoice_items`, `meter_readings` và gắn `invoice_id` cho `maintenance_requests` được bọc trong transaction nguyên tử — nếu có bất kỳ lỗi nào, toàn bộ giao dịch tự động Rollback.
- **Truy vấn tổng hợp tối ưu qua mạng (`ReportController::dashboard`)**: Thay vì tải toàn bộ bản ghi và lặp nhiều truy vấn, hệ thống sử dụng câu lệnh SQL tổng hợp của PostgreSQL (`COUNT(*) FILTER (WHERE ...)`, `GROUP BY EXTRACT(YEAR/MONTH FROM paid_at)`) giúp giảm từ 13 lượt truy vấn tuần tự xuống còn 5 truy vấn.

### 2.3.4. Module 4: ReactJS SPA, Tailwind CSS & Tích hợp ngoài

#### a. Vai trò và chức năng
Cung cấp giao diện tương tác mượt mà trên đa thiết bị và kết nối liền mạch với các dịch vụ bên ngoài (VietQR/SePay Webhook, Google Gemini AI, Email SMTP, DomPDF/PhpSpreadsheet).

#### b. Các kỹ thuật đã áp dụng
- **Frontend Code-Splitting & Caching**: Sử dụng `React.lazy` + `Suspense` cho 17 màn hình kết hợp `manualChunks` trong Vite để tách riêng `recharts`, `lucide-react`, `react-router`, `@tanstack/react-query`. Thiết lập `staleTime: 60s` trên `QueryClient` và lưu snapshot người dùng trong `useAuthStore` giúp chuyển tab và tải lại trang tức thì.
- **Thanh toán VietQR & Webhook Idempotent**: `VietQrService` sinh ảnh QR động gắn sẵn số tiền và nội dung `invoice_code`. Giao diện Khách thuê dùng `refetchInterval: 4000ms` thăm dò trạng thái hóa đơn; khi ngân hàng bắn HTTP POST về `/api/v1/webhooks/payment`, `VerifyWebhookSignature` xác thực khóa bí mật và `PaymentWebhookService` kiểm tra trùng `transaction_code` để chống gạch nợ lặp.
- **Trợ lý ảo Google Gemini API (`GeminiChatbotService`)**: Chỉ nạp nội quy, hợp đồng, chỉ số và hóa đơn của đúng phòng khách đang đăng nhập vào `systemInstruction`, ép buộc cơ chế chỉ đọc (Read-only).
- **Xuất PDF & Excel**: Sử dụng `barryvdh/laravel-dompdf` (font `DejaVu Sans` hỗ trợ UTF-8 tiếng Việt) và `phpoffice/phpspreadsheet` để xuất chứng từ hành chính và bảng biểu tài chính.

---

## 2.4. ĐÁNH GIÁ CHUNG VỀ SỰ PHÙ HỢP CỦA HỆ SINH THÁI LARAVEL + REACTJS TRONG ĐỀ TÀI

- **Tính tương thích và tốc độ phát triển**: Laravel 13 kết hợp ReactJS 19 + Tailwind CSS là bộ công nghệ trưởng thành, có hệ sinh thái thư viện phong phú (Sanctum, DomPDF, PhpSpreadsheet, TanStack Query, Recharts) đáp ứng trọn vẹn mọi yêu cầu đặc thù của bài toán quản lý nhà trọ.
- **Khả năng mở rộng và bảo trì**: Kiến trúc phân tách rõ tầng giao diện SPA và tầng Service Backend giúp dễ dàng bổ sung tính năng mới (như tích hợp thêm cổng thanh toán, nâng cấp lưu trữ ảnh đám mây hoặc phát triển app di động) mà không phá vỡ cấu trúc lõi.
- **Độ tin cậy và bảo mật cao**: Nhờ cơ chế giao dịch ACID, khóa bi quan `lockForUpdate()`, kiểm tra chữ ký Webhook và cách ly dữ liệu đa lớp theo chủ trọ/phòng, hệ thống đảm bảo an toàn tuyệt đối cho các dữ liệu tài chính và thông tin cá nhân của cư dân.

---

# CHƯƠNG 3: ĐẶC TẢ VÀ MÔ HÌNH HÓA YÊU CẦU SỬ DỤNG LƯỢC ĐỒ CHỨC NĂNG (USE CASE DIAGRAM)

## 3.1. LƯỢC ĐỒ CHỨC NĂNG (USE CASE DIAGRAM)

### 3.1.1. Xác định các tác nhân (Actors) trong hệ thống

Hệ thống **SmartStay Kiot** được thiết kế với mô hình phân quyền rõ ràng giữa các tác nhân nội bộ và dịch vụ tích hợp ngoài:

| Tác nhân (Actor) | Phân loại | Mô tả vai trò và trách nhiệm trong hệ thống |
| :--- | :--- | :--- |
| **Chủ trọ / Quản trị viên (`LANDLORD`)** | System Role | Quản lý danh sách khu trọ, nội quy, tài khoản VietQR; thiết lập loại phòng, bảng giá riêng cho Kiot, phòng và thiết bị; lập/gia hạn/thanh lý hợp đồng; quản lý cư dân, tạm trú và tài khoản khách thuê; chốt chỉ số điện nước; phát hành/hủy/duyệt/hoàn cọc hóa đơn; xử lý báo hỏng; xem thống kê và xuất PDF/Excel. |
| **Khách thuê đại diện (`TENANT`)** | System Role | Người đứng tên ký hợp đồng được cấp tài khoản đăng nhập qua Email. Có quyền xem hợp đồng, thành viên cùng phòng, trang thiết bị, nội quy khu trọ; xem lịch sử và ảnh chụp đồng hồ điện/nước; thanh toán hóa đơn qua VietQR hoặc gửi ảnh minh chứng; gửi/theo dõi phiếu báo hỏng; trò chuyện với Trợ lý ảo AI. |
| **Người ở ghép** | Data Entity (Không cấp TK) | Cư dân ở cùng phòng với người đại diện; được lưu thông tin CCCD, ngày sinh, quê quán, tình trạng tạm trú để phục vụ tính phí đầu người và xuất danh sách nộp Công an. |
| **Cổng thanh toán (SePay / PayOS Webhook)** | External Actor | Hệ thống ngân hàng bên ngoài tự động gửi tín hiệu HTTP POST Webhook về API khi khách quét mã VietQR chuyển khoản thành công để gạch nợ tức thì. |
| **Dịch vụ Email SMTP** | External Actor | Hệ thống gửi email tự động thông báo tài khoản khởi tạo cho khách mới và gửi hóa đơn kèm VietQR hằng tháng. |
| **Google Gemini API** | External Actor | Dịch vụ trí tuệ nhân tạo hỗ trợ trả lời câu hỏi về nội quy, hợp đồng, điện nước cho Khách thuê và tổng hợp công nợ cho Chủ trọ. |

---

### 3.1.2. Lược đồ Use Case tổng quát (Overall System Use Case Diagram)

*(Ghi chú: Sơ đồ Mermaid dưới đây mô tả tổng quan Use Case giữa các tác nhân; khi trình bày vào báo cáo Word có thể xuất sơ đồ từ Draw.io / PlantUML để chèn thành Hình 3.1).*

```mermaid
flowchart LR
    Landlord(["Chủ trọ (LANDLORD)"])
    Tenant(["Khách thuê (TENANT)"])
    Webhook(["SePay / PayOS Webhook"])
    Gemini(["Google Gemini AI"])
    SMTP(["Email SMTP"])

    subgraph SmartStay["Hệ thống SmartStay Kiot"]
        UC1["Đăng ký / Đăng nhập & Đổi mật khẩu"]
        UC2["Quản lý Khu trọ, Nội quy, Loại phòng & Giá Kiot"]
        UC3["Quản lý Phòng, Đặt cọc giữ chỗ & Thiết bị"]
        UC4["Lập/Gia hạn/Thanh lý Hợp đồng & Cư dân/Tạm trú"]
        UC5["Cấu hình Dịch vụ & Chốt chỉ số Điện/Nước"]
        UC6["Phát hành/Hủy Hóa đơn & Duyệt thu/Hoàn cọc"]
        UC7["Thanh toán VietQR / Gửi ảnh minh chứng"]
        UC8["Gạch nợ tự động qua Webhook"]
        UC9["Gửi & Xử lý Báo hỏng thiết bị"]
        UC10["Hỏi đáp Trợ lý ảo AI (Chỉ đọc)"]
        UC11["Thống kê Doanh thu & Xuất PDF / Excel"]
    end

    Landlord --> UC1
    Landlord --> UC2
    Landlord --> UC3
    Landlord --> UC4
    Landlord --> UC5
    Landlord --> UC6
    Landlord --> UC9
    Landlord --> UC10
    Landlord --> UC11

    Tenant --> UC1
    Tenant --> UC7
    Tenant --> UC9
    Tenant --> UC10

    UC4 -.->|Gửi TK| SMTP
    UC6 -.->|Gửi HĐ & QR| SMTP
    Webhook --> UC8
    UC10 -.-> Gemini
```

### 3.1.3. Lược đồ Use Case phân hệ người dùng

#### a. Sơ đồ Use Case — Khách chưa đăng nhập
- Đăng ký tài khoản Chủ trọ mới (`/register`).
- Đăng nhập vào hệ thống bằng Email hoặc Số điện thoại (`/login`).
*(Lưu ý: Không mở luồng đăng ký tự do cho Khách thuê theo quy định FR-1.2).*

#### b. Sơ đồ Use Case — Người dùng đã đăng nhập
- Xem thông tin tài khoản đang đăng nhập (`/auth/me`), Đổi mật khẩu (`/auth/change-password`), Đăng xuất an toàn (`/auth/logout` — thu hồi Sanctum Token).

#### c. Sơ đồ Use Case — Chủ trọ (Landlord)
- **Quản lý Cơ sở & Phòng**: Thêm/sửa/xóa mềm Khu trọ, Nội quy, cấu hình VietQR; quản lý Loại phòng & Ma trận đơn giá Kiot; quản lý Sơ đồ phòng 4 trạng thái, Giữ chỗ đặt cọc và Thiết bị phòng.
- **Quản lý Hợp đồng & Cư dân**: Lập hợp đồng + tự động cấp tài khoản cho đại diện; thêm/ghi nhận rời đi cho người ở ghép; cập nhật trạng thái tạm trú, khóa/mở khóa hoặc cấp lại mật khẩu cho khách; thanh lý giữa tháng & hoàn cọc âm.
- **Vận hành Tài chính, Bảo trì & Báo cáo**: Cấu hình 4 loại dịch vụ; chốt chỉ số điện nước (nhập tay, ảnh đồng hồ, import Excel); phát hành/hủy/nhắc nợ hóa đơn; xác nhận thu tiền mặt/duyệt ảnh bill/hoàn cọc; xử lý sự cố báo hỏng; hỏi Trợ lý điều hành AI; xem biểu đồ & xuất 3 mẫu Excel + 4 mẫu PDF.

#### d. Sơ đồ Use Case — Khách thuê (Tenant)
- **Cổng Hóa đơn & Thanh toán**: Xem danh sách & chi tiết dòng tiền hóa đơn, đối chiếu ảnh chụp đồng hồ điện/nước; quét VietQR tự động gạch nợ (polling realtime) hoặc tải ảnh minh chứng chuyển khoản; tải biên lai PDF.
- **Phòng, Hợp đồng & Nội quy**: Xem chi tiết hợp đồng đang hiệu lực, thành viên cùng phòng, tình trạng tạm trú, trang thiết bị bàn giao, lịch sử điện nước và tìm kiếm nhanh nội quy khu trọ; tải hợp đồng PDF.
- **Báo hỏng & AI**: Gửi phiếu báo hỏng gắn thiết bị cụ thể kèm ảnh hiện trạng và theo dõi tiến độ; trò chuyện hỏi đáp nội quy, điện nước, hóa đơn với Trợ lý AI SmartStay.

### 3.1.4. Lược đồ Use Case phân hệ Quản lý Khu trọ, Phòng & Hợp đồng
Bao gồm chuỗi tương tác nghiệp vụ chặt chẽ từ lúc khởi tạo khu trọ (`buildings`) → loại phòng (`room_types`) + bảng giá riêng (`room_type_services`) → phòng (`rooms`) + thiết bị (`room_assets`) → đặt cọc giữ chỗ (`reserved`) → lập hợp đồng (`active` + `occupied`) → thêm/rời người ở ghép → thanh lý trả phòng (`terminated` + `available`).

### 3.1.5. Lược đồ Use Case phân hệ Hóa đơn, Thanh toán, Bảo trì & Trợ lý AI
Bao gồm chuỗi chốt chỉ số điện/nước (`meter_readings`), báo hỏng thiết bị đồng bộ trạng thái (`maintenance_requests` ↔ `room_assets`), phát hành hóa đơn tổng hợp (`invoices` + `invoice_items`), gạch nợ hai luồng (`AUTO_WEBHOOK` / duyệt tay) và truy vấn ngữ cảnh cách ly cho Google Gemini AI.

---

## 3.2. XÁC ĐỊNH CÁC YÊU CẦU VỀ CHỨC NĂNG (FUNCTIONAL REQUIREMENTS)

Các yêu cầu chức năng của hệ thống được chuẩn hóa thành **8 phân hệ nghiệp vụ** với tổng cộng **23 chức năng chi tiết** (`FR-1.1` → `FR-8.3`):

### 3.2.1. Phân hệ 1: Đăng nhập & Cấp tài khoản (FR-1.x)

| Mã YC | Tên chức năng | Tác nhân | Mô tả chi tiết yêu cầu | Ràng buộc nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| **FR-1.1** | Đăng ký Chủ trọ & Đăng nhập phân quyền | Chủ trọ, Khách thuê | Cho phép Chủ trọ đăng ký mới; cho phép Chủ trọ và Khách thuê đăng nhập bằng Email hoặc SĐT để nhận Sanctum Token và điều hướng đúng giao diện. | Mật khẩu băm BCrypt; tài khoản bị khóa (`is_active = false`) bị chặn `403`. |
| **FR-1.2** | Tự động cấp tài khoản cho Khách thuê | Hệ thống, Chủ trọ | Khi lập hợp đồng mới, hệ thống tự tạo tài khoản `tenant` với mật khẩu ngẫu nhiên 8 ký tự cho người đại diện và gửi qua Email SMTP. | Không mở đăng ký tự do cho Khách thuê; người ở ghép không cấp tài khoản. |

### 3.2.2. Phân hệ 2: Quản lý Khu trọ, Loại phòng, Phòng & Thiết bị (FR-2.x)

| Mã YC | Tên chức năng | Tác nhân | Mô tả chi tiết yêu cầu | Ràng buộc nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| **FR-2.1** | Quản lý Khu trọ, Nội quy & Ngân hàng | Chủ trọ | Thêm/sửa/xóa mềm thông tin khu trọ (tên, địa chỉ, số tầng, ngày chốt sổ, hạn nộp), nội quy (`rules_content`) và thông tin VietQR. | Mỗi khu trọ thuộc về duy nhất 1 `landlord_id`; hỗ trợ xóa mềm (BR-10). |
| **FR-2.2** | Quản lý Loại phòng & Bảng giá Kiot | Chủ trọ | Tạo loại phòng (`Phòng đơn`, `Phòng đôi`, `Kiot mặt tiền`), quy định `max_occupancy` và thiết lập đơn giá dịch vụ riêng cho từng loại phòng. | Ràng buộc `UNIQUE(room_type_id, service_id)` (BR-01). |
| **FR-2.3** | Sơ đồ phòng & Giữ chỗ đặt cọc | Chủ trọ | Hiển thị lưới thẻ phòng theo 4 trạng thái màu; lọc theo tầng/trạng thái; đặt cọc giữ chỗ (`available` ↔ `reserved` kèm `note`) hoặc chuyển bảo trì. | Phòng đang `occupied` có hợp đồng `active` không được đổi trạng thái tự do (BR-03). |
| **FR-2.4** | Quản lý Thiết bị phòng | Chủ trọ | Thêm/sửa/xóa danh sách đồ đạc trong từng phòng (tên, mã serial, số lượng, tình trạng `good`/`damaged`/`broken`/`under_repair`). | Trạng thái thiết bị tự đồng bộ khi phát sinh/xử lý phiếu báo hỏng (BR-09). |

### 3.2.3. Phân hệ 3: Quản lý Hợp đồng & Cư dân (FR-3.x)

| Mã YC | Tên chức năng | Tác nhân | Mô tả chi tiết yêu cầu | Ràng buộc nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| **FR-3.1** | Lập & Gia hạn Hợp đồng mới | Chủ trọ | Chọn phòng `available`/`reserved`, điền thời hạn, giá thuê chốt, tiền cọc, dịch vụ đăng ký (xe máy), ghi chú bàn giao; lưu xong phòng tự chuyển `occupied`. | Khóa cứng `agreed_rent_price` suốt kỳ hạn (BR-04); tối đa 1 HĐ `active`/phòng (BR-02). |
| **FR-3.2** | Quản lý người ở, Rời đi & Tạm trú | Chủ trọ | Lưu hồ sơ người đại diện & người ở ghép (CCCD, ngày sinh, quê quán, tạm trú); thêm người ở ghép; ghi nhận người ở ghép rời đi (`left`); khóa/reset tài khoản. | Tổng cư dân `active` ≤ `max_occupancy`; người đại diện không được rời lẻ (BR-02). |
| **FR-3.3** | Thanh lý hợp đồng, Xem trước & Hoàn cọc | Chủ trọ | Chọn ngày trả phòng `D`, nhập số điện/nước chốt cuối (`move_out`), phí đền bù; xem trước quyết toán; xác nhận thanh lý và xác nhận hoàn cọc âm. | Tiền phòng `(agreed_rent_price/30)*D`; dịch vụ cố định `<15` ngày tính 50%, `>=15` tính 100%; `final_amount < 0` hoàn cọc chuyển `refunded` (BR-08). |

### 3.2.4. Phân hệ 4: Dịch vụ & Chốt chỉ số Điện/Nước (FR-4.x)

| Mã YC | Tên chức năng | Tác nhân | Mô tả chi tiết yêu cầu | Ràng buộc nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| **FR-4.1** | Cấu hình danh mục Dịch vụ | Chủ trọ | Tạo và quản lý dịch vụ theo 4 đơn vị tính: `metered` (đồng hồ), `per_room` (phòng), `per_person` (đầu người), `fixed` (số lượng đăng ký). | Hỗ trợ xóa mềm để bảo toàn lịch sử hóa đơn (BR-05, BR-10). |
| **FR-4.2** | Chốt chỉ số Điện/Nước hàng tháng | Chủ trọ | Tự lấy `new_index` gần nhất của `room_id` làm `old_index` kỳ mới (hoặc nhập tay với phòng mới); nhập số mới, upload ảnh đồng hồ và import Excel. | Bắt buộc `new_index >= old_index` ở cả UI, API và DB `CHECK` (BR-06). |

### 3.2.5. Phân hệ 5: Hóa đơn & Thanh toán 2 lựa chọn (FR-5.x)

| Mã YC | Tên chức năng | Tác nhân | Mô tả chi tiết yêu cầu | Ràng buộc nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| **FR-5.1** | Phát hành & Hủy Hóa đơn tháng | Chủ trọ | Tổng hợp tiền phòng, điện nước, dịch vụ và phí sửa chữa lỗi khách vào `invoices` & snapshot `invoice_items`; hỗ trợ hủy hóa đơn `unpaid` nhập sai. | Mỗi hợp đồng chỉ có tối đa 1 hóa đơn `monthly` chưa hủy trong cùng tháng/năm (BR-07). |
| **FR-5.2** | Tự động gửi Email kèm VietQR | Hệ thống | Khi phát hành hoặc gửi nhắc nợ, hệ thống gửi Email kèm bảng kê chi tiết và mã VietQR động chứa sẵn STK, số tiền và nội dung `invoice_code`. | Dùng `VietQrService` chuẩn Napas 247. |
| **FR-5.3** | Thanh toán Lựa chọn 1 — Duyệt thủ công | Khách thuê, Chủ trọ | Khách đóng tiền mặt hoặc upload ảnh biên lai chuyển khoản; Chủ trọ đối chiếu, duyệt thu 100% hoặc từ chối ảnh yêu cầu gửi lại. | Thanh toán đủ 100% 1 lần (BR-07); lưu sổ cái `payment_transactions`. |
| **FR-5.4** | Thanh toán Lựa chọn 2 — Webhook tự động | Webhook, Khách thuê | Nhận HTTP POST từ SePay/PayOS khi khách quét VietQR, khớp `invoice_code` và số tiền ≥ 100% thì tự động đổi hóa đơn sang `paid`. | Xác thực API Key Webhook; chống ghi nhận trùng qua `UNIQUE(transaction_code)`. |

### 3.2.6. Phân hệ 6: Báo hỏng & Sửa chữa sự cố (FR-6.x)

| Mã YC | Tên chức năng | Tác nhân | Mô tả chi tiết yêu cầu | Ràng buộc nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| **FR-6.1** | Khách gửi yêu cầu báo hỏng | Khách thuê | Chọn loại sự cố (`electric`, `plumbing`, `appliance`, `furniture`, `other`), chọn thiết bị cụ thể của phòng, mô tả và tải ảnh hiện trạng. | Thiết bị được chọn tự chuyển trạng thái `damaged` (BR-09). |
| **FR-6.2** | Chủ trọ xử lý, Từ chối & Tính phí | Chủ trọ | Cập nhật `pending` → `in_progress` → `done` (chọn `landlord`/`tenant` chịu phí và nhập `actual_cost`) hoặc `rejected`. | `rejected` trả thiết bị về `good`; lỗi `tenant` tự cộng vào hóa đơn kỳ tới và gắn `invoice_id` chống tính trùng (BR-09). |

### 3.2.7. Phân hệ 7: Trợ lý ảo AI Chatbot — Google Gemini (FR-7.x)

| Mã YC | Tên chức năng | Tác nhân | Mô tả chi tiết yêu cầu | Ràng buộc nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| **FR-7.1** | Hỏi đáp nội quy & hợp đồng | Khách thuê, Chủ trọ | Khách hỏi tự nhiên về giờ đóng cổng, quy định, điều khoản hợp đồng; Chủ trọ hỏi tổng hợp công nợ và nhờ soạn mẫu nhắc nợ. | Ngữ cảnh lấy từ `buildings.rules_content` và `contracts` của chính user. |
| **FR-7.2** | Tra cứu điện nước & hóa đơn cá nhân | Khách thuê | Tự động truy xuất chỉ số điện nước kỳ mới nhất và chi tiết hóa đơn của chính phòng khách để Gemini tổng hợp câu trả lời. | Tuyệt đối không để lộ dữ liệu của phòng khác. |
| **FR-7.3** | An toàn & Chỉ đọc | Hệ thống | Thiết lập System Instruction giới hạn AI chỉ đọc và giải đáp, không tự tạo phiếu báo hỏng hay thay đổi dữ liệu hệ thống. | Lịch sử chat lưu riêng theo `user_id` trong `chat_messages`. |

### 3.2.8. Phân hệ 8: Thống kê & Xuất file PDF / Excel (FR-8.x)

| Mã YC | Tên chức năng | Tác nhân | Mô tả chi tiết yêu cầu | Ràng buộc nghiệp vụ |
| :--- | :--- | :--- | :--- | :--- |
| **FR-8.1** | Màn hình thống kê vận hành | Chủ trọ | Hiển thị KPI doanh thu ròng, công nợ chưa thu, tỷ lệ lấp đầy, chi phí bảo trì, biểu đồ doanh thu 6 tháng và HĐ sắp hết hạn 30 ngày. | Doanh thu ròng tính từ `SUM(payment_transactions.amount)` (đã trừ khoản hoàn cọc âm). |
| **FR-8.2** | Xuất file PDF chuẩn A4 | Chủ trọ, Khách thuê | Xuất PDF Hợp đồng thuê phòng, Hóa đơn đơn lẻ / hàng loạt kèm VietQR và Bảng Nội quy khu trọ. | Sử dụng font `DejaVu Sans` hiển thị chuẩn UTF-8 tiếng Việt. |
| **FR-8.3** | Xuất file Excel (`.xlsx`) | Chủ trọ | Xuất Danh sách cư dân khai báo tạm trú Công an, Báo cáo Doanh thu & Công nợ, và Bảng kê chỉ số điện nước. | Lọc chính xác theo khu trọ và kỳ tháng/năm đang chọn. |

---

## 3.3. XÁC ĐỊNH CÁC YÊU CẦU PHI CHỨC NĂNG (NON-FUNCTIONAL REQUIREMENTS)

Các yêu cầu phi chức năng thiết lập chuẩn mực chất lượng vận hành cho hệ thống **SmartStay Kiot**:
- **NFR-SEC**: An toàn và Bảo mật thông tin (Security).
- **NFR-PERF**: Hiệu năng và Khả năng đáp ứng (Performance).
- **NFR-REL**: Độ tin cậy và Tính toàn vẹn dữ liệu (Reliability & Data Integrity).
- **NFR-USA**: Tính khả dụng và Trải nghiệm người dùng (Usability & UX).
- **NFR-COM**: Tính tương thích và Khả năng mở rộng (Compatibility & Deployability).

### 3.3.1. Yêu cầu về An toàn và Bảo mật thông tin (NFR-SEC)
- **NFR-SEC-01 (Mã hóa mật khẩu)**: 100% mật khẩu người dùng được băm một chiều bằng thuật toán **BCrypt** (`BCRYPT_ROUNDS=12`) trước khi lưu vào PostgreSQL; tuyệt đối không lưu hoặc log mật khẩu thuần.
- **NFR-SEC-02 (Kiểm soát truy cập theo vai trò & Cách ly dữ liệu từng phòng)**: Áp dụng Sanctum Token kết hợp Middleware `EnsureUserRole`, `EnsureUserActive` và kiểm tra quyền sở hữu ở tầng Controller/Service. Khách thuê phòng nào chỉ xem được hợp đồng, hóa đơn, ảnh đồng hồ và hỏi AI Chatbot về đúng dữ liệu phòng đó; mọi truy cập trái phép trả mã `403`.
- **NFR-SEC-03 (Bảo mật Webhook & Phiên làm việc)**: Endpoint `/api/v1/webhooks/payment` bắt buộc kiểm tra khóa bí mật qua `VerifyWebhookSignature` bằng `hash_equals()`. Khi đăng xuất hoặc bị khóa tài khoản, Personal Access Token bị thu hồi khỏi `personal_access_tokens`.
- **NFR-SEC-04 (Chống tấn công phổ biến)**: Chống SQL Injection bằng Eloquent Query Builder / Parameterized Queries; chống XSS qua cơ chế tự escape của React JSX; kiểm soát chặt định dạng tệp tải lên (`jpg, jpeg, png, webp`, tối đa 5MB).

### 3.3.2. Yêu cầu về Hiệu năng và Khả năng đáp ứng (NFR-PERF)
- **NFR-PERF-01 (Thời gian phản hồi)**: Các thao tác đọc dữ liệu thông thường (sơ đồ phòng, danh sách hóa đơn, tổng quan) được tối ưu để phản hồi nhanh nhờ gộp truy vấn tổng hợp PostgreSQL (giảm Dashboard từ 13 xuống 5 truy vấn), bật nén Gzip `mod_deflate` trên Apache và cache phía React Query (`staleTime: 60s`).
- **NFR-PERF-02 (Tối ưu gói tải Frontend)**: Áp dụng Route-based Code Splitting (`React.lazy`) và `manualChunks` trong Vite, tách riêng gói biểu đồ `recharts` (427 kB) khỏi gói khởi động chính (chỉ ~19.44 kB), giúp màn hình đăng nhập và thao tác hằng ngày tải nhanh ngay cả trên mạng di động 4G.
- **NFR-PERF-03 (Tối ưu truy vấn CSDL)**: Sử dụng Eager Loading có chọn lọc (`with`, chế độ `?lite=1` trên sơ đồ tổng quan) và 7 chỉ mục (Indexes) chuyên biệt trên Supabase PostgreSQL.

### 3.3.3. Yêu cầu về Độ tin cậy và Tính toàn vẹn dữ liệu (NFR-REL)
- **NFR-REL-01 (Tính toàn vẹn giao dịch ACID & Idempotency)**: Các nghiệp vụ ghi nhiều bảng (lập hợp đồng, phát hành hóa đơn, thanh lý hợp đồng, gạch nợ Webhook) đều bọc trong `DB::transaction` kết hợp `lockForUpdate()`. Webhook kiểm tra duy nhất `transaction_code` để đảm bảo nhận lặp tín hiệu ngân hàng nhiều lần vẫn chỉ ghi nhận đúng 1 giao dịch.
- **NFR-REL-02 (Xóa an toàn dữ liệu lịch sử — BR-10)**: Áp dụng `SoftDeletes` (`deleted_at`) trên 7 bảng cốt lõi để bảo toàn toàn vẹn lịch sử hóa đơn và báo cáo doanh thu nhiều năm.
- **NFR-REL-03 (Bảo toàn đơn giá lịch sử — BR-04)**: Lưu chết `agreed_rent_price` trên hợp đồng và snapshot `unit_price`, `quantity` trong `invoice_items` tại thời điểm xuất hóa đơn.

### 3.3.4. Yêu cầu về Tính khả dụng và Trải nghiệm người dùng (NFR-USA)
- **NFR-USA-01 (Giao diện trực quan)**: Sử dụng bảng màu thống nhất Warm Cream (`#FAF7F2`), Espresso (`#23140D`) và Terracotta (`#D95D24`), phân màu rõ ràng cho 4 trạng thái phòng (`available`, `reserved`, `occupied`, `maintenance`) và trạng thái hóa đơn/bảo trì.
- **NFR-USA-02 (Thiết kế tương thích đa thiết bị)**: Responsive hoàn chỉnh cho Desktop (Sidebar quản trị / Top Navbar khách thuê) và Mobile (Bottom Navigation Bar tiện thao tác bằng một tay khi quét QR hoặc đi ghi chỉ số điện nước).
- **NFR-USA-03 (Thông báo lỗi tiếng Việt rõ ràng)**: Mọi vi phạm Business Rule (như `BR-02` đủ người, `BR-06` số mới < số cũ) được phản hồi bằng thông báo tiếng Việt cụ thể ngay trên form.

### 3.3.5. Yêu cầu về Tính tương thích và Khả năng mở rộng (NFR-COM)
- **NFR-COM-01 (Tương thích trình duyệt)**: Hoạt động ổn định trên Google Chrome, Microsoft Edge, Mozilla Firefox và Safari (Desktop & Mobile).
- **NFR-COM-02 (Đóng gói & Triển khai độc lập)**: Backend đóng gói bằng `Dockerfile` chuẩn chạy ổn định trên Render hoặc bất kỳ VPS hỗ trợ Docker nào; Frontend build tĩnh triển khai trên Vercel CDN; CSDL vận hành độc lập trên Supabase PostgreSQL.
- **NFR-COM-03 (Khả năng mở rộng)**: Kiến trúc Service Layer tách biệt cho phép dễ dàng bổ sung lưu trữ ảnh đám mây (S3/Supabase Storage) hoặc ứng dụng di động mà không thay đổi cấu trúc nghiệp vụ lõi.

---

# CHƯƠNG 4: THIẾT KẾ CƠ SỞ DỮ LIỆU

## 4.1. MÔ HÌNH THỰC THỂ KẾT HỢP (ERD - ENTITY RELATIONSHIP DIAGRAM)

### 4.1.1. Phân tích các nhóm thực thể nghiệp vụ
Cơ sở dữ liệu của hệ thống **SmartStay Kiot** trên **Supabase PostgreSQL 17.12** được thiết kế chuẩn hóa đạt **Dạng chuẩn 3 (3NF)** gồm **17 bảng nghiệp vụ** (kèm bảng `personal_access_tokens` của Laravel Sanctum), chia làm **4 nhóm logic**:

- **Nhóm A: Tài khoản, Khu trọ & Phòng (5 bảng)**
  - `users`: Lưu tài khoản đăng nhập cho Chủ trọ (`landlord`/`admin`) và Khách thuê đại diện (`tenant`), kèm trạng thái kích hoạt `is_active` và xóa mềm `deleted_at`.
  - `buildings`: Lưu thông tin các khu trọ/tòa nhà thuộc `landlord_id`, cấu hình ngày chốt sổ (`billing_day`), hạn đóng tiền (`due_days`), văn bản nội quy (`rules_content`) và tài khoản ngân hàng VietQR.
  - `room_types`: Lưu phân loại phòng (`Phòng đơn tiêu chuẩn`, `Phòng đôi gác lửng`, `Kiot mặt tiền`), quy định sức chứa tối đa `max_occupancy` và giá tham khảo.
  - `rooms`: Lưu từng phòng/Kiot cụ thể với 4 trạng thái vòng đời (`available`, `reserved`, `occupied`, `maintenance`), mã phòng duy nhất trong khu và ghi chú giữ chỗ.
  - `room_assets`: Lưu danh sách trang thiết bị gắn theo từng phòng kèm mã serial, số lượng và tình trạng hiện tại (`good`, `damaged`, `broken`, `under_repair`).
- **Nhóm B: Dịch vụ, Hợp đồng & Cư dân (6 bảng)**
  - `services`: Danh mục dịch vụ của từng khu trọ với 4 phương thức tính (`metered`, `per_room`, `per_person`, `fixed`).
  - `room_type_services`: Bảng giá dịch vụ áp dụng riêng cho từng loại phòng (giúp Kiot có đơn giá điện/nước kinh doanh khác phòng thường — BR-01).
  - `contracts`: Lưu hợp đồng thuê phòng với mã `contract_code` duy nhất, ngày bắt đầu/kết thúc/trả phòng thực tế, giá thuê chốt cố định (`agreed_rent_price`), tiền cọc và ghi chú bàn giao.
  - `tenants`: Lưu hồ sơ toàn bộ cư dân thực tế (CCCD, ngày sinh, quê quán, trạng thái khai báo tạm trú); `user_id` chỉ có với người đại diện.
  - `contract_tenants`: Bảng liên kết cư dân vào hợp đồng, phân biệt người đại diện (`is_representative`), ngày dọn vào/rời đi và trạng thái cư trú (`active`, `left`).
  - `contract_services`: Lưu số lượng dịch vụ đăng ký biến động theo từng hợp đồng (ví dụ: số lượng xe máy gửi).
- **Nhóm C: Chốt điện nước & Hóa đơn (3 bảng)**
  - `meter_readings`: Lưu lịch sử chốt chỉ số điện/nước gắn với `contract_id`, phân loại `monthly` / `move_in` / `move_out` và đường dẫn ảnh chụp đồng hồ.
  - `invoices`: Lưu hóa đơn thu tiền hằng tháng (`monthly`) và quyết toán trả phòng (`final_settlement`), kèm tổng tiền, khấu trừ cọc, số tiền cuối cùng (`final_amount`, âm = hoàn cọc) và `payment_proof_url`.
  - `invoice_items`: Lưu chi tiết từng dòng khoản thu đã được snapshot đơn giá và số lượng tại thời điểm xuất hóa đơn.
- **Nhóm D: Thanh toán, Bảo trì & Trợ lý AI (3 bảng)**
  - `payment_transactions`: Sổ cái ghi nhận lịch sử giao dịch thu tiền (dương) và hoàn trả tiền cọc thừa (âm), với `transaction_code` duy nhất chống ghi nhận trùng Webhook.
  - `maintenance_requests`: Lưu yêu cầu báo hỏng thiết bị/sự cố gắn phòng, hợp đồng, người báo, thiết bị cụ thể, bên chịu phí, chi phí thực tế và `invoice_id` đã hạch toán.
  - `chat_messages`: Lưu lịch sử hội thoại giữa người dùng (`landlord`/`tenant`) và Trợ lý ảo Google Gemini AI.

### 4.1.2. Sơ đồ ERD tổng thể (Conceptual ERD)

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

### 4.1.3. Phân tích quá trình chuẩn hóa Cơ sở dữ liệu (Database Normalization Analysis)
Lược đồ 17 bảng được chuẩn hóa chặt chẽ qua 3 giai đoạn để đạt **Dạng chuẩn 3 (3NF)**:

1. **Đạt Dạng chuẩn 1 (1NF)**: Mọi thuộc tính đều mang giá trị nguyên tử (Atomic Values), không có thuộc tính đa trị hay cột lặp:
   - *Tách danh sách người ở cùng phòng*: Thay vì lưu danh sách CCCD/tên người ở ghép thành chuỗi trong bảng `contracts`, hệ thống tách thành bảng `tenants` và bảng trung gian `contract_tenants`.
   - *Tách chi tiết khoản thu hóa đơn*: Thay vì lưu các cột cố định như `electric_fee`, `water_fee`, `wifi_fee` trên bảng `invoices`, hệ thống tách thành bảng `invoice_items` để linh hoạt mở rộng bất kỳ dịch vụ nào.
   - *Tách số lượng dịch vụ đăng ký*: Tách `contract_services` thay vì lưu cứng cột `motorbike_count` trên `contracts`.
2. **Đạt Dạng chuẩn 2 (2NF)**: Thỏa mãn 1NF và mọi thuộc tính không khóa đều phụ thuộc hàm đầy đủ vào toàn bộ khóa chính:
   - *Bảng `room_type_services`*: Đơn giá `unit_price` phụ thuộc đầy đủ vào cặp `(room_type_id, service_id)`, không lưu lặp tên dịch vụ hay tên loại phòng.
   - *Bảng `contract_tenants`*: Các thuộc tính `is_representative`, `joined_at`, `left_at`, `status` phụ thuộc đầy đủ vào cả `(contract_id, tenant_id)` (một khách thuê cũ có thể ký hợp đồng ở phòng khác ở kỳ khác với vai trò/ngày vào khác).
3. **Đạt Dạng chuẩn 3 (3NF)**: Thỏa mãn 2NF và loại bỏ hoàn toàn phụ thuộc hàm bắc cầu:
   - *Tách thông tin khu trọ (`buildings`) và loại phòng (`room_types`) khỏi `rooms`*: Khi thay đổi tên khu trọ, số tài khoản VietQR hay sức chứa tối đa của loại phòng, chỉ cần cập nhật đúng 1 dòng ở `buildings` hoặc `room_types`, tránh dị thường cập nhật (Update Anomaly).
   - *Tách `tenants` khỏi `users`*: Chỉ khách đại diện mới có tài khoản trong `users`, còn toàn bộ hồ sơ cư dân phục vụ tạm trú nằm ở `tenants`, tránh lưu dư thừa cột đăng nhập trống cho người ở ghép.
   - *Lưu ý thiết kế có chủ đích (Snapshot BR-04)*: Các cột `agreed_rent_price` (trên `contracts`) và `unit_price`, `amount` (trên `invoice_items`) là **snapshot dữ liệu lịch sử tại thời điểm giao dịch**, đảm bảo hóa đơn cũ không bị sai lệch khi giá phòng hoặc giá điện thay đổi về sau.

---

## 4.2. HÌNH VẼ CÁC BẢNG VÀ MỐI QUAN HỆ HOÀN CHỈNH (PHYSICAL RELATIONAL SCHEMA)

### 4.2.1. Sơ đồ cấu trúc Bảng và Khóa (Physical Schema Diagram)
*(Ghi chú: Chèn ảnh xuất Physical Relational Schema từ Supabase Visualizer / dbdiagram.io của 17 bảng tại vị trí này trong bản Word).*

### 4.2.2. Ma trận chi tiết các Mối quan hệ Khóa ngoại (Foreign Key Constraints Matrix)
Bảng ma trận thể hiện đầy đủ các ràng buộc toàn vẹn tham chiếu (Foreign Keys) đang áp dụng thực tế trên **Supabase PostgreSQL 17.12**:

| STT | Bảng chứa FK (Bảng con) | Tên cột FK | Bảng tham chiếu (Bảng cha) | Cột PK | Kiểu quan hệ | ON DELETE | Ý nghĩa nghiệp vụ |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `buildings` | `landlord_id` | `users` | `id` | Nhiều - 1 | RESTRICT | Gắn khu trọ với Chủ sở hữu. |
| 2 | `room_types` | `building_id` | `buildings` | `id` | Nhiều - 1 | RESTRICT | Phân loại phòng thuộc từng khu trọ. |
| 3 | `rooms` | `building_id` | `buildings` | `id` | Nhiều - 1 | RESTRICT | Gắn phòng với khu trọ quản lý. |
| 4 | `rooms` | `room_type_id` | `room_types` | `id` | Nhiều - 1 | RESTRICT | Xác định loại phòng và bảng giá áp dụng. |
| 5 | `room_assets` | `room_id` | `rooms` | `id` | Nhiều - 1 | CASCADE | Xóa phòng sẽ tự xóa danh sách thiết bị gắn kèm. |
| 6 | `services` | `building_id` | `buildings` | `id` | Nhiều - 1 | RESTRICT | Danh mục dịch vụ riêng của từng khu trọ. |
| 7 | `room_type_services` | `room_type_id` | `room_types` | `id` | Nhiều - 1 | CASCADE | Xóa loại phòng sẽ xóa cấu hình giá của loại đó. |
| 8 | `room_type_services` | `service_id` | `services` | `id` | Nhiều - 1 | CASCADE | Xóa dịch vụ sẽ dọn bảng giá tương ứng. |
| 9 | `contracts` | `room_id` | `rooms` | `id` | Nhiều - 1 | RESTRICT | Bảo toàn lịch sử hợp đồng của phòng. |
| 10 | `tenants` | `user_id` | `users` | `id` | 1 - 1 (Nullable) | RESTRICT | Liên kết tài khoản cho người đại diện; ở ghép để NULL. |
| 11 | `contract_tenants` | `contract_id` | `contracts` | `id` | Nhiều - 1 | CASCADE | Gắn cư dân vào hợp đồng cụ thể. |
| 12 | `contract_tenants` | `tenant_id` | `tenants` | `id` | Nhiều - 1 | RESTRICT | Giữ toàn vẹn hồ sơ cư dân. |
| 13 | `contract_services` | `contract_id` | `contracts` | `id` | Nhiều - 1 | CASCADE | Số lượng dịch vụ đăng ký theo hợp đồng. |
| 14 | `contract_services` | `service_id` | `services` | `id` | Nhiều - 1 | RESTRICT | Tham chiếu loại dịch vụ đăng ký. |
| 15 | `meter_readings` | `contract_id` | `contracts` | `id` | Nhiều - 1 | RESTRICT | Tách bạch chỉ số điện/nước theo hợp đồng. |
| 16 | `meter_readings` | `service_id` | `services` | `id` | Nhiều - 1 | RESTRICT | Phân biệt chỉ số Điện hay Nước. |
| 17 | `invoices` | `contract_id` | `contracts` | `id` | Nhiều - 1 | RESTRICT | Giữ lịch sử hóa đơn theo hợp đồng. |
| 18 | `invoice_items` | `invoice_id` | `invoices` | `id` | Nhiều - 1 | CASCADE | Chi tiết các dòng tiền thuộc một hóa đơn. |
| 19 | `payment_transactions` | `invoice_id` | `invoices` | `id` | Nhiều - 1 | RESTRICT | Giao dịch thanh toán hoặc hoàn cọc của hóa đơn. |
| 20 | `payment_transactions` | `confirmed_by` | `users` | `id` | Nhiều - 1 (Nullable) | RESTRICT | Lưu Chủ trọ duyệt tay; NULL nếu Webhook tự động. |
| 21 | `maintenance_requests` | `room_id` | `rooms` | `id` | Nhiều - 1 | RESTRICT | Xác định phòng phát sinh sự cố. |
| 22 | `maintenance_requests` | `contract_id` | `contracts` | `id` | Nhiều - 1 (Nullable) | RESTRICT | Hợp đồng tại thời điểm khách báo hỏng. |
| 23 | `maintenance_requests` | `reported_by` | `tenants` | `id` | Nhiều - 1 (Nullable) | RESTRICT | Cư dân gửi báo hỏng. |
| 24 | `maintenance_requests` | `room_asset_id` | `room_assets` | `id` | Nhiều - 1 (Nullable) | RESTRICT | Thiết bị cụ thể bị hỏng trong phòng. |
| 25 | `maintenance_requests` | `invoice_id` | `invoices` | `id` | Nhiều - 1 (Nullable) | RESTRICT | Đánh dấu hóa đơn đã thu phí sửa chữa (chống cộng trùng). |
| 26 | `chat_messages` | `user_id` | `users` | `id` | Nhiều - 1 | CASCADE | Lịch sử trò chuyện AI gắn với tài khoản người dùng. |

### 4.2.3. Các Ràng buộc Toàn vẹn Nghiệp vụ Nâng cao (Business Logic Invariants & Rules)

| STT | Mã & Tên quy tắc | Bảng / Thực thể liên quan | Cơ chế kiểm soát | Diễn giải quy tắc & Biện pháp xử lý |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **BR-01**: Phân cấp & Giá riêng cho Kiot | `buildings`, `room_types`, `services`, `room_type_services` | `UNIQUE(room_type_id, service_id)` + Service Validation | Cây phân cấp `Chủ trọ → Khu trọ → Loại phòng → Phòng`. Mỗi loại phòng có `max_occupancy` và bảng giá dịch vụ riêng biệt cho Phòng thường vs Kiot. |
| 2 | **BR-02**: Thuê nguyên phòng & Giới hạn người | `contracts`, `contract_tenants`, `room_types` | `DB::transaction` + `lockForUpdate()` | Mỗi phòng chỉ có tối đa 1 hợp đồng `active` tại một thời điểm. Tổng cư dân `active` không vượt quá `max_occupancy`. |
| 3 | **BR-03**: Vòng đời 4 trạng thái Phòng | `rooms`, `contracts` | Service Validation (`ContractServiceManager`) | Chỉ phòng `available` hoặc `reserved` mới được lập hợp đồng mới; phòng `occupied` có HĐ `active` không thể đổi trạng thái tự do. |
| 4 | **BR-04**: Khóa cứng đơn giá | `contracts`, `invoice_items` | Snapshot Columns | Giá thuê chốt `agreed_rent_price` giữ nguyên suốt kỳ hạn HĐ; `invoice_items` lưu chết `unit_price` và `quantity` lúc xuất hóa đơn. |
| 5 | **BR-05**: 4 phương thức tính phí dịch vụ | `services`, `room_type_services`, `contract_services`, `meter_readings` | Business Service (`InvoiceService`) | `metered`: `(new - old) × price`; `per_room`: `1 × price`; `per_person`: `active_tenants × price`; `fixed`: `contract_services.quantity × price`. |
| 6 | **BR-06**: Kế thừa chỉ số liên tục theo Phòng | `meter_readings`, `contracts`, `rooms` | DB `CHECK (new_index >= old_index)` + `MeterReadingService` | Chỉ số gắn `contract_id`, nhưng `old_index` kỳ mới bắt buộc kế thừa `new_index` gần nhất theo `room_id`; phòng chưa có lịch sử được nhập tay. |
| 7 | **BR-07**: Thanh toán 100% & Chống trùng Hóa đơn | `invoices`, `payment_transactions` | Partial Unique Index (`WHERE status <> 'cancelled'`) + `PaymentWebhookService` | Thanh toán đủ 100% trong 1 lần. Mỗi `(contract_id, invoice_type, billing_month, billing_year)` chỉ có tối đa 1 hóa đơn chưa hủy. |
| 8 | **BR-08**: Thanh lý giữa tháng & Hoàn cọc | `contracts`, `invoices`, `payment_transactions` | Business Service (`CheckoutService`) | Ngày trả `D`: tiền phòng `(agreed_rent_price / 30) × D`; dịch vụ cố định `< 15` ngày tính 50%, `>= 15` ngày tính 100%; `final_amount < 0` cho phép xác nhận hoàn cọc âm và chuyển `refunded`. |
| 9 | **BR-09**: Đồng bộ Tài sản & Chống tính trùng Bảo trì | `maintenance_requests`, `room_assets`, `invoices` | `DB::transaction` + `invoice_id` guard | Báo hỏng thiết bị tự chuyển `room_assets` sang `damaged`/`under_repair`/`good`. Lỗi `tenant` khi `done` cộng vào hóa đơn kỳ tới và gắn `invoice_id` để không cộng lặp. |
| 10 | **BR-10**: Xóa an toàn (Soft Delete) | `users`, `buildings`, `room_types`, `rooms`, `services`, `contracts`, `tenants` | `deleted_at` (`SoftDeletes`) | Không xóa vật lý các thực thể cốt lõi để bảo toàn toàn vẹn lịch sử hóa đơn và báo cáo doanh thu. |

---

## 4.3. TỪ ĐIỂN DỮ LIỆU VÀ MIÊU TẢ CHI TIẾT DANH SÁCH CÁC BẢNG/CỘT (DATA DICTIONARY)

Dưới đây là đặc tả chi tiết toàn bộ **17 bảng dữ liệu** đang vận hành thực tế trên **Supabase PostgreSQL 17.12**:

### 4.3.1. Bảng `users` (Tài khoản đăng nhập)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã định danh người dùng |
| `name` | `VARCHAR` | | No | | Họ và tên |
| `email` | `VARCHAR` | UK | No | | Email đăng nhập (duy nhất) |
| `phone` | `VARCHAR` | UK | No | | Số điện thoại đăng nhập (duy nhất) |
| `password` | `VARCHAR` | | No | | Mật khẩu băm BCrypt |
| `role` | `user_role` (ENUM) | | No | `'tenant'` | Vai trò (`admin`, `landlord`, `tenant`) |
| `is_active` | `BOOLEAN` | | No | `true` | Trạng thái hoạt động / khóa tài khoản |
| `deleted_at` | `TIMESTAMPTZ` | | Yes | `NULL` | Ngày xóa mềm (BR-10) |

### 4.3.2. Bảng `buildings` (Khu trọ / Tòa nhà)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã định danh khu trọ |
| `landlord_id` | `BIGINT` | FK | No | | Tham chiếu `users(id)` (Chủ sở hữu) |
| `name` | `VARCHAR` | | No | | Tên khu trọ |
| `address` | `VARCHAR` | | No | | Địa chỉ khu trọ |
| `total_floors` | `INTEGER` | | Yes | `NULL` | Tổng số tầng |
| `billing_day` | `INTEGER` | | Yes | `NULL` | Ngày chốt hóa đơn hàng tháng (`CHECK 1..31`) |
| `due_days` | `INTEGER` | | Yes | `NULL` | Số ngày cho phép đóng tiền |
| `rules_content` | `TEXT` | | Yes | `NULL` | Văn bản nội quy dùng cho AI Chatbot |
| `bank_code` | `VARCHAR` | | Yes | `NULL` | Mã ngân hàng VietQR (VD: `MB`, `VCB`) |
| `bank_account_no` | `VARCHAR` | | Yes | `NULL` | Số tài khoản nhận tiền |
| `bank_account_name` | `VARCHAR` | | Yes | `NULL` | Tên chủ tài khoản (VIẾT HOA KHÔNG DẤU) |
| `deleted_at` | `TIMESTAMPTZ` | | Yes | `NULL` | Ngày xóa mềm (BR-10) |

### 4.3.3. Bảng `room_types` (Loại phòng & Kiot)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã định danh loại phòng |
| `building_id` | `BIGINT` | FK | No | | Tham chiếu `buildings(id)` |
| `name` | `VARCHAR` | | No | | Tên loại phòng (Phòng đơn, Kiot mặt tiền...) |
| `max_occupancy` | `INTEGER` | | Yes | `NULL` | Số người ở tối đa cho phép (BR-02) |
| `base_price` | `NUMERIC` | | No | `0` | Giá thuê tham khảo |
| `description` | `TEXT` | | Yes | `NULL` | Mô tả chi tiết loại phòng |
| `deleted_at` | `TIMESTAMPTZ` | | Yes | `NULL` | Ngày xóa mềm (BR-10) |

### 4.3.4. Bảng `rooms` (Phòng cụ thể / Kiot)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã định danh phòng |
| `building_id` | `BIGINT` | FK, UK | No | | Tham chiếu `buildings(id)` (`UNIQUE(building_id, room_code)`) |
| `room_type_id` | `BIGINT` | FK | No | | Tham chiếu `room_types(id)` |
| `room_code` | `VARCHAR` | UK | No | | Mã/số phòng (`P101`, `K01`) |
| `floor` | `INTEGER` | | Yes | `NULL` | Tầng |
| `area` | `NUMERIC` | | Yes | `NULL` | Diện tích (m²) |
| `price` | `NUMERIC` | | No | `0` | Giá thuê niêm yết hiện tại |
| `status` | `room_status` (ENUM) | | No | `'available'` | 4 trạng thái (`available`, `occupied`, `maintenance`, `reserved`) |
| `note` | `TEXT` | | Yes | `NULL` | Ghi chú phòng / thông tin cọc giữ chỗ |
| `deleted_at` | `TIMESTAMPTZ` | | Yes | `NULL` | Ngày xóa mềm (BR-10) |

### 4.3.5. Bảng `room_assets` (Trang thiết bị trong phòng)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã thiết bị |
| `room_id` | `BIGINT` | FK | No | | Tham chiếu `rooms(id)` (`ON DELETE CASCADE`) |
| `name` | `VARCHAR` | | No | | Tên thiết bị |
| `serial_code` | `VARCHAR` | | Yes | `NULL` | Mã serial thiết bị |
| `quantity` | `INTEGER` | | No | `1` | Số lượng |
| `condition_status` | `asset_condition` (ENUM) | | No | `'good'` | Tình trạng (`good`, `damaged`, `broken`, `under_repair`) |
| `note` | `TEXT` | | Yes | `NULL` | Ghi chú tình trạng chi tiết |

### 4.3.6. Bảng `services` (Danh mục dịch vụ khu trọ)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã dịch vụ |
| `building_id` | `BIGINT` | FK | No | | Tham chiếu `buildings(id)` |
| `name` | `VARCHAR` | | No | | Tên dịch vụ (Điện, Nước, Wifi, Rác, Gửi xe) |
| `unit_type` | `service_unit_type` (ENUM) | | No | | 4 cách tính (`metered`, `fixed`, `per_person`, `per_room`) |
| `unit_label` | `VARCHAR` | | Yes | `NULL` | Đơn vị hiển thị (`kWh`, `m³`, `Phòng`, `Người`, `Xe`) |
| `deleted_at` | `TIMESTAMPTZ` | | Yes | `NULL` | Ngày xóa mềm (BR-10) |

### 4.3.7. Bảng `room_type_services` (Bảng giá dịch vụ riêng theo Loại phòng)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã dòng cấu hình giá |
| `room_type_id` | `BIGINT` | FK, UK | No | | Tham chiếu `room_types(id)` (`UNIQUE(room_type_id, service_id)`) |
| `service_id` | `BIGINT` | FK, UK | No | | Tham chiếu `services(id)` |
| `unit_price` | `NUMERIC` | | No | `0` | Đơn giá áp dụng riêng cho loại phòng |

### 4.3.8. Bảng `contracts` (Hợp đồng thuê phòng)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã định danh hợp đồng |
| `contract_code` | `VARCHAR` | UK | No | | Mã hợp đồng duy nhất (VD: `HD2026001`) |
| `room_id` | `BIGINT` | FK | No | | Tham chiếu `rooms(id)` |
| `start_date` | `DATE` | | No | | Ngày bắt đầu thuê |
| `end_date` | `DATE` | | No | | Ngày hết hạn dự kiến |
| `actual_end_date` | `DATE` | | Yes | `NULL` | Ngày trả phòng thực tế khi thanh lý |
| `agreed_rent_price` | `NUMERIC` | | No | | Giá thuê chốt cố định suốt HĐ (BR-04) |
| `deposit_amount` | `NUMERIC` | | No | `0` | Tiền đặt cọc |
| `handover_note` | `TEXT` | | Yes | `NULL` | Ghi chú bàn giao tài sản |
| `status` | `contract_status` (ENUM) | | No | `'draft'` | Trạng thái (`draft`, `active`, `expired`, `terminated`) |
| `deleted_at` | `TIMESTAMPTZ` | | Yes | `NULL` | Ngày xóa mềm (BR-10) |

### 4.3.9. Bảng `tenants` (Hồ sơ toàn bộ cư dân lưu trú)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã hồ sơ cư dân |
| `user_id` | `BIGINT` | FK | Yes | `NULL` | Tham chiếu `users(id)` (chỉ có với đại diện) |
| `full_name` | `VARCHAR` | | No | | Họ và tên |
| `phone` | `VARCHAR` | | Yes | `NULL` | Số điện thoại |
| `identity_card` | `VARCHAR` | | Yes | `NULL` | Số CCCD/CMND |
| `date_of_birth` | `DATE` | | Yes | `NULL` | Ngày sinh |
| `hometown` | `VARCHAR` | | Yes | `NULL` | Quê quán phục vụ khai báo tạm trú |
| `is_temp_registered` | `BOOLEAN` | | No | `false` | Trạng thái đã khai báo tạm trú với Công an |
| `deleted_at` | `TIMESTAMPTZ` | | Yes | `NULL` | Ngày xóa mềm (BR-10) |

### 4.3.10. Bảng `contract_tenants` (Liên kết Cư dân – Hợp đồng)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã dòng liên kết |
| `contract_id` | `BIGINT` | FK | No | | Tham chiếu `contracts(id)` |
| `tenant_id` | `BIGINT` | FK | No | | Tham chiếu `tenants(id)` |
| `is_representative` | `BOOLEAN` | | No | `false` | `true`: Đại diện ký HĐ; `false`: Ở ghép |
| `joined_at` | `DATE` | | Yes | `NULL` | Ngày dọn vào ở |
| `left_at` | `DATE` | | Yes | `NULL` | Ngày rời đi |
| `status` | `contract_tenant_status` (ENUM) | | No | `'active'` | Trạng thái cư trú (`active`, `left`) |

### 4.3.11. Bảng `contract_services` (Dịch vụ đăng ký theo số lượng trên Hợp đồng)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã dòng đăng ký |
| `contract_id` | `BIGINT` | FK | No | | Tham chiếu `contracts(id)` |
| `service_id` | `BIGINT` | FK | No | | Tham chiếu `services(id)` |
| `quantity` | `INTEGER` | | No | `1` | Số lượng đăng ký (VD: số lượng xe máy) |

### 4.3.12. Bảng `meter_readings` (Lịch sử chốt chỉ số Điện / Nước)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã bản ghi chốt số |
| `contract_id` | `BIGINT` | FK | No | | Tham chiếu `contracts(id)` |
| `service_id` | `BIGINT` | FK | No | | Tham chiếu `services(id)` (Điện/Nước) |
| `billing_month` | `INTEGER` | | No | | Tháng chốt (`CHECK 1..12`) |
| `billing_year` | `INTEGER` | | No | | Năm chốt |
| `reading_date` | `DATE` | | No | | Ngày thực tế ghi chỉ số |
| `reading_type` | `reading_type` (ENUM) | | No | `'monthly'` | Loại chốt (`monthly`, `move_in`, `move_out`) |
| `old_index` | `INTEGER` | | No | `0` | Chỉ số cũ kế thừa theo `room_id` (BR-06) |
| `new_index` | `INTEGER` | | No | `0` | Chỉ số mới (`CHECK new_index >= old_index`) |
| `meter_image_url` | `VARCHAR` | | Yes | `NULL` | Ảnh chụp đồng hồ đối chiếu |

### 4.3.13. Bảng `invoices` (Hóa đơn hàng tháng & Thanh lý)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã định danh hóa đơn |
| `invoice_code` | `VARCHAR` | UK | No | | Mã hóa đơn duy nhất (nội dung CK VietQR) |
| `contract_id` | `BIGINT` | FK | No | | Tham chiếu `contracts(id)` |
| `invoice_type` | `invoice_type` (ENUM) | | No | `'monthly'` | Loại hóa đơn (`deposit`, `monthly`, `final_settlement`, `other`) |
| `billing_month` | `INTEGER` | | No | | Tháng lập (`CHECK 1..12`) |
| `billing_year` | `INTEGER` | | No | | Năm lập |
| `due_date` | `DATE` | | Yes | `NULL` | Hạn chót thanh toán |
| `subtotal_amount` | `NUMERIC` | | No | `0` | Tổng cộng trước khấu trừ cọc |
| `deposit_applied` | `NUMERIC` | | No | `0` | Tiền cọc khấu trừ khi thanh lý |
| `final_amount` | `NUMERIC` | | No | `0` | Số tiền chốt cuối (`< 0` là hoàn cọc) |
| `status` | `invoice_status` (ENUM) | | No | `'unpaid'` | Trạng thái (`unpaid`, `partial`, `paid`, `overdue`, `cancelled`, `refunded`) |
| `note` | `TEXT` | | Yes | `NULL` | Ghi chú hóa đơn |
| `payment_proof_url` | `VARCHAR(500)` | | Yes | `NULL` | Ảnh minh chứng chuyển khoản khách tải lên |

### 4.3.14. Bảng `invoice_items` (Chi tiết dòng tiền Snapshot trên Hóa đơn)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã dòng chi tiết |
| `invoice_id` | `BIGINT` | FK | No | | Tham chiếu `invoices(id)` (`ON DELETE CASCADE`) |
| `item_type` | `invoice_item_type` (ENUM) | | No | | Phân loại (`rent`, `electricity`, `water`, `service`, `repair`, `deposit`, `other`) |
| `description` | `VARCHAR` | | Yes | `NULL` | Nội dung khoản mục |
| `unit_price` | `NUMERIC` | | No | `0` | Đơn giá snapshot tại thời điểm xuất HĐ |
| `quantity` | `NUMERIC` | | No | `1` | Số lượng tiêu thụ hoặc hệ số ngày/dịch vụ |
| `amount` | `NUMERIC` | | No | `0` | Thành tiền |

### 4.3.15. Bảng `payment_transactions` (Sổ cái giao dịch thanh toán & hoàn cọc)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã bản ghi giao dịch |
| `invoice_id` | `BIGINT` | FK | No | | Tham chiếu `invoices(id)` |
| `transaction_code` | `VARCHAR` | UK | Yes | `NULL` | Mã giao dịch duy nhất (chống trùng Webhook) |
| `amount` | `NUMERIC` | | No | | Dương (`+`) khi thu; Âm (`-`) khi hoàn cọc |
| `payment_method` | `payment_method` (ENUM) | | No | `'cash'` | Kênh (`cash`, `bank_transfer`, `manual_transfer`, `auto_webhook`, `momo`, `zalopay`, `other`) |
| `paid_at` | `TIMESTAMPTZ` | | No | `now()` | Thời điểm thực hiện giao dịch |
| `confirmed_by` | `BIGINT` | FK | Yes | `NULL` | ID Chủ trọ duyệt tay; NULL nếu Webhook |
| `note` | `TEXT` | | Yes | `NULL` | Ghi chú giao dịch |

### 4.3.16. Bảng `maintenance_requests` (Yêu cầu báo hỏng & sửa chữa)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã phiếu báo hỏng |
| `room_id` | `BIGINT` | FK | No | | Tham chiếu `rooms(id)` |
| `contract_id` | `BIGINT` | FK | Yes | `NULL` | Tham chiếu `contracts(id)` |
| `reported_by` | `BIGINT` | FK | Yes | `NULL` | Tham chiếu `tenants(id)` |
| `room_asset_id` | `BIGINT` | FK | Yes | `NULL` | Tham chiếu `room_assets(id)` (nếu hỏng thiết bị cụ thể) |
| `category` | `maintenance_category` (ENUM) | | No | `'other'` | Phân loại (`electric`, `plumbing`, `furniture`, `appliance`, `other`) |
| `description` | `TEXT` | | No | | Mô tả hư hỏng |
| `image_url` | `VARCHAR` | | Yes | `NULL` | Ảnh chụp hiện trạng |
| `status` | `maintenance_status` (ENUM) | | No | `'pending'` | Tiến độ (`pending`, `in_progress`, `done`, `rejected`) |
| `payer` | `maintenance_payer` (ENUM) | | Yes | `NULL` | Bên chịu phí (`landlord`, `tenant`) |
| `actual_cost` | `NUMERIC` | | Yes | `NULL` | Chi phí sửa chữa thực tế |
| `invoice_id` | `BIGINT` | FK | Yes | `NULL` | ID hóa đơn đã hạch toán (chống tính trùng BR-09) |

### 4.3.17. Bảng `chat_messages` (Lịch sử trò chuyện Trợ lý AI)
| Tên cột | Kiểu dữ liệu | Khóa | Nullable | Mặc định | Diễn giải chức năng & Ràng buộc |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `BIGINT` | PK | No | Identity | Mã tin nhắn |
| `user_id` | `BIGINT` | FK | No | | Tham chiếu `users(id)` (`ON DELETE CASCADE`) |
| `role` | `chat_role` (ENUM) | | No | | Vai trò (`user`, `assistant`, `system`) |
| `content` | `TEXT` | | No | | Nội dung câu hỏi / phản hồi AI |
| `created_at` | `TIMESTAMPTZ` | | No | `now()` | Thời điểm gửi tin nhắn |

---

## 4.4. DANH MỤC CÁC KIỂU DỮ LIỆU LIỆT KÊ (ENUM DATA DICTIONARY)

Hệ thống định nghĩa **15 kiểu ENUM gốc** trong PostgreSQL đồng bộ chặt chẽ với tầng xử lý Laravel:

1. **`user_role`**: `admin`, `landlord`, `tenant`.
2. **`room_status`**: `available` (Trống), `reserved` (Đã cọc giữ chỗ), `occupied` (Đang thuê), `maintenance` (Bảo trì).
3. **`asset_condition`**: `good` (Tốt), `damaged` (Hư hỏng), `broken` (Hỏng nặng), `under_repair` (Đang sửa).
4. **`service_unit_type`**: `metered` (Theo đồng hồ), `per_room` (Theo phòng), `per_person` (Theo đầu người), `fixed` (Theo số lượng đăng ký).
5. **`contract_status`**: `draft`, `active` (Đang hiệu lực), `expired` (Hết hạn), `terminated` (Đã thanh lý).
6. **`contract_tenant_status`**: `active` (Đang ở), `left` (Đã rời đi).
7. **`reading_type`**: `monthly` (Chốt định kỳ), `move_in` (Nhận phòng), `move_out` (Trả phòng).
8. **`invoice_type`**: `deposit`, `monthly` (Hóa đơn tháng), `final_settlement` (Thanh lý trả phòng), `other`.
9. **`invoice_status`**: `unpaid` (Chưa thanh toán), `partial`, `paid` (Đã thanh toán), `overdue` (Quá hạn), `cancelled` (Đã hủy), `refunded` (Đã hoàn cọc).
10. **`invoice_item_type`**: `rent`, `electricity`, `water`, `service`, `repair`, `deposit`, `other`.
11. **`payment_method`**: `cash`, `bank_transfer`, `manual_transfer`, `auto_webhook`, `momo`, `zalopay`, `other`.
12. **`maintenance_category`**: `electric`, `plumbing`, `furniture`, `appliance`, `other`.
13. **`maintenance_status`**: `pending`, `in_progress`, `done`, `rejected`.
14. **`maintenance_payer`**: `landlord`, `tenant`.
15. **`chat_role`**: `user`, `assistant`, `system`.

---

## 4.5. CHIẾN LƯỢC TỐI ƯU HÓA CHỈ MỤC (INDEXING STRATEGY) VÀ TOÀN VẸN DỮ LIỆU

Để bảo đảm hiệu năng truy vấn nhanh qua kết nối đám mây Supabase và giữ chặt tính duy nhất dữ liệu, hệ thống áp dụng các nhóm chỉ mục sau:

- **Chỉ mục Khóa duy nhất (Unique Indexes)**:
  - `users_email_key (email)`, `users_phone_key (phone)`: Tăng tốc tra cứu đăng nhập bằng Email hoặc SĐT.
  - `contracts_contract_code_key (contract_code)`, `invoices_invoice_code_key (invoice_code)`: Đảm bảo mã hợp đồng và mã nội dung chuyển khoản VietQR là duy nhất toàn hệ thống.
  - `payment_transactions_transaction_code_key (transaction_code)`: Chống ghi nhận trùng giao dịch Webhook SePay/PayOS.
- **Chỉ mục Kết hợp & Partial Unique Index**:
  - `rooms_building_id_room_code_key (building_id, room_code)`: Mã phòng không trùng trong cùng một khu trọ.
  - `room_type_services_room_type_id_service_id_key (room_type_id, service_id)`: Mỗi dịch vụ chỉ có một đơn giá cho một loại phòng.
  - `invoices_active_period_unique (contract_id, invoice_type, billing_month, billing_year) WHERE status <> 'cancelled'`: Thực thi BR-07 ở cấp CSDL nhưng vẫn cho phép hủy hóa đơn `unpaid` sai để phát hành lại hóa đơn mới trong cùng tháng.
- **Chỉ mục Tối ưu Hiệu năng (Performance Indexes)**:
  - `idx_buildings_landlord (landlord_id) WHERE deleted_at IS NULL`
  - `idx_rooms_building_status (building_id, status) WHERE deleted_at IS NULL`
  - `idx_contracts_room_status (room_id, status) WHERE deleted_at IS NULL`
  - `idx_contract_tenants_contract_status (contract_id, status)`
  - `idx_invoices_contract_period (contract_id, billing_year, billing_month, status)`
  - `idx_payment_tx_paid_at (paid_at)`
  - `idx_maintenance_room_status (room_id, status)`

---

# CHƯƠNG 5: THIẾT KẾ VÀ HIỆN THỰC GIAO DIỆN NGƯỜI DÙNG

*(Ghi chú: Tại mỗi mục 5.x bên dưới, nhóm chụp ảnh màn hình thực tế từ ứng dụng web đang chạy trên Vercel để chèn vào phía trên phần mô tả giống định dạng báo cáo mẫu).*

## 5.1. GIAO DIỆN ĐĂNG NHẬP VÀ ĐĂNG KÝ CHỦ TRỌ
*Hình 5.1: Giao diện Đăng nhập & Đăng ký hệ thống SmartStay Kiot*

Trang đăng nhập (`/login`) là điểm vào chung cho cả Chủ trọ và Khách thuê, thiết kế dạng hai cột trên máy tính: cột trái màu Espresso (`#23140D`) giới thiệu các tính năng nổi bật (chốt điện nước, VietQR Webhook, Gemini AI), cột phải là biểu mẫu nhập Email hoặc Số điện thoại, mật khẩu (có nút ẩn/hiện), tùy chọn ghi nhớ đăng nhập và liên kết sang trang Đăng ký Chủ trọ (`/register`). Riêng Khách thuê được hiển thị khung lưu ý không tự đăng ký mà sử dụng tài khoản được cấp tự động qua Email khi lập hợp đồng. Sau khi đăng nhập thành công, hệ thống tự điều hướng Chủ trọ vào `/admin/dashboard` và Khách thuê vào `/tenant/invoices`.

## 5.2. GIAO DIỆN TỔNG QUAN DASHBOARD (CHỦ TRỌ)
*Hình 5.2: Giao diện Tổng quan vận hành (Admin Dashboard)*

Dashboard là màn hình tổng quan hiển thị ngay sau khi Chủ trọ đăng nhập, gồm bộ chuyển đổi nhanh **Cơ sở đang quản lý** trên Sidebar trái và 4 thẻ KPI chính: Doanh thu thực thu tháng (đã trừ khoản hoàn cọc), Tỷ lệ lấp đầy phòng, Tổng hóa đơn chưa thu và Số hợp đồng sắp hết hạn trong 30 ngày tới. Phía dưới là lưới xem nhanh Sơ đồ phòng trực quan và danh sách hợp đồng sắp hết hạn kèm nút thao tác nhanh `+ Lập hợp đồng mới`. Trên thiết bị di động, thanh Sidebar tự động chuyển thành Bottom Navigation Bar 5 mục tiện thao tác.

## 5.3. GIAO DIỆN SƠ ĐỒ PHÒNG VÀ QUẢN LÝ THIẾT BỊ
*Hình 5.3: Giao diện Sơ đồ phòng trực quan 4 trạng thái & Quản lý thiết bị*

Màn hình Sơ đồ phòng (`/admin/rooms`) hiển thị danh sách phòng/Kiot dạng thẻ màu sắc theo 4 trạng thái (`Trống`, `Đã cọc`, `Đang thuê`, `Bảo trì`), hỗ trợ lọc nhanh theo trạng thái và theo tầng. Khi nhấp vào một phòng ở cột trái, khung chi tiết bên phải cho phép Chủ trọ thực hiện **Đặt cọc giữ chỗ** (lưu tên khách và ngày dọn vào tại `rooms.note`), **Hủy giữ chỗ**, chuyển sang **Bảo trì**, **Xóa mềm** hoặc đi thẳng sang màn hình **Lập hợp đồng**. Phần dưới của khung chi tiết quản lý danh sách trang thiết bị trong phòng (`room_assets`) kèm mã serial, số lượng và tình trạng.

## 5.4. GIAO DIỆN KHU TRỌ, LOẠI PHÒNG, BẢNG GIÁ KIOT VÀ NỘI QUY
*Hình 5.4: Giao diện Cấu hình Khu trọ, Ma trận bảng giá Kiot & Nội quy*

Trang Quản lý Khu trọ & Loại phòng (`/admin/buildings`) cho phép chỉnh sửa thông tin cơ sở, ngày chốt sổ, hạn đóng tiền, tài khoản ngân hàng VietQR và tạo các loại phòng với sức chứa `max_occupancy` riêng. Điểm nổi bật là **Ma trận Bảng giá dịch vụ theo Loại phòng (`BR-01`)**, giúp Chủ trọ thiết lập đơn giá điện/nước kinh doanh cho Kiot mặt tiền tách biệt hoàn toàn với phòng trọ thường. Bên cạnh đó, màn hình Nội quy (`/admin/rules`) cung cấp trình soạn thảo `rules_content` đồng bộ trực tiếp làm tri thức cho Trợ lý ảo Gemini AI và nút xuất bảng nội quy PDF khổ A4.

## 5.5. GIAO DIỆN HỢP ĐỒNG, CƯ DÂN VÀ THANH LÝ GIỮA THÁNG
*Hình 5.5: Giao diện Lập hợp đồng, Quản lý cư dân & Quyết toán trả phòng*

Phân hệ Hợp đồng & Cư dân gồm các màn hình: Danh sách Hợp đồng (`/admin/contracts`), Lập hợp đồng mới (`/admin/contracts/create`), Quản lý Cư dân & Tạm trú (`/admin/tenants`) và Thanh lý trả phòng (`/admin/contracts/:id/checkout`). Khi lập hợp đồng, giao diện chỉ liệt kê phòng `available`/`reserved`, khóa giá thuê thỏa thuận (`BR-04`), kiểm soát sĩ số tối đa (`BR-02`), cho phép xem trước thông tin tài khoản sẽ cấp qua SMTP và sao chép gửi Zalo. Ở màn hình Thanh lý giữa tháng, sau khi nhập ngày trả thực tế và chỉ số chốt cuối, hệ thống hiển thị **Phiếu quyết toán tính thử** chia lẻ tiền phòng theo ngày, xét mốc 15 ngày (50%/100%), khấu trừ tiền cọc và hiển thị nút **Xác nhận đã hoàn tiền cọc** nếu kết quả mang giá trị âm.

## 5.6. GIAO DIỆN DỊCH VỤ VÀ CHỐT CHỈ SỐ ĐIỆN / NƯỚC
*Hình 5.6: Giao diện Bảng chốt chỉ số điện nước & Danh mục dịch vụ*

Màn hình Điện nước & Dịch vụ (`/admin/utilities`) gồm 2 tab: Cấu hình Danh mục Dịch vụ theo 4 cách tính (`BR-05`) và Bảng chốt chỉ số hàng tháng. Tại bảng chốt số, hệ thống tự động điền và khóa chỉ số cũ (`old_index`) kế thừa từ chỉ số mới gần nhất của từng phòng (`BR-06`), đồng thời cho phép nhập tay đối với phòng mới chưa có lịch sử. Nếu Chủ trọ nhập số mới nhỏ hơn số cũ, ô nhập tự động báo lỗi đỏ inline ngay lập tức. Ngoài ra, hệ thống hỗ trợ **Nhập hàng loạt từ Excel** và **Tải ảnh chụp đồng hồ** cho từng phòng để khách thuê đối chiếu.

## 5.7. GIAO DIỆN HÓA ĐƠN, VIETQR VÀ SỔ CÁI GIAO DỊCH
*Hình 5.7: Giao diện Quản lý Hóa đơn, Duyệt minh chứng & Sổ cái giao dịch*

Trang Hóa đơn & VietQR (`/admin/invoices`) hiển thị danh sách hóa đơn theo tháng/năm và trạng thái (`Chưa thanh toán`, `Đã thanh toán`, `Đã hoàn cọc`, `Đã hủy`), kèm nút **Phát hành Hóa đơn tháng** hàng loạt (tự động chặn trùng `BR-07`), **Gửi nhắc nợ Email**, **Hủy hóa đơn** nhập sai (`unpaid`), tải PDF và **Xác nhận thu tiền thủ công** (Tiền mặt/Chuyển khoản) hoặc duyệt ảnh biên lai khách tải lên. Tab **Sổ cái Giao dịch** liệt kê toàn bộ lịch sử thu tiền dương (`+`) và chi hoàn cọc âm (`-`) từ bảng `payment_transactions` kèm mã giao dịch đối soát Webhook.

## 5.8. GIAO DIỆN BÁO HỎNG VÀ SỬA CHỮA SỰ CỐ
*Hình 5.8: Giao diện Quản lý sự cố & Phân định chi phí sửa chữa*

Màn hình Báo hỏng & Bảo trì (`/admin/maintenance`) cho phép Chủ trọ lọc phiếu theo trạng thái (`Chờ tiếp nhận`, `Đang sửa`, `Hoàn thành`, `Từ chối`), xem ảnh chụp hiện trạng và thiết bị gặp sự cố. Khi chuyển sang `Hoàn thành`, Chủ trọ chọn **Chủ trọ chịu phí** hoặc **Khách thuê chịu phí** kèm số tiền thực tế; nếu khách chịu, hệ thống hiển thị ghi chú tự động cộng khoản phí này vào hóa đơn kỳ tới và gắn `invoice_id` để chống tính trùng (`BR-09`).

## 5.9. GIAO DIỆN THỐNG KÊ VÀ TRUNG TÂM XUẤT PDF / EXCEL
*Hình 5.9: Giao diện Thống kê doanh thu 6 tháng & Trung tâm xuất báo cáo*

Trang Thống kê & Xuất file (`/admin/reports`) trực quan hóa doanh thu thực tế 6 tháng gần nhất bằng thư viện **Recharts**, hiển thị cơ cấu trạng thái hóa đơn, tỷ lệ lấp đầy và tổng chi phí bảo trì. Tab **Trung tâm Xuất PDF / Excel** cung cấp 3 mẫu xuất Excel (`.xlsx`: Danh sách Khai báo Tạm trú Công an, Báo cáo Doanh thu & Công nợ, Bảng chốt Điện/Nước) và 3 mẫu xuất PDF chuẩn A4 (In hàng loạt Hóa đơn + VietQR, Hợp đồng thuê phòng, Bảng Nội quy).

## 5.10. GIAO DIỆN CỔNG KHÁCH THUÊ (TENANT PORTAL) VÀ TRỢ LÝ ẢO AI
*Hình 5.10: Giao diện Hóa đơn VietQR, Phòng & Trợ lý AI phía Khách thuê*

Cổng Khách thuê được thiết kế ưu tiên thiết bị di động (Mobile-First) với 4 tab cố định ở cạnh dưới màn hình: **Hóa đơn** (`/tenant/invoices` — xem chi tiết khoản thu, ảnh đồng hồ, quét VietQR tự động cập nhật trạng thái mỗi 4 giây hoặc tải ảnh biên lai lên để Chủ trọ duyệt), **Phòng & HĐ** (`/tenant/room` — tải Hợp đồng PDF, xem thiết bị bàn giao, lịch sử điện nước và tìm kiếm nội quy), **Báo hỏng** (`/tenant/maintenance` — gửi phiếu kèm ảnh & chọn thiết bị phòng) và **Trợ lý AI** (`/tenant/chatbot` — hỏi đáp tự nhiên bằng tiếng Việt dựa trên dữ liệu riêng của phòng mình).

---

# CHƯƠNG 6: KẾT LUẬN

## 6.1. KẾT QUẢ ĐẠT ĐƯỢC

### 6.1.1. Về mặt lý thuyết và kiến trúc công nghệ
1. **Làm chủ kiến trúc Client–Server tách rời hiện đại**:
   - Xây dựng hoàn chỉnh tầng Backend **RESTful API** bằng **PHP 8.4 & Laravel 13** với 80 endpoints `/api/v1/*`, tách biệt tầng Controller – Service Layer – Eloquent Model.
   - Xây dựng tầng Frontend **SPA** bằng **ReactJS 19 + Vite 8 + Tailwind CSS v4**, tối ưu tốc độ tải qua `React.lazy` Code Splitting, `manualChunks` và cache dữ liệu thông minh bằng TanStack Query.
2. **Hiện thực hóa hệ thống bảo mật đa lớp và toàn vẹn giao dịch**:
   - Xác thực Stateless Token với **Laravel Sanctum**, kiểm soát phân quyền theo vai trò (`EnsureUserRole`, `EnsureUserActive`) và cách ly dữ liệu nghiêm ngặt theo từng Chủ trọ/từng Phòng.
   - Bảo mật mật khẩu bằng thuật toán **BCrypt** (`BCRYPT_ROUNDS=12`), xác thực chữ ký Webhook SePay/PayOS qua `VerifyWebhookSignature`, đảm bảo tính nguyên tử ACID với `DB::transaction` + `lockForUpdate()` và chống ghi nhận giao dịch trùng (Idempotency).
3. **Thiết kế và tối ưu Cơ sở dữ liệu Quan hệ chuẩn hóa 3NF**:
   - Xây dựng lược đồ gồm **17 bảng dữ liệu** trên **Supabase PostgreSQL 17.12**, chuẩn hóa 3NF với 26 ràng buộc khóa ngoại, 15 kiểu dữ liệu liệt kê (ENUM), Partial Unique Index cho hóa đơn tháng chưa hủy và 7 chỉ mục tối ưu hiệu năng truy vấn.

### 6.1.2. Về mặt sản phẩm phần mềm và nghiệp vụ thực tế
Hệ thống **SmartStay Kiot** đã hoàn thiện trọn vẹn **8 phân hệ nghiệp vụ** (`FR-1.1` → `FR-8.3`) và tuân thủ **10 quy tắc vận hành (`BR-01` → `BR-10`)**:
- Quản lý đa khu trọ, tách biệt bảng giá dịch vụ giữa **Phòng trọ thường** và **Kiot mặt tiền** (`BR-01`).
- Quản lý sơ đồ phòng 4 trạng thái (`available`, `reserved`, `occupied`, `maintenance`), đặt cọc giữ chỗ và thiết bị phòng (`BR-03`).
- Tự động cấp tài khoản qua Email SMTP khi lập hợp đồng, khóa cứng giá thuê thỏa thuận (`BR-04`), kiểm soát giới hạn người ở (`BR-02`), ghi nhận người ở ghép rời đi và thanh lý giữa tháng chia lẻ theo ngày kèm hoàn cọc âm (`BR-08`).
- Chốt điện nước kế thừa liên tục theo phòng (`BR-06`), nhập Excel và đính kèm ảnh đồng hồ đối chiếu.
- Phát hành hóa đơn tháng đủ 4 cách tính (`BR-05`), chống trùng hóa đơn (`BR-07`), hủy hóa đơn nhập sai, hỗ trợ thanh toán 2 lựa chọn (VietQR Webhook tự động 24/7 và duyệt tay kèm minh chứng).
- Đồng bộ báo hỏng với trạng thái thiết bị phòng và tự động cộng phí sửa chữa lỗi khách thuê vào hóa đơn kỳ tới không trùng lặp (`BR-09`).
- Tích hợp **Trợ lý ảo Google Gemini AI** chỉ đọc, cách ly dữ liệu theo từng phòng; thống kê biểu đồ 6 tháng và xuất 3 mẫu Excel + 4 mẫu PDF tiếng Việt chuẩn A4.
- Đã đóng gói và triển khai thành công lên môi trường đám mây thực tế (**Vercel + Render Docker + Supabase PostgreSQL**).

---

## 6.2. ƯU, KHUYẾT ĐIỂM HIỆN TẠI

### 6.2.1. Các ưu điểm nổi bật
- **Bám sát nghiệp vụ thực tế nhà trọ kết hợp Kiot**: Giải quyết đúng các bài toán khó thường gặp ngoài thực tế như tách giá điện/nước Kiot, chia lẻ tiền phòng và dịch vụ theo mốc 15 ngày khi trả phòng giữa tháng, hoàn tiền cọc thừa và kế thừa chỉ số đồng hồ qua nhiều đời khách.
- **Bảo toàn dữ liệu tài chính chặt chẽ**: Nhờ cơ chế khóa cứng giá thuê, snapshot `invoice_items`, xóa mềm (`deleted_at`) và `DB::transaction`, số liệu doanh thu và hóa đơn cũ luôn chính xác tuyệt đối.
- **Thanh toán linh hoạt & Giao diện tối ưu đa thiết bị**: Kết hợp cả gạch nợ tự động VietQR Webhook lẫn duyệt tay ảnh chuyển khoản; tốc độ tải Frontend nhẹ (~19.44 kB bundle chính) nhờ tách chunk và caching.

### 6.2.2. Nhìn nhận các khuyết điểm và hạn chế tồn tại
1. **Lưu trữ ảnh tải lên còn phụ thuộc ổ đĩa cục bộ của container (`Storage::disk('public')`)**:
   - Ảnh đồng hồ điện nước, ảnh báo hỏng và ảnh biên lai chuyển khoản hiện lưu trên filesystem cục bộ của container Render; khi container khởi động lại hoặc rebuild trên gói Free, các file ảnh upload mới có thể bị mất.
2. **Độ trễ khởi động nguội (Cold Start) trên hạ tầng Render Free**:
   - Ở gói miễn phí của Render, máy chủ Backend tự tạm nghỉ sau 15 phút không có truy cập, khiến yêu cầu đầu tiên sau thời gian nghỉ mất khoảng 40–50 giây để khởi động lại.
3. **Chưa có ứng dụng di động gốc (Native Mobile App) & Thông báo đẩy**:
   - Dù giao diện web responsive tốt trên điện thoại, hệ thống chưa gửi được Push Notification trực tiếp ra màn hình khóa hoặc tin nhắn tự động qua Zalo OA/ZNS khi đến hạn đóng tiền.

---

## 6.3. HƯỚNG PHÁT TRIỂN TRONG TƯƠNG LAI

Để hoàn thiện và mở rộng **SmartStay Kiot** cho quy mô thương mại lớn hơn, nhóm đề xuất các hướng phát triển tiếp theo:
1. **Chuyển lưu trữ tệp tin lên Cloud Object Storage (Supabase Storage / AWS S3)**:
   - Thay thế lưu trữ cục bộ bằng Supabase Storage hoặc S3 kèm CDN để đảm bảo 100% ảnh đồng hồ, ảnh báo hỏng và minh chứng chuyển khoản không bị mất khi deploy lại hoặc mở rộng nhiều server.
2. **Tích hợp thông báo đa kênh tự động (Zalo ZNS & Web Push Notification)**:
   - Bổ sung gửi nhắc nợ hóa đơn, thông báo tiếp nhận sửa chữa và cảnh báo hợp đồng sắp hết hạn qua Zalo ZNS hoặc Push Notification trực tiếp tới điện thoại cư dân.
3. **Ứng dụng AI Vision (OCR) đọc chỉ số đồng hồ tự động**:
   - Cho phép Chủ trọ chụp ảnh đồng hồ điện/nước bằng điện thoại để mô hình Gemini Vision tự nhận diện và điền sẵn chỉ số mới vào bảng chốt số hằng tháng, rút ngắn tối đa thời gian nhập liệu.

---

# TÀI LIỆU THAM KHẢO

1. Tài liệu đặc tả chính thức Laravel Framework (Routing, Eloquent ORM, Sanctum, Validation, Mail) — *laravel.com/docs*.
2. Tài liệu chính thức React & React Router — *react.dev* & *reactrouter.com*.
3. Tài liệu Tailwind CSS v4 & TanStack Query v5 — *tailwindcss.com* & *tanstack.com/query*.
4. Tài liệu PostgreSQL 17 & Supabase Connection Pooler — *postgresql.org/docs* & *supabase.com/docs*.
5. Tài liệu tích hợp VietQR QuickLink, SePay Webhook & Google Gemini API — *vietqr.io*, *sepay.vn* & *ai.google.dev*.

---

# PHỤ LỤC: CẤU HÌNH DEPLOY (DOCKER, RENDER & VERCEL)

### A. Cấu hình Backend Docker (`backend/Dockerfile`)
```dockerfile
FROM php:8.4-apache

RUN apt-get update && apt-get install -y \
    git unzip libpq-dev libpng-dev libjpeg62-turbo-dev \
    libfreetype6-dev libzip-dev libicu-dev libxml2-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo pdo_pgsql pgsql gd zip intl bcmath xml opcache \
    && a2enmod rewrite headers deflate \
    && printf '<IfModule mod_deflate.c>\n  AddOutputFilterByType DEFLATE application/json text/html text/plain text/css application/javascript\n</IfModule>\n' > /etc/apache2/conf-available/gzip.conf \
    && a2enconf gzip \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /var/www/html
COPY . /var/www/html

ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri -e 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf

RUN composer install --no-dev --optimize-autoloader --no-interaction \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs storage/app/public bootstrap/cache \
    && rm -rf public/storage \
    && php artisan storage:link \
    && chown -R www-data:www-data storage bootstrap/cache public/storage \
    && chmod +x /var/www/html/docker/entrypoint.sh

EXPOSE 10000
ENTRYPOINT ["/var/www/html/docker/entrypoint.sh"]
```

### B. Cấu hình Frontend Vercel SPA Rewrite (`frontend/vercel.json`)
```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```
