# Phần 1.1 — Kiến trúc Frontend & Design System (ReactJS + Tailwind CSS)

Tài liệu này quy định kiến trúc mã nguồn, thư viện đề xuất, hệ thống thiết kế (Design System) chuẩn hóa theo mockup **SmartStay Kiot**, cơ chế phân quyền giao diện và quy chuẩn kết nối API cho tầng Frontend.

---

## 1. Tech Stack đề xuất

| Hạng mục | Công nghệ / Thư viện | Mục đích sử dụng |
| :--- | :--- | :--- |
| **Core Framework** | React 18+ / 19 + Vite | Xây dựng SPA tốc độ cao, HMR nhanh |
| **Styling** | Tailwind CSS v3/v4 | Utility-first CSS, tùy biến token màu & responsive mobile/desktop |
| **Routing** | React Router v6/v7 | Phân tách route `/admin/*` (`LANDLORD`) và `/tenant/*` (`TENANT`) |
| **Server State** | TanStack Query (React Query v5) | Cache dữ liệu API, auto-refetch (polling trạng thái thanh toán VietQR), optimistic UI |
| **Client State** | Zustand | Lưu thông tin `user`, `token`, `selectedBuildingId` |
| **HTTP Client** | Axios | Gắn Bearer Token Sanctum, interceptor xử lý `401`/`403`/`422`, upload `multipart/form-data` |
| **Form & Validation** | React Hook Form + Zod | Validate form phía client đồng bộ với Laravel `FormRequest` (tiếng Việt) |
| **Icons & Charts** | Lucide React + Recharts | Bộ icon thống nhất và biểu đồ doanh thu 6 tháng, donut trạng thái hóa đơn |
| **Notifications** | Sonner hoặc React Hot Toast | Thông báo thao tác thành công / cảnh báo lỗi nghiệp vụ |

---

## 2. Cấu trúc thư mục dự án Frontend

```text
frontend/
├── public/
├── src/
│   ├── api/
│   │   ├── axiosClient.ts          # Cấu hình Axios instance, interceptors, token
│   │   ├── authApi.ts
│   │   ├── buildingApi.ts
│   │   ├── roomTypeApi.ts
│   │   ├── roomApi.ts
│   │   ├── contractApi.ts
│   │   ├── tenantApi.ts
│   │   ├── serviceApi.ts
│   │   ├── meterReadingApi.ts
│   │   ├── invoiceApi.ts
│   │   ├── maintenanceApi.ts
│   │   ├── chatbotApi.ts
│   │   └── reportApi.ts
│   ├── components/
│   │   ├── ui/                     # Button, Input, Select, Modal, Drawer, Badge, Card, Table, Tabs
│   │   ├── common/
│   │   │   ├── StatusBadge.tsx     # Badge trạng thái Phòng / HĐ / Hóa đơn / Bảo trì
│   │   │   ├── CurrencyText.tsx    # Format VNĐ (vd: 6.000.000 đ) & giá trị âm hoàn cọc
│   │   │   ├── VietQRModal.tsx     # Hiển thị mã VietQR, copy STK, nội dung CK
│   │   │   ├── ImageUploader.tsx   # Upload & preview ảnh (đồng hồ, sự cố, minh chứng CK)
│   │   │   └── EmptyState.tsx
│   │   └── guards/
│   │       ├── AuthGuard.tsx       # Chặn chưa đăng nhập
│   │       └── RoleGuard.tsx       # Phân tách LANDLORD vs TENANT
│   ├── layouts/
│   │   ├── AuthLayout.tsx          # Split-screen (Web) / Centered card (Mobile)
│   │   ├── AdminLayout.tsx         # Sidebar Espresso (Web) + Bottom Tabs (Mobile)
│   │   └── TenantLayout.tsx        # Top Navbar (Web) + Bottom Tabs (Mobile)
│   ├── features/
│   │   ├── auth/                   # Login, LandlordRegister, ForgotPassword
│   │   ├── admin/
│   │   │   ├── dashboard/          # Tổng quan + Sơ đồ phòng trực quan
│   │   │   ├── buildings/          # Khu trọ, Loại phòng, Bảng giá Kiot, Nội quy
│   │   │   ├── rooms/              # Chi tiết phòng, Giữ chỗ cọc, Thiết bị phòng
│   │   │   ├── contracts/          # Danh sách, Tạo HĐ, Thanh lý & Hoàn cọc, Cư dân
│   │   │   ├── utilities/          # Dịch vụ & Bảng chốt chỉ số điện/nước hàng tháng
│   │   │   ├── invoices/           # Hóa đơn, Duyệt bill thủ công, Sổ cái giao dịch
│   │   │   ├── maintenance/        # Quản lý báo hỏng & tính phí
│   │   │   ├── reports/            # Thống kê & Trung tâm xuất PDF/Excel
│   │   │   └── assistant/          # Trợ lý điều hành Gemini AI cho Chủ trọ
│   │   └── tenant/
│   │       ├── invoices/           # Hóa đơn tháng, VietQR, Upload minh chứng, Biên lai
│   │       ├── room-contract/      # Hợp đồng, Thành viên, Thiết bị, Lịch sử điện nước, Nội quy
│   │       ├── maintenance/        # Gửi báo hỏng & theo dõi tiến độ
│   │       └── chatbot/            # Trợ lý ảo SmartStay AI
│   ├── stores/
│   │   └── useAuthStore.ts         # user, token, activeBuildingId, logout()
│   ├── utils/
│   │   ├── format.ts               # Format tiền VNĐ, ngày dd/MM/yyyy, CCCD
│   │   └── constants.ts            # Enum labels, màu badge
│   ├── routes/
│   │   └── AppRouter.tsx
│   ├── App.tsx
│   └── main.tsx
├── tailwind.config.js
└── package.json
```

