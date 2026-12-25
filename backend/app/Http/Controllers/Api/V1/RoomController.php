<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\BusinessException;
use App\Http\Controllers\Controller;
use App\Models\Building;
use App\Models\Room;
use App\Models\RoomAsset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RoomController extends Controller
{
    public function index(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $relations = $request->boolean('lite')
            ? ['roomType:id,name,max_occupancy', 'activeContract:id,room_id,contract_code', 'activeContract.activeContractTenants.tenant:id,full_name']
            : ['roomType', 'assets', 'activeContract.activeContractTenants.tenant'];

        $query = Room::with($relations)->where('building_id', $building->id);

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('floor')) {
            $query->where('floor', (int) $request->input('floor'));
        }
        if ($request->filled('room_type_id')) {
            $query->where('room_type_id', (int) $request->input('room_type_id'));
        }

        $rooms = $query->orderBy('floor')->orderBy('room_code')->get();

        return response()->json(['success' => true, 'data' => $rooms]);
    }

    public function store(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'room_type_id' => ['required', 'integer', 'exists:room_types,id'],
            'room_code' => [
                'required',
                'string',
                'max:30',
                Rule::unique('rooms', 'room_code')->where(fn ($q) => $q->where('building_id', $building->id)),
            ],
            'floor' => ['required', 'integer', 'min:0', 'max:100'],
            'area' => ['nullable', 'numeric', 'min:0'],
            'price' => ['required', 'numeric', 'min:0'],
            'status' => ['nullable', Rule::in(['available', 'reserved', 'maintenance'])],
            'note' => ['nullable', 'string'],
        ]);

        $room = Room::create([
            ...$data,
            'building_id' => $building->id,
            'status' => $data['status'] ?? 'available',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Thêm phòng thành công.',
            'data' => $room->load('roomType'),
        ], 201);
    }

    public function show(Request $request, Room $room): JsonResponse
    {
        abort_if((int) $room->building?->landlord_id !== (int) $request->user()->id, 403);

        return response()->json([
            'success' => true,
            'data' => $room->load(['roomType.servicePrices.service', 'assets', 'activeContract.activeContractTenants.tenant']),
        ]);
    }

    public function update(Request $request, Room $room): JsonResponse
    {
        abort_if((int) $room->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'room_type_id' => ['sometimes', 'required', 'integer', 'exists:room_types,id'],
            'room_code' => [
                'sometimes',
                'required',
                'string',
                'max:30',
                Rule::unique('rooms', 'room_code')
                    ->where(fn ($q) => $q->where('building_id', $room->building_id))
                    ->ignore($room->id),
            ],
            'floor' => ['sometimes', 'required', 'integer', 'min:0', 'max:100'],
            'area' => ['nullable', 'numeric', 'min:0'],
            'price' => ['sometimes', 'required', 'numeric', 'min:0'],
            'note' => ['nullable', 'string'],
        ]);

        $room->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật thông tin phòng thành công.',
            'data' => $room->fresh('roomType'),
        ]);
    }

    public function updateStatus(Request $request, Room $room): JsonResponse
    {
        abort_if((int) $room->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'status' => ['required', Rule::in(['available', 'reserved', 'maintenance'])],
            'note' => ['nullable', 'string'],
        ]);

        if ($room->status === 'occupied' && $room->activeContract()->exists()) {
            throw new BusinessException(
                'Phòng đang có hợp đồng hiệu lực. Vui lòng thanh lý hợp đồng trước khi đổi trạng thái phòng.',
                'ROOM_OCCUPIED_BY_ACTIVE_CONTRACT'
            );
        }

        $room->update([
            'status' => $data['status'],
            'note' => $data['status'] === 'available' ? null : ($data['note'] ?? $room->note),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật trạng thái phòng thành công.',
            'data' => $room->fresh(),
        ]);
    }

    public function destroy(Request $request, Room $room): JsonResponse
    {
        abort_if((int) $room->building?->landlord_id !== (int) $request->user()->id, 403);

        if ($room->activeContract()->exists()) {
            throw new BusinessException('Không thể xóa phòng đang có hợp đồng hiệu lực.', 'ROOM_HAS_ACTIVE_CONTRACT');
        }

        $room->delete();

        return response()->json([
            'success' => true,
            'message' => 'Đã xóa mềm phòng (BR-10).',
        ]);
    }

    public function storeAsset(Request $request, Room $room): JsonResponse
    {
        abort_if((int) $room->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'serial_code' => ['nullable', 'string', 'max:100'],
            'quantity' => ['required', 'integer', 'min:1'],
            'condition_status' => ['required', Rule::in(['good', 'damaged', 'broken', 'under_repair'])],
            'note' => ['nullable', 'string'],
        ]);

        $asset = RoomAsset::create([
            ...$data,
            'room_id' => $room->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Đã thêm thiết bị vào phòng.',
            'data' => $asset,
        ], 201);
    }

    public function updateAsset(Request $request, RoomAsset $asset): JsonResponse
    {
        abort_if((int) $asset->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'serial_code' => ['nullable', 'string', 'max:100'],
            'quantity' => ['sometimes', 'required', 'integer', 'min:1'],
            'condition_status' => ['sometimes', 'required', Rule::in(['good', 'damaged', 'broken', 'under_repair'])],
            'note' => ['nullable', 'string'],
        ]);

        $asset->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật thiết bị thành công.',
            'data' => $asset->fresh(),
        ]);
    }

    public function destroyAsset(Request $request, RoomAsset $asset): JsonResponse
    {
        abort_if((int) $asset->room?->building?->landlord_id !== (int) $request->user()->id, 403);
        $asset->delete();

        return response()->json([
            'success' => true,
            'message' => 'Đã xóa thiết bị.',
        ]);
    }
}
