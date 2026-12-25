<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Building;
use App\Models\RoomType;
use App\Models\RoomTypeService;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ServiceController extends Controller
{
    public function index(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $services = Service::with('roomTypePrices.roomType')
            ->where('building_id', $building->id)
            ->orderBy('id')
            ->get();

        return response()->json(['success' => true, 'data' => $services]);
    }

    public function store(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'unit_type' => ['required', Rule::in(['metered', 'per_room', 'per_person', 'fixed'])],
            'unit_label' => ['required', 'string', 'max:30'],
            'default_price' => ['nullable', 'numeric', 'min:0'],
        ]);

        $service = DB::transaction(function () use ($building, $data) {
            $service = Service::create([
                'building_id' => $building->id,
                'name' => $data['name'],
                'unit_type' => $data['unit_type'],
                'unit_label' => $data['unit_label'],
            ]);

            if (isset($data['default_price'])) {
                $roomTypes = RoomType::where('building_id', $building->id)->get();
                foreach ($roomTypes as $rt) {
                    RoomTypeService::create([
                        'room_type_id' => $rt->id,
                        'service_id' => $service->id,
                        'unit_price' => $data['default_price'],
                    ]);
                }
            }

            return $service->load('roomTypePrices.roomType');
        });

        return response()->json([
            'success' => true,
            'message' => 'Tạo dịch vụ thành công.',
            'data' => $service,
        ], 201);
    }

    public function update(Request $request, Service $service): JsonResponse
    {
        abort_if((int) $service->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'unit_type' => ['sometimes', 'required', Rule::in(['metered', 'per_room', 'per_person', 'fixed'])],
            'unit_label' => ['sometimes', 'required', 'string', 'max:30'],
        ]);

        $service->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật dịch vụ thành công.',
            'data' => $service->fresh('roomTypePrices'),
        ]);
    }

    public function destroy(Request $request, Service $service): JsonResponse
    {
        abort_if((int) $service->building?->landlord_id !== (int) $request->user()->id, 403);
        $service->delete();

        return response()->json([
            'success' => true,
            'message' => 'Đã xóa mềm dịch vụ (BR-10).',
        ]);
    }
}
