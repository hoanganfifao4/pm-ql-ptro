<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"></head>
<body style="font-family: Arial, sans-serif; color: #261811; line-height: 1.6;">
    <h2>Thông báo Hóa đơn {{ $invoice->invoice_code }}</h2>
    <p>Kỳ thanh toán: Tháng {{ $invoice->billing_month }}/{{ $invoice->billing_year }} • Hạn chót: {{ $invoice->due_date?->format('d/m/Y') }}</p>
    <table style="width:100%; border-collapse: collapse; margin: 12px 0;">
        <thead>
            <tr style="background:#FAF7F2;">
                <th style="border:1px solid #EADFD6;padding:8px;text-align:left;">Khoản mục</th>
                <th style="border:1px solid #EADFD6;padding:8px;text-align:right;">SL</th>
                <th style="border:1px solid #EADFD6;padding:8px;text-align:right;">Đơn giá</th>
                <th style="border:1px solid #EADFD6;padding:8px;text-align:right;">Thành tiền</th>
            </tr>
        </thead>
        <tbody>
            @foreach($invoice->items as $item)
                <tr>
                    <td style="border:1px solid #EADFD6;padding:8px;">{{ $item->description }}</td>
                    <td style="border:1px solid #EADFD6;padding:8px;text-align:right;">{{ $item->quantity }}</td>
                    <td style="border:1px solid #EADFD6;padding:8px;text-align:right;">{{ number_format($item->unit_price, 0, ',', '.') }} đ</td>
                    <td style="border:1px solid #EADFD6;padding:8px;text-align:right;">{{ number_format($item->amount, 0, ',', '.') }} đ</td>
                </tr>
            @endforeach
        </tbody>
    </table>
    <p style="font-size:18px;"><strong>Tổng cần thanh toán: {{ number_format($invoice->final_amount, 0, ',', '.') }} đ</strong></p>
    @if($vietQrUrl)
        <div style="margin-top: 16px;">
            <p>Quét mã VietQR dưới đây để tự động gạch nợ (Nội dung CK: <strong>{{ $invoice->invoice_code }}</strong>):</p>
            <img src="{{ $vietQrUrl }}" alt="VietQR" style="width:240px;height:auto;border:1px solid #EADFD6;border-radius:8px;" />
        </div>
    @endif
</body>
</html>
