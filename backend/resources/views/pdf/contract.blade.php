<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<style>
    body { font-family: 'DejaVu Sans', sans-serif; font-size: 12px; color: #222; line-height: 1.5; }
    h1 { text-align: center; font-size: 18px; margin-bottom: 4px; text-transform: uppercase; }
    .sub { text-align: center; color: #555; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; }
    th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; }
    th { background: #f5f0eb; }
    .section { margin-top: 14px; font-weight: bold; text-transform: uppercase; font-size: 13px; border-bottom: 1px solid #ddd; padding-bottom: 3px; }
    .sign-grid { width: 100%; margin-top: 28px; border: none; }
    .sign-grid td { border: none; text-align: center; width: 50%; vertical-align: top; }
</style>
</head>
<body>
    <h1>HỢP ĐỒNG THUÊ PHÒNG / KIOT</h1>
    <div class="sub">Mã hợp đồng: <strong>{{ $contract->contract_code }}</strong> • {{ $contract->room?->building?->name }}</div>

    <div class="section">1. Thông tin các bên</div>
    <p><strong>Bên cho thuê (Chủ trọ):</strong> {{ $contract->room?->building?->landlord?->name }} — SĐT: {{ $contract->room?->building?->landlord?->phone }}<br>
    <strong>Địa chỉ khu trọ:</strong> {{ $contract->room?->building?->address }}</p>
    @php $rep = $contract->contractTenants->firstWhere('is_representative', true)?->tenant; @endphp
    <p><strong>Bên thuê (Người đại diện):</strong> {{ $rep?->full_name }} — CCCD: {{ $rep?->identity_card }} — SĐT: {{ $rep?->phone }}<br>
    <strong>Quê quán:</strong> {{ $rep?->hometown }}</p>

    <div class="section">2. Thông tin phòng & Điều khoản tài chính</div>
    <table>
        <tr><th>Phòng / Kiot</th><td>{{ $contract->room?->room_code }} ({{ $contract->room?->roomType?->name }}) — Tầng {{ $contract->room?->floor }}</td></tr>
        <tr><th>Thời hạn thuê</th><td>{{ $contract->start_date?->format('d/m/Y') }} đến {{ $contract->end_date?->format('d/m/Y') }}</td></tr>
        <tr><th>Giá thuê chốt cố định (BR-04)</th><td><strong>{{ number_format($contract->agreed_rent_price, 0, ',', '.') }} đ / tháng</strong></td></tr>
        <tr><th>Tiền đặt cọc</th><td>{{ number_format($contract->deposit_amount, 0, ',', '.') }} đ</td></tr>
        <tr><th>Ghi chú bàn giao</th><td>{{ $contract->handover_note ?: 'Đầy đủ trang thiết bị theo biên bản.' }}</td></tr>
    </table>

    <div class="section">3. Danh sách cư dân lưu trú & Dịch vụ đăng ký</div>
    <table>
        <thead><tr><th>Họ tên</th><th>Vai trò</th><th>CCCD</th><th>Quê quán</th></tr></thead>
        <tbody>
            @foreach($contract->contractTenants as $ct)
                <tr>
                    <td>{{ $ct->tenant?->full_name }}</td>
                    <td>{{ $ct->is_representative ? 'Đại diện hợp đồng' : 'Ở ghép' }}</td>
                    <td>{{ $ct->tenant?->identity_card }}</td>
                    <td>{{ $ct->tenant?->hometown }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    @if($contract->room?->assets?->isNotEmpty())
        <div class="section">4. Trang thiết bị bàn giao trong phòng</div>
        <table>
            <thead><tr><th>Tên thiết bị</th><th>Mã Serial</th><th>Số lượng</th><th>Tình trạng</th></tr></thead>
            <tbody>
                @foreach($contract->room->assets as $asset)
                    <tr>
                        <td>{{ $asset->name }}</td>
                        <td>{{ $asset->serial_code ?: '-' }}</td>
                        <td>{{ $asset->quantity }}</td>
                        <td>{{ $asset->condition_status }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    <table class="sign-grid">
        <tr>
            <td><strong>ĐẠI DIỆN BÊN CHO THUÊ</strong><br><br><br><br>{{ $contract->room?->building?->landlord?->name }}</td>
            <td><strong>ĐẠI DIỆN BÊN THUÊ</strong><br><br><br><br>{{ $rep?->full_name }}</td>
        </tr>
    </table>
</body>
</html>
