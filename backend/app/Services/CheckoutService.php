<?php

namespace App\Services;

use App\Exceptions\BusinessException;
use App\Models\Contract;
use App\Models\ContractTenant;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\MaintenanceRequest;
use App\Models\MeterReading;
use App\Models\PaymentTransaction;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CheckoutService
{
    public function __construct(
        private readonly MeterReadingService $meterReadingService,
    ) {}

    /**
     * BR-08: Prorated room rent (agreed_rent_price / 30 * D),
     * 50% (<15 days) or 100% (>=15 days) fixed services,
     * checkout meter consumption, unbilled tenant repairs, compensation, minus deposit.
     */
    public function previewCheckout(Contract $contract, string $actualEndDate, array $meterInputs, float $compensationAmount = 0): array
    {
        $contract->loadMissing([
            'room.building',
            'room.roomType.servicePrices.service',
            'activeContractTenants',
            'contractServices',
        ]);

        if ($contract->status !== 'active') {
            throw new BusinessException('Chỉ có thể thanh lý hợp đồng đang hiệu lực.', 'CONTRACT_NOT_ACTIVE');
        }

        $endCarbon = Carbon::parse($actualEndDate);
        $daysInMonth = max(1, $endCarbon->day);
        $fixedFactor = $daysInMonth < 15 ? 0.5 : 1.0;

        $items = [];

        // 1. Prorated room rent
        $dailyRate = $contract->agreed_rent_price / 30;
        $proratedRent = round($dailyRate * $daysInMonth, 0);
        $items[] = [
            'item_type' => 'rent',
            'description' => "Tiền phòng lẻ {$daysInMonth} ngày (".number_format($contract->agreed_rent_price, 0, ',', '.')." / 30 × {$daysInMonth})",
            'unit_price' => round($dailyRate, 2),
            'quantity' => $daysInMonth,
            'amount' => $proratedRent,
        ];

        $activePeople = max(1, $contract->activeContractTenants->count());
        $registeredServices = $contract->contractServices->keyBy('service_id');
        $meterMap = collect($meterInputs)->keyBy('service_id');
        $servicePrices = $contract->room?->roomType?->servicePrices ?? collect();
        $resolvedReadings = [];

        foreach ($servicePrices as $sp) {
            $service = $sp->service;
            if (! $service) {
                continue;
            }

            $unitPrice = (float) $sp->unit_price;
            if ($service->unit_type === 'metered') {
                $input = $meterMap->get($service->id);
                if (! $input) {
                    throw new BusinessException("Vui lòng nhập chỉ số {$service->name} chốt trả phòng.", 'MISSING_CHECKOUT_METER');
                }

                $inheritedOld = $this->meterReadingService->getPreviousIndexForRoom($contract->room_id, $service->id);
                $oldIndex = $inheritedOld !== null ? $inheritedOld : (int) ($input['old_index'] ?? 0);
                $newIndex = (int) $input['new_index'];

                if ($newIndex < $oldIndex) {
                    throw new BusinessException(
                        "Lỗi BR-06: Chỉ số {$service->name} mới ({$newIndex}) phải >= chỉ số cũ ({$oldIndex}).",
                        'BR_06_INVALID_METER_INDEX'
                    );
                }

                $consumed = $newIndex - $oldIndex;
                $resolvedReadings[] = [
                    'service_id' => $service->id,
                    'old_index' => $oldIndex,
                    'new_index' => $newIndex,
                ];

                $lower = mb_strtolower($service->name);
                $itemType = str_contains($lower, 'điện') ? 'electricity' : (str_contains($lower, 'nước') ? 'water' : 'service');

                $items[] = [
                    'item_type' => $itemType,
                    'description' => "{$service->name} chốt trả phòng ({$oldIndex} - {$newIndex} {$service->unit_label})",
                    'unit_price' => $unitPrice,
                    'quantity' => $consumed,
                    'amount' => round($unitPrice * $consumed, 0),
                ];
            } elseif ($unitPrice > 0) {
                $baseQty = match ($service->unit_type) {
                    'per_room' => 1,
                    'per_person' => $activePeople,
                    'fixed' => (int) ($registeredServices->get($service->id)?->quantity ?? 0),
                    default => 0,
                };

                if ($baseQty > 0) {
                    $qty = round($baseQty * $fixedFactor, 2);
                    $percentLabel = $fixedFactor === 0.5 ? '50% (<15 ngày)' : '100% (>=15 ngày)';
                    $items[] = [
                        'item_type' => 'service',
                        'description' => "{$service->name} ({$percentLabel})",
                        'unit_price' => $unitPrice,
                        'quantity' => $qty,
                        'amount' => round($unitPrice * $qty, 0),
                    ];
                }
            }
        }

        // 3. Unbilled tenant repairs (BR-09)
        $repairs = MaintenanceRequest::where('contract_id', $contract->id)
            ->where('status', 'done')
            ->where('payer', 'tenant')
            ->whereNull('invoice_id')
            ->where('actual_cost', '>', 0)
            ->get();

        foreach ($repairs as $repair) {
            $cost = (float) $repair->actual_cost;
            $items[] = [
                'item_type' => 'repair',
                'description' => 'Phí sửa chữa: '.mb_strimwidth($repair->description, 0, 80, '...'),
                'unit_price' => $cost,
                'quantity' => 1,
                'amount' => $cost,
            ];
        }

        // 4. Extra damage compensation
        if ($compensationAmount > 0) {
            $items[] = [
                'item_type' => 'other',
                'description' => 'Phí đền bù hư hỏng tài sản khi trả phòng',
                'unit_price' => $compensationAmount,
                'quantity' => 1,
                'amount' => $compensationAmount,
            ];
        }

        $subtotal = array_sum(array_column($items, 'amount'));
        $depositApplied = (float) $contract->deposit_amount;
        $finalAmount = $subtotal - $depositApplied;

        return [
            'days_stayed' => $daysInMonth,
            'fixed_service_factor' => $fixedFactor,
            'items' => $items,
            'subtotal_amount' => $subtotal,
            'deposit_applied' => $depositApplied,
            'final_amount' => $finalAmount,
            'is_refund_required' => $finalAmount < 0,
            'resolved_readings' => $resolvedReadings,
            'repair_ids' => $repairs->pluck('id')->all(),
        ];
    }

    public function executeCheckout(Contract $contract, string $actualEndDate, array $meterInputs, float $compensationAmount = 0, ?string $note = null): Invoice
    {
        return DB::transaction(function () use ($contract, $actualEndDate, $meterInputs, $compensationAmount, $note) {
            $locked = Contract::with('room')->lockForUpdate()->findOrFail($contract->id);
            $preview = $this->previewCheckout($locked, $actualEndDate, $meterInputs, $compensationAmount);
            $endCarbon = Carbon::parse($actualEndDate);

            // Save checkout meter readings
            foreach ($preview['resolved_readings'] as $r) {
                MeterReading::create([
                    'contract_id' => $locked->id,
                    'service_id' => $r['service_id'],
                    'billing_month' => $endCarbon->month,
                    'billing_year' => $endCarbon->year,
                    'reading_date' => $endCarbon->toDateString(),
                    'reading_type' => 'move_out',
                    'old_index' => $r['old_index'],
                    'new_index' => $r['new_index'],
                ]);
            }

            $invoiceCode = sprintf('TL%s%s', $endCarbon->format('Ym'), preg_replace('/[^A-Z0-9]/i', '', strtoupper($locked->room->room_code)));
            if (Invoice::where('invoice_code', $invoiceCode)->exists()) {
                $invoiceCode .= strtoupper(Str::random(3));
            }

            $invoice = Invoice::create([
                'invoice_code' => $invoiceCode,
                'contract_id' => $locked->id,
                'invoice_type' => 'final_settlement',
                'billing_month' => $endCarbon->month,
                'billing_year' => $endCarbon->year,
                'due_date' => $endCarbon->toDateString(),
                'subtotal_amount' => $preview['subtotal_amount'],
                'deposit_applied' => $preview['deposit_applied'],
                'final_amount' => $preview['final_amount'],
                'status' => $preview['final_amount'] == 0.0 ? 'paid' : 'unpaid',
                'note' => $note,
            ]);

            foreach ($preview['items'] as $item) {
                InvoiceItem::create([
                    'invoice_id' => $invoice->id,
                    ...$item,
                ]);
            }

            if (! empty($preview['repair_ids'])) {
                MaintenanceRequest::whereIn('id', $preview['repair_ids'])
                    ->update(['invoice_id' => $invoice->id]);
            }

            $locked->update([
                'actual_end_date' => $endCarbon->toDateString(),
                'status' => 'terminated',
            ]);

            ContractTenant::where('contract_id', $locked->id)
                ->where('status', 'active')
                ->update([
                    'status' => 'left',
                    'left_at' => $endCarbon->toDateString(),
                ]);

            $locked->room->update(['status' => 'available']);

            return $invoice->load(['items', 'contract.room']);
        });
    }

    public function confirmRefund(Invoice $invoice, int $landlordUserId, ?string $note = null): Invoice
    {
        return DB::transaction(function () use ($invoice, $landlordUserId, $note) {
            $locked = Invoice::lockForUpdate()->findOrFail($invoice->id);

            if ($locked->final_amount >= 0) {
                throw new BusinessException('Hóa đơn này không có tiền cọc thừa cần hoàn trả.', 'NO_REFUND_NEEDED');
            }

            if ($locked->status === 'refunded') {
                throw new BusinessException('Hóa đơn này đã được xác nhận hoàn cọc trước đó.', 'ALREADY_REFUNDED');
            }

            PaymentTransaction::create([
                'invoice_id' => $locked->id,
                'transaction_code' => 'REFUND-'.now()->format('YmdHis').'-'.$locked->id,
                'amount' => $locked->final_amount, // Negative amount per BR-08
                'payment_method' => 'cash',
                'paid_at' => now(),
                'confirmed_by' => $landlordUserId,
                'note' => $note ?: 'Chủ trọ xác nhận hoàn trả tiền cọc thừa khi thanh lý hợp đồng.',
            ]);

            $locked->update(['status' => 'refunded']);

            return $locked->fresh(['items', 'transactions']);
        });
    }
}
