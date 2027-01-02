<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\BusinessException;
use App\Http\Controllers\Controller;
use App\Models\Contract;
use App\Models\MaintenanceRequest;
use App\Models\Room;
use App\Services\MaintenanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class MaintenanceRequestController extends Controller
{
    public function __construct(
        private readonly MaintenanceService $maintenanceService,
    ) {}

    public function landlordIndex(Request $request): JsonResponse
    {
        $landlordId = $request->user()->id;

        $query = MaintenanceRequest::with([
            'room:id,building_id,room_code',
            'room.building:id,landlord_id,name',
            'roomAsset:id,name,serial_code,condition_status',
            'reporter:id,full_name,phone',
        ])->whereHas('room.building', fn ($q) => $q->where('landlord_id', $landlordId));

        if ($request->filled('building_id')) {
            $bId = (int) $request->input('building_id');
            $query->whereHas('room', fn ($q) => $q->where('building_id', $bId));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        return response()->json([
            'success' => true,
            'data' => $query->orderByDesc('id')->get(),
        ]);
    }

    public function landlordStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'room_id' => ['required', 'integer', 'exists:rooms,id'],
            'room_asset_id' => ['nullable', 'integer', 'exists:room_assets,id'],
            'category' => ['required', Rule::in(['electric', 'plumbing', 'furniture', 'appliance', 'other'])],
            'description' => ['required', 'string'],
        ]);

        $room = Room::with(['building', 'activeContract'])->findOrFail($data['room_id']);
        abort_if((int) $room->building?->landlord_id !== (int) $request->user()->id, 403);

        $created = $this->maintenanceService->createRequest([
            ...$data,
            'contract_id' => $room->activeContract?->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Đã tạo phiếu bảo trì.',
            'data' => $created,
        ], 201);
    }

    public function updateStatus(Request $request, MaintenanceRequest $maintenanceRequest): JsonResponse
    {
        abort_if((int) $maintenanceRequest->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'status' => ['required', Rule::in(['in_progress', 'done', 'rejected'])],
            'payer' => ['nullable', Rule::in(['landlord', 'tenant'])],
            'actual_cost' => ['nullable', 'numeric', 'min:0'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $updated = $this->maintenanceService->updateStatus($maintenanceRequest, $data);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật trạng thái xử lý sự cố thành công.',
            'data' => $updated,
        ]);
    }

    public function tenantIndex(Request $request): JsonResponse
    {
        $tenant = $request->user()->tenant;
        if (! $tenant) {
            return response()->json(['success' => true, 'data' => []]);
        }

        $contractIds = $tenant->contractTenants()->pluck('contract_id');

        $items = MaintenanceRequest::with(['room', 'roomAsset'])
            ->whereIn('contract_id', $contractIds)
            ->orderByDesc('id')
            ->get();

        return response()->json(['success' => true, 'data' => $items]);
    }

    public function tenantStore(Request $request): JsonResponse
    {
        $tenant = $request->user()->tenant;
        if (! $tenant) {
            throw new BusinessException('Không tìm thấy hồ sơ khách thuê.', 'TENANT_NOT_FOUND', 404);
        }

        $contract = Contract::where('status', 'active')
            ->whereHas('contractTenants', fn ($q) => $q->where('tenant_id', $tenant->id)->where('status', 'active'))
            ->first();

        if (! $contract) {
            throw new BusinessException('Bạn không có hợp đồng đang hiệu lực để gửi báo hỏng.', 'NO_ACTIVE_CONTRACT');
        }

        $data = $request->validate([
            'room_asset_id' => ['nullable', 'integer', 'exists:room_assets,id'],
            'category' => ['required', Rule::in(['electric', 'plumbing', 'furniture', 'appliance', 'other'])],
            'description' => ['required', 'string'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $imageUrl = null;
        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('maintenance/'.now()->format('Y/m'), 'public');
            $imageUrl = Storage::disk('public')->url($path);
        }

        $created = $this->maintenanceService->createRequest([
            'room_id' => $contract->room_id,
            'contract_id' => $contract->id,
            'reported_by' => $tenant->id,
            'room_asset_id' => $data['room_asset_id'] ?? null,
            'category' => $data['category'],
            'description' => $data['description'],
            'image_url' => $imageUrl,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Đã gửi yêu cầu báo hỏng tới Chủ trọ.',
            'data' => $created,
        ], 201);
    }
}