---

## 3. Design System (Chuẩn hóa theo giao diện SmartStay Kiot)

### 3.1. Bảng màu (Tailwind Theme Tokens)

Giao diện sử dụng tông **Ấm (Warm Cream & Terracotta)** kết hợp **Espresso Brown** cho thanh điều hướng, giúp dễ nhìn cả khi thao tác bảng biểu dài lẫn trên màn hình điện thoại:

| Token | Mã Hex | Vai trò sử dụng |
| :--- | :--- | :--- |
| `brand-sidebar` | `#23140D` | Nền Sidebar Admin (Web), Header Mobile, Panel trái trang Login/Register |
| `brand-primary` | `#D95D24` | Nút CTA chính (`Lưu hợp đồng`, `Phát hành hóa đơn`, `Đăng nhập`), tab active |
| `brand-primary-hover` | `#B84A18` | Trạng thái hover của nút chính |
| `brand-primary-soft` | `#FFF1EA` | Nền pill thông báo nhẹ, highlight card active |
| `surface-bg` | `#FAF7F2` | Nền tổng thể của toàn bộ trang (Warm Cream) |
| `surface-card` | `#FFFFFF` | Nền Card, Table, Modal |
| `surface-border` | `#EADFD6` | Viền card, bảng, input |
| `text-main` | `#261811` | Chữ tiêu đề và nội dung chính |
| `text-muted` | `#7A6A60` | Nhãn phụ, mô tả trường, placeholder |

### 3.2. Màu sắc Trạng thái (Status Semantic Colors)

| Nhóm trạng thái | Giá trị Enum | Nhãn tiếng Việt | Màu chữ / Viền / Nền |
| :--- | :--- | :--- | :--- |
| **Trạng thái Phòng (BR-03)** | `AVAILABLE` | Trống | Xanh lá (`bg-emerald-50 text-emerald-700 border-emerald-200`) |
| | `RESERVED` | Đã cọc | Vàng hổ phách (`bg-amber-50 text-amber-700 border-amber-200`) |
| | `OCCUPIED` | Đang thuê | Cam đất (`bg-orange-50 text-orange-700 border-orange-200`) |
| | `MAINTENANCE` | Bảo trì | Xám đá (`bg-slate-100 text-slate-700 border-slate-300`) |
| **Trạng thái Hóa đơn** | `UNPAID` | Chưa thanh toán | Vàng/Cam (`bg-amber-50 text-amber-700`) |
| | `PAID` | Đã thanh toán | Xanh lá (`bg-emerald-50 text-emerald-700`) |
| | `REFUNDED` | Đã hoàn cọc | Xanh dương (`bg-sky-50 text-sky-700`) |
| | `CANCELLED` | Đã hủy | Xám gạch ngang (`bg-slate-100 text-slate-500 line-through`) |
| **Trạng thái Bảo trì** | `PENDING` | Chờ tiếp nhận | Vàng (`bg-amber-50 text-amber-700`) |
| | `IN_PROGRESS` | Đang sửa chữa | Xanh dương (`bg-blue-50 text-blue-700`) |
| | `COMPLETED` | Hoàn thành | Xanh lá (`bg-emerald-50 text-emerald-700`) |
| | `REJECTED` | Từ chối | Đỏ (`bg-red-50 text-red-700`) |
| **Trạng thái Thiết bị** | `GOOD` | Tốt | Xanh lá |
| | `DAMAGED` | Hư hỏng | Đỏ |
| | `REPAIRING` | Đang sửa | Vàng/Cam |

