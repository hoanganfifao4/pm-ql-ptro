<?php

namespace App\Services;

use App\Exceptions\BusinessException;
use App\Models\MaintenanceRequest;
use App\Models\RoomAsset;
use Illuminate\Support\Facades\DB;

class MaintenanceService
{
    public function createRequest(array $data): MaintenanceRequest
    {
        return DB::transaction(function () use ($data) {
            if (! empty($data['room_asset_id'])) {
                $asset = RoomAsset::where('id', $data['room_asset_id'])
                    ->where('room_id', $data['room_id'])
                    ->first();

                if (! $asset) {
                    throw new BusinessException('Thiết bị không thuộc phòng này.', 'INVALID_ROOM_ASSET');
                }

                // BR-09: sync room asset status when reported
                $asset->update(['condition_status' => 'damaged']);
            }

            return MaintenanceRequest::create([
                'room_id' => $data['room_id'],
                'contract_id' => $data['contract_id'] ?? null,
                'reported_by' => $data['reported_by'] ?? null,
                'room_asset_id' => $data['room_asset_id'] ?? null,
                'category' => $data['category'],
                'description' => $data['description'],
                'image_url' => $data['image_url'] ?? null,
                'status' => 'pending',
            ])->load(['room', 'roomAsset', 'reporter']);
        });
    }

    public function updateStatus(MaintenanceRequest $request, array $data): MaintenanceRequest
    {
        return DB::transaction(function () use ($request, $data) {
            $locked = MaintenanceRequest::with('roomAsset')->lockForUpdate()->findOrFail($request->id);
            $newStatus = $data['status'];

            if ($locked->invoice_id !== null) {
                throw new BusinessException('Phiếu sửa chữa này đã được hạch toán vào hóa đơn.', 'MAINTENANCE_ALREADY_BILLED');
            }

            $updateData = ['status' => $newStatus];

            if ($newStatus === 'done') {
                $updateData['payer'] = $data['payer'] ?? 'landlord';
                $updateData['actual_cost'] = $updateData['payer'] === 'tenant'
                    ? (float) ($data['actual_cost'] ?? 0)
                    : (float) ($data['actual_cost'] ?? 0);
            }

            if ($newStatus === 'rejected' && ! empty($data['note'])) {
                $updateData['description'] = $locked->description."\n[Từ chối: {$data['note']}]";
            }

            $locked->update($updateData);

            // BR-09: Sync room_assets.condition_status
            if ($locked->roomAsset) {
                $assetStatus = match ($newStatus) {
                    'in_progress' => 'under_repair',
                    'done', 'rejected' => 'good',
                    default => $locked->roomAsset->condition_status,
                };
                $locked->roomAsset->update(['condition_status' => $assetStatus]);
            }

            return $locked->fresh(['room', 'roomAsset', 'reporter']);
        });
    }
}
