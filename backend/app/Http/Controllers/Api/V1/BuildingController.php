<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Building;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BuildingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $buildings = Building::withCount(['rooms', 'roomTypes', 'services'])
            ->where('landlord_id', $request->user()->id)
            ->orderBy('id')
            ->get();

        return response()->json(['success' => true, 'data' => $buildings]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'address' => ['required', 'string', 'max:255'],
            'total_floors' => ['required', 'integer', 'min:1', 'max:100'],
            'billing_day' => ['required', 'integer', 'min:1', 'max:31'],
            'due_days' => ['required', 'integer', 'min:1', 'max:30'],
            'rules_content' => ['nullable', 'string'],
            'bank_code' => ['nullable', 'string', 'max:20'],
            'bank_account_no' => ['nullable', 'string', 'max:50'],
            'bank_account_name' => ['nullable', 'string', 'max:150'],
        ]);

        $building = Building::create([
            ...$data,
            'landlord_id' => $request->user()->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Tạo khu trọ thành công.',
            'data' => $building,
        ], 201);
    }

    public function show(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        return response()->json([
            'success' => true,
            'data' => $building->load(['roomTypes.servicePrices.service', 'services']),
        ]);
    }

    public function update(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'address' => ['sometimes', 'required', 'string', 'max:255'],
            'total_floors' => ['sometimes', 'required', 'integer', 'min:1', 'max:100'],
            'billing_day' => ['sometimes', 'required', 'integer', 'min:1', 'max:31'],
            'due_days' => ['sometimes', 'required', 'integer', 'min:1', 'max:30'],
            'rules_content' => ['nullable', 'string'],
            'bank_code' => ['nullable', 'string', 'max:20'],
            'bank_account_no' => ['nullable', 'string', 'max:50'],
            'bank_account_name' => ['nullable', 'string', 'max:150'],
        ]);

        $building->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật khu trọ thành công.',
            'data' => $building->fresh(),
        ]);
    }

    public function updateRules(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'rules_content' => ['nullable', 'string'],
        ]);

        $building->update(['rules_content' => $data['rules_content'] ?? '']);

        return response()->json([
            'success' => true,
            'message' => 'Đã cập nhật bảng nội quy & đồng bộ tri thức AI.',
            'data' => $building->fresh(),
        ]);
    }

    public function destroy(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);
        $building->delete();

        return response()->json([
            'success' => true,
            'message' => 'Đã xóa mềm khu trọ.',
        ]);
    }
}