### 3.3. Cấu hình `tailwind.config.js` gợi ý

```js
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          sidebar: "#23140D",
          primary: "#D95D24",
          hover: "#B84A18",
          soft: "#FFF1EA",
        },
        surface: {
          bg: "#FAF7F2",
          card: "#FFFFFF",
          border: "#EADFD6",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
```

---

## 4. Kiến trúc Layout Đa thiết bị (Web & Mobile Responsive)

Hệ thống phục vụ 2 ngữ cảnh thiết bị khác nhau rõ rệt:

1. **Admin Layout (Chủ trọ — `LANDLORD`)**:
   - **Desktop (`>= lg`)**: Sidebar cố định bên trái (`260px`, nền `#23140D`), gồm:
     - Dropdown chuyển nhanh **Cơ sở đang quản lý** (`buildings`).
     - Menu dọc 9 mục: `Tổng quan`, `Sơ đồ phòng`, `Khu trọ & Loại phòng`, `Chốt điện nước & Dịch vụ`, `Hợp đồng & Cư dân`, `Hóa đơn & VietQR` (kèm badge số lượng chờ duyệt), `Báo hỏng & Bảo trì` (kèm badge phiếu mới), `Thống kê & Xuất file`, `Khu trọ & Nội quy`, `Trợ lý AI`.
     - Chân sidebar hiển thị Avatar + Tên Chủ trọ + nút Đăng xuất.
   - **Mobile (`< lg`)**: Header tối giản + **Bottom Navigation Bar** cố định (4–5 tab chính: `Phòng & Kiot`, `Điện nước`, `Hợp đồng`, `Hóa đơn`, và nút menu mở rộng cho `Báo hỏng` / `Thống kê` / `Trợ lý AI`).

2. **Tenant Layout (Khách thuê — `TENANT`)**:
   - **Desktop (`>= md`)**: Top Navigation Bar màu `#23140D` gồm logo `SmartStay Kiot`, 4 liên kết (`Hóa đơn & Mã QR`, `Hợp đồng & Nội quy`, `Báo hỏng`, `Trợ lý AI`) và pill thông tin phòng bên phải (VD: `Trần Thị Mai • Kiot K01`).
   - **Mobile (`< md`)**: **Bottom Navigation Bar** 4 tab cố định (`Hóa đơn`, `Phòng & HĐ`, `Báo hỏng`, `Trợ lý AI`).

---

## 5. Xác thực, Phân quyền & Kết nối API

### 5.1. Luồng phân quyền Route (`AuthGuard` & `RoleGuard`)

- Khi mở ứng dụng: đọc `token` từ `localStorage` (hoặc `sessionStorage` nếu không tick "Ghi nhớ đăng nhập"), gọi `GET /api/v1/auth/me` để đồng bộ `user`.
- Sau khi `POST /api/v1/auth/login` thành công:
  - Nếu `user.role === 'LANDLORD'` → điều hướng tới `/admin/dashboard`.
  - Nếu `user.role === 'TENANT'` → điều hướng tới `/tenant/invoices`.
- Nếu tài khoản `TENANT` truy cập URL `/admin/*` → `RoleGuard` redirect về `/tenant/invoices`. Ngược lại `LANDLORD` vào `/tenant/*` → redirect về `/admin/dashboard`.

### 5.2. Chuẩn hóa `axiosClient`

- Gắn header `Authorization: Bearer <token>` và `Accept: application/json`.
- Interceptor response:
  - `401 Unauthorized`: Xóa token, reset store, chuyển về `/login`.
  - `403 Forbidden`: Hiển thị toast `"Bạn không có quyền truy cập dữ liệu phòng/khu trọ này"`.
  - `422 Unprocessable Entity`: Trả `errors` map theo field để React Hook Form hiển thị `setError()` ngay dưới input (ví dụ lỗi BR-06: `"Chỉ số mới (950) phải lớn hơn hoặc bằng chỉ số cũ (980)"`).
- Upload file (ảnh đồng hồ, ảnh báo hỏng, ảnh minh chứng chuyển khoản): gửi `multipart/form-data`, giới hạn preview client `<= 5MB` (`JPG`, `PNG`, `WEBP`).
- Tải file PDF / Excel: cấu hình `responseType: 'blob'`, đọc tên file từ header `Content-Disposition` và kích hoạt download trình duyệt.
