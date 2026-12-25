<?php

namespace App\Services;

use App\Exceptions\BusinessException;
use App\Models\Invoice;
use App\Models\PaymentTransaction;
use Illuminate\Support\Facades\DB;

class PaymentWebhookService
{
    public function confirmManualPayment(Invoice $invoice, int $landlordId, string $method, ?string $note = null): Invoice
    {
        return DB::transaction(function () use ($invoice, $landlordId, $method, $note) {
            $locked = Invoice::lockForUpdate()->findOrFail($invoice->id);

            if (! in_array($locked->status, ['unpaid', 'overdue', 'partial'], true)) {
                throw new BusinessException('Hóa đơn không ở trạng thái chờ thanh toán.', 'INVALID_INVOICE_STATUS');
            }

            if ($locked->final_amount < 0) {
                throw new BusinessException('Hóa đơn âm tiền cần dùng chức năng Xác nhận hoàn cọc.', 'USE_REFUND_ENDPOINT');
            }

            $prefix = $method === 'cash' ? 'CASH' : 'MANUAL';

            PaymentTransaction::create([
                'invoice_id' => $locked->id,
                'transaction_code' => "{$prefix}-".now()->format('YmdHis')."-{$locked->id}",
                'amount' => $locked->final_amount,
                'payment_method' => $method,
                'paid_at' => now(),
                'confirmed_by' => $landlordId,
                'note' => $note ?: 'Chủ trọ xác nhận thu đủ 100% hóa đơn (BR-07).',
            ]);

            $locked->update(['status' => 'paid']);

            return $locked->fresh(['items', 'transactions']);
        });
    }

    public function handleWebhook(array $payload): array
    {
        $txCode = (string) ($payload['id'] ?? $payload['referenceCode'] ?? $payload['transaction_code'] ?? '');
        $content = (string) ($payload['content'] ?? $payload['description'] ?? '');
        $amount = (float) ($payload['transferAmount'] ?? $payload['amount'] ?? 0);

        if ($txCode === '') {
            throw new BusinessException('Thiếu mã giao dịch từ Webhook.', 'MISSING_TRANSACTION_CODE', 400);
        }

        if (! preg_match('/\b((?:HD|TL)\d{6}[A-Z0-9-]+)\b/i', $content, $matches)) {
            return [
                'processed' => false,
                'reason' => 'Không tìm thấy mã hóa đơn trong nội dung chuyển khoản.',
            ];
        }

        $invoiceCode = strtoupper($matches[1]);

        return DB::transaction(function () use ($txCode, $invoiceCode, $amount, $content) {
            // Idempotency check
            if (PaymentTransaction::where('transaction_code', $txCode)->exists()) {
                return [
                    'processed' => true,
                    'idempotent' => true,
                    'invoice_code' => $invoiceCode,
                ];
            }

            $invoice = Invoice::where('invoice_code', $invoiceCode)->lockForUpdate()->first();
            if (! $invoice) {
                return [
                    'processed' => false,
                    'reason' => "Không tìm thấy hóa đơn {$invoiceCode}.",
                ];
            }

            if ($invoice->status === 'paid') {
                return [
                    'processed' => true,
                    'idempotent' => true,
                    'invoice_code' => $invoiceCode,
                ];
            }

            if ($invoice->status !== 'unpaid' && $invoice->status !== 'overdue') {
                return [
                    'processed' => false,
                    'reason' => "Hóa đơn {$invoiceCode} đang ở trạng thái {$invoice->status}.",
                ];
            }

            // BR-07: Must pay 100% of invoice amount
            if ($amount < (float) $invoice->final_amount) {
                return [
                    'processed' => false,
                    'reason' => "Số tiền chuyển ({$amount}) nhỏ hơn giá trị hóa đơn ({$invoice->final_amount}) theo quy định BR-07.",
                ];
            }

            PaymentTransaction::create([
                'invoice_id' => $invoice->id,
                'transaction_code' => $txCode,
                'amount' => $amount,
                'payment_method' => 'auto_webhook',
                'paid_at' => now(),
                'confirmed_by' => null,
                'note' => "Webhook tự động khớp: {$content}",
            ]);

            $invoice->update(['status' => 'paid']);

            return [
                'processed' => true,
                'invoice_code' => $invoiceCode,
                'transaction_code' => $txCode,
            ];
        });
    }
}
