<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\BusinessException;
use App\Http\Controllers\Controller;
use App\Models\Building;
use App\Models\RoomType;
use App\Models\RoomTypeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RoomTypeController extends Controller
{
    public function index(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $types = RoomType::withCount('rooms')
            ->with('servicePrices.service')
            ->where('building_id', $building->id)
            ->orderBy('id')
            ->get();

        return response()->json(['success' => true, 'data' => $types]);
    }

    public function store(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'max_occupancy' => ['required', 'integer', 'min:1', 'max:20'],
            'base_price' => ['required', 'numeric', 'min:0'],
            'description' => ['nullable', 'string'],
        ]);

        $roomType = RoomType::create([
            ...$data,
            'building_id' => $building->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Tạo loại phòng thành công.',
            'data' => $roomType->load('servicePrices'),
        ], 201);
    }

    public function update(Request $request, RoomType $roomType): JsonResponse
    {
        abort_if((int) $roomType->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'max_occupancy' => ['sometimes', 'required', 'integer', 'min:1', 'max:20'],
            'base_price' => ['sometimes', 'required', 'numeric', 'min:0'],
            'description' => ['nullable', 'string'],
        ]);

        $roomType->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật loại phòng thành công.',
            'data' => $roomType->fresh('servicePrices'),
        ]);
    }

    public function updateServicePrices(Request $request, RoomType $roomType): JsonResponse
    {
        abort_if((int) $roomType->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'prices' => ['required', 'array'],
            'prices.*.service_id' => ['required', 'integer', 'exists:services,id'],
            'prices.*.unit_price' => ['required', 'numeric', 'min:0'],
        ]);

        DB::transaction(function () use ($roomType, $data) {
            foreach ($data['prices'] as $item) {
                RoomTypeService::updateOrCreate(
                    [
                        'room_type_id' => $roomType->id,
                        'service_id' => $item['service_id'],
                    ],
                    ['unit_price' => $item['unit_price']]
                );
            }
        });

        return response()->json([
            'success' => true,
            'message' => 'Đã lưu bảng giá dịch vụ riêng cho loại phòng.',
            'data' => $roomType->fresh('servicePrices.service'),
        ]);
    }

    public function destroy(Request $request, RoomType $roomType): JsonResponse
    {
        abort_if((int) $roomType->building?->landlord_id !== (int) $request->user()->id, 403);

        if ($roomType->rooms()->exists()) {
            throw new BusinessException('Không thể xóa loại phòng đang có phòng sử dụng.', 'ROOM_TYPE_IN_USE');
        }

        $roomType->delete();

        return response()->json([
            'success' => true,
            'message' => 'Đã xóa mềm loại phòng.',
        ]);
    }
}
