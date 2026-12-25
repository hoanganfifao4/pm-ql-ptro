<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<style>
    body { font-family: 'DejaVu Sans', sans-serif; font-size: 12px; color: #222; line-height: 1.5; }
    .page-break { page-break-after: always; }
    h1 { text-align: center; font-size: 17px; margin-bottom: 4px; text-transform: uppercase; }
    .meta { text-align: center; color: #555; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; }
    th, td { border: 1px solid #ccc; padding: 6px 8px; }
    th { background: #f5f0eb; text-align: left; }
    .num { text-align: right; }
    .total { font-size: 14px; font-weight: bold; color: #b84a18; text-align: right; margin-top: 8px; }
</style>
</head>
<body>
@foreach($invoices as $idx => $entry)
    @php $invoice = $entry['invoice']; $building = $entry['building']; @endphp
    <div class="{{ $idx < count($invoices) - 1 ? 'page-break' : '' }}">
        <h1>PHIẾU BÁO TIỀN TRỌ & HÓA ĐƠN</h1>
        <div class="meta">Mã: <strong>{{ $invoice->invoice_code }}</strong> • Tháng {{ $invoice->billing_month }}/{{ $invoice->billing_year }} • Phòng {{ $invoice->contract?->room?->room_code }}</div>
        <table>
            <thead><tr><th>Khoản mục</th><th class="num">SL</th><th class="num">Đơn giá</th><th class="num">Thành tiền</th></tr></thead>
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
        <div class="total">Tổng thanh toán: {{ number_format($invoice->final_amount, 0, ',', '.') }} đ</div>
        @if($building?->bank_code && $building?->bank_account_no)
            <p>Chuyển khoản: <strong>{{ $building->bank_code }}</strong> - STK: <strong>{{ $building->bank_account_no }}</strong> ({{ $building->bank_account_name }}) — Nội dung: <strong>{{ $invoice->invoice_code }}</strong></p>
        @endif
    </div>
@endforeach
</body>
</html>
