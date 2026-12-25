<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"></head>
<body style="font-family: Arial, sans-serif; color: #261811; line-height: 1.6;">
    <h2>Chào {{ $user->name }},</h2>
    <p>Hợp đồng thuê phòng <strong>{{ $contract->room?->room_code }}</strong> ({{ $contract->contract_code }}) tại <strong>{{ $contract->room?->building?->name }}</strong> đã được tạo thành công.</p>
    <div style="background: #FAF7F2; border: 1px solid #EADFD6; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <p style="margin: 4px 0;"><strong>Cổng đăng nhập:</strong> {{ config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:5173')) }}</p>
        <p style="margin: 4px 0;"><strong>Email / SĐT đăng nhập:</strong> {{ $user->email }} / {{ $user->phone }}</p>
        <p style="margin: 4px 0;"><strong>Mật khẩu tạm thời:</strong> <code style="background:#FFF1EA;padding:2px 6px;border-radius:4px;">{{ $plainPassword }}</code></p>
    </div>
    <p>Vui lòng đăng nhập để đổi mật khẩu, xem hóa đơn VietQR hàng tháng và gửi yêu cầu hỗ trợ kỹ thuật khi cần.</p>
</body>
</html>
