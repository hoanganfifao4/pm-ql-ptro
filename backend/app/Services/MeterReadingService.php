<?php

namespace App\Services;

use App\Exceptions\BusinessException;
use App\Models\Contract;
use App\Models\MeterReading;
use App\Models\Room;
use Illuminate\Support\Facades\DB;

class MeterReadingService
{
    /**
     * BR-06: Always inherit old_index from the latest new_index recorded for the room.
     */
    public function getPreviousIndexForRoom(int $roomId, int $serviceId, ?int $excludeReadingId = null): ?int
    {
        $query = MeterReading::query()
            ->join('contracts', 'meter_readings.contract_id', '=', 'contracts.id')
            ->where('contracts.room_id', $roomId)
            ->where('meter_readings.service_id', $serviceId)
            ->orderByDesc('meter_readings.reading_date')
            ->orderByDesc('meter_readings.id');

        if ($excludeReadingId !== null) {
            $query->where('meter_readings.id', '!=', $excludeReadingId);
        }

        $latest = $query->select('meter_readings.new_index')->first();

        return $latest ? (int) $latest->new_index : null;
    }

    public function getBuildingReadingSheet(int $buildingId, int $month, int $year): array
    {
        $rooms = Room::with([
            'roomType.servicePrices.service',
            'activeContract.meterReadings' => function ($q) use ($month, $year) {
                $q->where('billing_month', $month)
                    ->where('billing_year', $year)
                    ->where('reading_type', 'monthly');
            },
        ])
            ->where('building_id', $buildingId)
            ->orderBy('floor')
            ->orderBy('room_code')
            ->get();

        $rows = [];

        foreach ($rooms as $room) {
            $contract = $room->activeContract;
            if (! $contract) {
                continue;
            }

            $meteredServices = $room->roomType?->servicePrices
                ->filter(fn ($sp) => $sp->service && $sp->service->unit_type === 'metered')
                ->values() ?? collect();

            $readingsPayload = [];
            foreach ($meteredServices as $sp) {
                $existing = $contract->meterReadings->firstWhere('service_id', $sp->service_id);
                $inheritedOld = $this->getPreviousIndexForRoom($room->id, $sp->service_id, $existing?->id);

                $readingsPayload[] = [
                    'reading_id' => $existing?->id,
                    'service_id' => $sp->service_id,
                    'service_name' => $sp->service->name,
                    'unit_label' => $sp->service->unit_label,
                    'unit_price' => (float) $sp->unit_price,
                    'has_history' => $inheritedOld !== null,
                    'old_index' => $existing ? (int) $existing->old_index : ($inheritedOld ?? 0),
                    'new_index' => $existing ? (int) $existing->new_index : null,
                    'meter_image_url' => $existing?->meter_image_url,
                    'reading_date' => $existing?->reading_date?->format('Y-m-d'),
                ];
            }

            $rows[] = [
                'room_id' => $room->id,
                'room_code' => $room->room_code,
                'floor' => $room->floor,
                'room_type_name' => $room->roomType?->name,
                'contract_id' => $contract->id,
                'contract_code' => $contract->contract_code,
                'services' => $readingsPayload,
            ];
        }

        return $rows;
    }

    public function saveBulkReadings(int $buildingId, int $month, int $year, string $readingDate, array $entries): array
    {
        return DB::transaction(function () use ($buildingId, $month, $year, $readingDate, $entries) {
            $saved = [];

            foreach ($entries as $entry) {
                $contract = Contract::with('room')->findOrFail($entry['contract_id']);
                if ((int) $contract->room->building_id !== $buildingId || $contract->status !== 'active') {
                    throw new BusinessException('Hợp đồng không hợp lệ hoặc không thuộc khu trọ này.', 'INVALID_CONTRACT');
                }

                $existing = MeterReading::where('contract_id', $contract->id)
                    ->where('service_id', $entry['service_id'])
                    ->where('billing_month', $month)
                    ->where('billing_year', $year)
                    ->where('reading_type', 'monthly')
                    ->first();

                $inheritedOld = $this->getPreviousIndexForRoom($contract->room_id, (int) $entry['service_id'], $existing?->id);
                $oldIndex = $inheritedOld !== null ? $inheritedOld : (int) ($entry['old_index'] ?? 0);
                $newIndex = (int) $entry['new_index'];

                if ($newIndex < $oldIndex) {
                    throw new BusinessException(
                        "Lỗi BR-06 tại phòng {$contract->room->room_code}: Chỉ số mới ({$newIndex}) phải lớn hơn hoặc bằng chỉ số cũ ({$oldIndex}).",
                        'BR_06_INVALID_METER_INDEX'
                    );
                }

                if ($existing) {
                    $existing->update([
                        'old_index' => $oldIndex,
                        'new_index' => $newIndex,
                        'reading_date' => $readingDate,
                    ]);
                    $saved[] = $existing->fresh();
                } else {
                    $saved[] = MeterReading::create([
                        'contract_id' => $contract->id,
                        'service_id' => $entry['service_id'],
                        'billing_month' => $month,
                        'billing_year' => $year,
                        'reading_date' => $readingDate,
                        'reading_type' => 'monthly',
                        'old_index' => $oldIndex,
                        'new_index' => $newIndex,
                    ]);
                }
            }

            return $saved;
        });
    }
}
