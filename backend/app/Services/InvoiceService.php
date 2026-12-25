<?php

namespace App\Services;

use App\Exceptions\BusinessException;
use App\Mail\MonthlyInvoiceMail;
use App\Models\Building;
use App\Models\Contract;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\MaintenanceRequest;
use App\Models\MeterReading;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class InvoiceService
{
    public function __construct(
        private readonly VietQrService $vietQrService,
    ) {}

    public function generateMonthlyForBuilding(int $buildingId, int $month, int $year, ?int $onlyContractId = null): array
    {
        $building = Building::findOrFail($buildingId);

        $contractsQuery = Contract::with([
            'room.roomType.servicePrices.service',
            'activeContractTenants.tenant.user',
            'contractServices',
        ])
            ->where('status', 'active')
            ->whereHas('room', fn ($q) => $q->where('building_id', $buildingId));

        if ($onlyContractId !== null) {
            $contractsQuery->where('id', $onlyContractId);
        }

        $contracts = $contractsQuery->get();
        $created = [];
        $skipped = [];

        foreach ($contracts as $contract) {
            $exists = Invoice::where('contract_id', $contract->id)
                ->where('invoice_type', 'monthly')
                ->where('billing_month', $month)
                ->where('billing_year', $year)
                ->where('status', '!=', 'cancelled')
                ->exists();

            if ($exists) {
                $skipped[] = [
                    'contract_code' => $contract->contract_code,
                    'room_code' => $contract->room?->room_code,
                    'reason' => 'Đã tồn tại hóa đơn hợp lệ trong tháng này (BR-07).',
                ];
                continue;
            }

            $invoice = $this->createMonthlyInvoiceForContract($building, $contract, $month, $year);
            $created[] = $invoice;

            // Send email notification with VietQR
            $repEmail = $contract->activeContractTenants
                ->firstWhere('is_representative', true)?->tenant?->user?->email;

            if ($repEmail) {
                try {
                    $qrUrl = $this->vietQrService->buildQrUrl($invoice, $building);
                    Mail::to($repEmail)->send(new MonthlyInvoiceMail($invoice, $qrUrl));
                } catch (\Throwable $e) {
                    Log::warning("Failed to send MonthlyInvoiceMail for {$invoice->invoice_code}: ".$e->getMessage());
                }
            }
        }

        return [
            'created' => $created,
            'skipped' => $skipped,
        ];
    }

    private function createMonthlyInvoiceForContract(Building $building, Contract $contract, int $month, int $year): Invoice
    {
        return DB::transaction(function () use ($building, $contract, $month, $year) {
            $lockedContract = Contract::lockForUpdate()->findOrFail($contract->id);

            // Double check inside transaction (BR-07)
            $already = Invoice::where('contract_id', $lockedContract->id)
                ->where('invoice_type', 'monthly')
                ->where('billing_month', $month)
                ->where('billing_year', $year)
                ->where('status', '!=', 'cancelled')
                ->exists();

            if ($already) {
                throw new BusinessException('Lỗi BR-07: Đã tồn tại hóa đơn tháng hợp lệ cho hợp đồng này.', 'BR_07_DUPLICATE_INVOICE');
            }

            $items = [];

            // 1. Fixed agreed rent price (BR-04)
            $items[] = [
                'item_type' => 'rent',
                'description' => "Tiền thuê phòng {$contract->room?->room_code} (Tháng {$month}/{$year})",
                'unit_price' => (float) $lockedContract->agreed_rent_price,
                'quantity' => 1,
                'amount' => (float) $lockedContract->agreed_rent_price,
            ];

            $activePeople = max(1, $contract->activeContractTenants->count());
            $registeredServices = $contract->contractServices->keyBy('service_id');
            $servicePrices = $contract->room?->roomType?->servicePrices ?? collect();

            // 2. Services by room_type_services (BR-01 & BR-05)
            foreach ($servicePrices as $sp) {
                $service = $sp->service;
                if (! $service) {
                    continue;
                }

                $unitPrice = (float) $sp->unit_price;
                if ($unitPrice <= 0) {
                    continue;
                }

                switch ($service->unit_type) {
                    case 'metered':
                        $reading = MeterReading::where('contract_id', $lockedContract->id)
                            ->where('service_id', $service->id)
                            ->where('billing_month', $month)
                            ->where('billing_year', $year)
                            ->where('reading_type', 'monthly')
                            ->first();

                        if (! $reading) {
                            throw new BusinessException(
                                "Phòng {$contract->room?->room_code} chưa chốt chỉ số {$service->name} tháng {$month}/{$year}.",
                                'MISSING_METER_READING'
                            );
                        }

                        $qty = max(0, (int) $reading->new_index - (int) $reading->old_index);
                        $items[] = [
                            'item_type' => $this->resolveMeterItemType($service->name),
                            'description' => "{$service->name} ({$reading->old_index} - {$reading->new_index} {$service->unit_label})",
                            'unit_price' => $unitPrice,
                            'quantity' => $qty,
                            'amount' => round($unitPrice * $qty, 2),
                        ];
                        break;

                    case 'per_room':
                        $items[] = [
                            'item_type' => 'service',
                            'description' => "{$service->name} (Theo phòng)",
                            'unit_price' => $unitPrice,
                            'quantity' => 1,
                            'amount' => $unitPrice,
                        ];
                        break;

                    case 'per_person':
                        $items[] = [
                            'item_type' => 'service',
                            'description' => "{$service->name} ({$activePeople} người)",
                            'unit_price' => $unitPrice,
                            'quantity' => $activePeople,
                            'amount' => round($unitPrice * $activePeople, 2),
                        ];
                        break;

                    case 'fixed':
                        $regQty = (int) ($registeredServices->get($service->id)?->quantity ?? 0);
                        if ($regQty > 0) {
                            $items[] = [
                                'item_type' => 'service',
                                'description' => "{$service->name} ({$regQty} {$service->unit_label})",
                                'unit_price' => $unitPrice,
                                'quantity' => $regQty,
                                'amount' => round($unitPrice * $regQty, 2),
                            ];
                        }
                        break;
                }
            }

            // 3. Unbilled maintenance requests paid by tenant (BR-09)
            $repairs = MaintenanceRequest::where('contract_id', $lockedContract->id)
                ->where('status', 'done')
                ->where('payer', 'tenant')
                ->whereNull('invoice_id')
                ->where('actual_cost', '>', 0)
                ->lockForUpdate()
                ->get();

            foreach ($repairs as $repair) {
                $cost = (float) $repair->actual_cost;
                $items[] = [
                    'item_type' => 'repair',
                    'description' => 'Phí sửa chữa sự cố: '.mb_strimwidth($repair->description, 0, 80, '...'),
                    'unit_price' => $cost,
                    'quantity' => 1,
                    'amount' => $cost,
                ];
            }

            $subtotal = array_sum(array_column($items, 'amount'));
            $invoiceCode = $this->generateUniqueInvoiceCode($contract->room?->room_code ?? 'ROOM', $month, $year);

            $billingDay = min((int) ($building->billing_day ?: 25), Carbon::create($year, $month, 1)->daysInMonth);
            $dueDate = Carbon::create($year, $month, $billingDay)->addDays((int) ($building->due_days ?: 5));

            $invoice = Invoice::create([
                'invoice_code' => $invoiceCode,
                'contract_id' => $lockedContract->id,
                'invoice_type' => 'monthly',
                'billing_month' => $month,
                'billing_year' => $year,
                'due_date' => $dueDate->toDateString(),
                'subtotal_amount' => $subtotal,
                'deposit_applied' => 0,
                'final_amount' => $subtotal,
                'status' => 'unpaid',
            ]);

            foreach ($items as $item) {
                InvoiceItem::create([
                    'invoice_id' => $invoice->id,
                    ...$item,
                ]);
            }

            if ($repairs->isNotEmpty()) {
                MaintenanceRequest::whereIn('id', $repairs->pluck('id'))
                    ->update(['invoice_id' => $invoice->id]);
            }

            return $invoice->load(['items', 'contract.room.building']);
        });
    }

    public function cancelInvoice(Invoice $invoice, ?string $reason = null): Invoice
    {
        return DB::transaction(function () use ($invoice, $reason) {
            $locked = Invoice::lockForUpdate()->findOrFail($invoice->id);

            if (! in_array($locked->status, ['unpaid', 'overdue'], true)) {
                throw new BusinessException('Chỉ được hủy hóa đơn chưa thanh toán.', 'CANNOT_CANCEL_INVOICE');
            }

            if ($locked->transactions()->exists()) {
                throw new BusinessException('Không thể hủy hóa đơn đã phát sinh giao dịch.', 'INVOICE_HAS_TRANSACTIONS');
            }

            $locked->update([
                'status' => 'cancelled',
                'note' => $reason ? trim(($locked->note ? $locked->note."\n" : '')."Lý do hủy: {$reason}") : $locked->note,
            ]);

            // Unlink repair requests so they get included when invoice is re-issued
            MaintenanceRequest::where('invoice_id', $locked->id)
                ->update(['invoice_id' => null]);

            return $locked->fresh('items');
        });
    }

    private function resolveMeterItemType(string $serviceName): string
    {
        $lower = mb_strtolower($serviceName);
        if (str_contains($lower, 'điện') || str_contains($lower, 'electric')) {
            return 'electricity';
        }
        if (str_contains($lower, 'nước') || str_contains($lower, 'water')) {
            return 'water';
        }

        return 'service';
    }

    private function generateUniqueInvoiceCode(string $roomCode, int $month, int $year): string
    {
        $cleanRoom = preg_replace('/[^A-Z0-9]/i', '', strtoupper($roomCode));
        $base = sprintf('HD%04d%02d%s', $year, $month, $cleanRoom);

        if (! Invoice::where('invoice_code', $base)->exists()) {
            return $base;
        }

        $suffix = 2;
        while (Invoice::where('invoice_code', "{$base}R{$suffix}")->exists()) {
            $suffix++;
        }

        return "{$base}R{$suffix}";
    }
}
