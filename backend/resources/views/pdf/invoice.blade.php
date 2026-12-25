<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<style>
    body { font-family: 'DejaVu Sans', sans-serif; font-size: 12px; color: #222; line-height: 1.5; }
    h1 { text-align: center; font-size: 17px; margin-bottom: 4px; text-transform: uppercase; }
    .meta { text-align: center; color: #555; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0; }
    th, td { border: 1px solid #ccc; padding: 7px 8px; }
    th { background: #f5f0eb; text-align: left; }
    .num { text-align: right; }
    .total { font-size: 15px; font-weight: bold; color: #b84a18; text-align: right; margin-top: 8px; }
    .qr-box { margin-top: 16px; border: 1px dashed #ccc; padding: 12px; }
</style>
</head>
<body>
    <h1>PHIẾU BÁO TIỀN TRỌ & HÓA ĐƠN</h1>
    <div class="meta">Mã hóa đơn: <strong>{{ $invoice->invoice_code }}</strong> • Tháng {{ $invoice->billing_month }}/{{ $invoice->billing_year }} • Hạn thanh toán: {{ $invoice->due_date?->format('d/m/Y') ?? '-' }}</div>

    <p><strong>Khu trọ:</strong> {{ $invoice->contract?->room?->building?->name }} — <strong>Phòng:</strong> {{ $invoice->contract?->room?->room_code }}<br>
    <strong>Trạng thái:</strong> {{ strtoupper($invoice->status) }}</p>

    <table>
        <thead>
            <tr>
                <th>Khoản mục</th>
                <th class="num">Số lượng</th>
                <th class="num">Đơn giá</th>
                <th class="num">Thành tiền</th>
            </tr>
        </thead>
        <tbody>
            @foreach($invoice->items as $item)
                <tr>
                    <td>{{ $item->description }}</td>
                    <td class="num">{{ $item->quantity }}</td>
                    <td class="num">{{ number_format($item->unit_price, 0, ',', '.') }} đ</td>
                    <td class="num">{{ number_format($item->amount, 0, ',', '.') }} đ</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <div class="total">
        Tổng cộng: {{ number_format($invoice->subtotal_amount, 0, ',', '.') }} đ<br>
        @if($invoice->deposit_applied > 0)
            Khấu trừ tiền cọc: -{{ number_format($invoice->deposit_applied, 0, ',', '.') }} đ<br>
        @endif
        Số tiền thanh toán cuối cùng: {{ number_format($invoice->final_amount, 0, ',', '.') }} đ
    </div>

    @if($invoice->final_amount > 0 && $building?->bank_code && $building?->bank_account_no)
        <div class="qr-box">
            <strong>Thông tin chuyển khoản VietQR (Tự động gạch nợ):</strong><br>
            Ngân hàng: {{ $building->bank_code }} • STK: {{ $building->bank_account_no }} • Chủ TK: {{ $building->bank_account_name }}<br>
            Nội dung chuyển khoản bắt buộc: <strong>{{ $invoice->invoice_code }}</strong>
            @if(!empty($qrDataUri))
                <div style="margin-top:8px;"><img src="{{ $qrDataUri }}" style="width:160px;height:auto;" alt="VietQR"></div>
            @endif
        </div>
    @endif
</body>
</html>
