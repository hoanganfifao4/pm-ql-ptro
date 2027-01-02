<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contract;
use App\Models\ContractTenant;
use App\Services\CheckoutService;
use App\Services\ContractServiceManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ContractController extends Controller
{
    public function __construct(
        private readonly ContractServiceManager $contractManager,
        private readonly CheckoutService $checkoutService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $landlordId = $request->user()->id;

        $query = Contract::with([
            'room:id,building_id,room_type_id,room_code,floor',
            'room.building:id,landlord_id,name',
            'room.roomType:id,name,max_occupancy',
            'contractTenants.tenant.user:id,email,phone,is_active',
            'contractServices.service:id,name,unit_label',
        ])->whereHas('room.building', fn ($q) => $q->where('landlord_id', $landlordId));

        if ($request->filled('building_id')) {
            $buildingId = (int) $request->input('building_id');
            $query->whereHas('room', fn ($q) => $q->where('building_id', $buildingId));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        if ($request->boolean('expiring_soon')) {
            $query->where('status', 'active')
                ->whereBetween('end_date', [now()->toDateString(), now()->addDays(30)->toDateString()]);
        }

        if ($request->filled('q')) {
            $kw = $request->string('q')->toString();
            $query->where(function ($sub) use ($kw) {
                $sub->where('contract_code', 'ilike', "%{$kw}%")
                    ->orWhereHas('room', fn ($r) => $r->where('room_code', 'ilike', "%{$kw}%"))
                    ->orWhereHas('contractTenants.tenant', fn ($t) => $t->where('full_name', 'ilike', "%{$kw}%")->orWhere('phone', 'ilike', "%{$kw}%"));
            });
        }

        return response()->json([
            'success' => true,
            'data' => $query->orderByDesc('id')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'room_id' => ['required', 'integer', 'exists:rooms,id'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'agreed_rent_price' => ['required', 'numeric', 'min:0'],
            'deposit_amount' => ['nullable', 'numeric', 'min:0'],
            'handover_note' => ['nullable', 'string'],
            'representative' => ['required', 'array'],
            'representative.full_name' => ['required', 'string', 'max:150'],
            'representative.email' => ['required', 'email', 'max:150'],
            'representative.phone' => ['required', 'string', 'max:20'],
            'representative.identity_card' => ['required', 'string', 'max:30'],
            'representative.date_of_birth' => ['required', 'date'],
            'representative.hometown' => ['required', 'string', 'max:255'],
            'representative.is_temp_registered' => ['nullable', 'boolean'],
            'roommates' => ['nullable', 'array'],
            'roommates.*.full_name' => ['required', 'string', 'max:150'],
            'roommates.*.phone' => ['nullable', 'string', 'max:20'],
            'roommates.*.identity_card' => ['required', 'string', 'max:30'],
            'roommates.*.date_of_birth' => ['required', 'date'],
            'roommates.*.hometown' => ['required', 'string', 'max:255'],
            'roommates.*.is_temp_registered' => ['nullable', 'boolean'],
            'services' => ['nullable', 'array'],
            'services.*.service_id' => ['required', 'integer', 'exists:services,id'],
            'services.*.quantity' => ['required', 'integer', 'min:0'],
        ]);

        $result = $this->contractManager->createContract($request->user()->id, $data);

        return response()->json([
            'success' => true,
            'message' => 'Lập hợp đồng & cấp tài khoản khách thuê thành công.',
            'data' => $result,
        ], 201);
    }

    public function show(Request $request, Contract $contract): JsonResponse
    {
        abort_if((int) $contract->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        return response()->json([
            'success' => true,
            'data' => $contract->load([
                'room.building',
                'room.roomType.servicePrices.service',
                'room.assets',
                'contractTenants.tenant.user',
                'contractServices.service',
                'invoices.items',
            ]),
        ]);
    }

    public function extend(Request $request, Contract $contract): JsonResponse
    {
        abort_if((int) $contract->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'end_date' => ['required', 'date', 'after:'.$contract->start_date->format('Y-m-d')],
        ]);

        $contract->update([
            'end_date' => $data['end_date'],
            'status' => 'active',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Gia hạn hợp đồng thành công.',
            'data' => $contract->fresh(),
        ]);
    }

    public function addRoommate(Request $request, Contract $contract): JsonResponse
    {
        abort_if((int) $contract->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'full_name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:20'],
            'identity_card' => ['required', 'string', 'max:30'],
            'date_of_birth' => ['required', 'date'],
            'hometown' => ['required', 'string', 'max:255'],
            'joined_at' => ['nullable', 'date'],
            'is_temp_registered' => ['nullable', 'boolean'],
        ]);

        $ct = $this->contractManager->addRoommate($contract, $data);

        return response()->json([
            'success' => true,
            'message' => 'Đã thêm người ở ghép vào hợp đồng.',
            'data' => $ct,
        ], 201);
    }

    public function markTenantLeft(Request $request, ContractTenant $contractTenant): JsonResponse
    {
        abort_if((int) $contractTenant->contract?->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'left_at' => ['nullable', 'date'],
        ]);

        $updated = $this->contractManager->markTenantLeft(
            $contractTenant,
            $data['left_at'] ?? now()->toDateString()
        );

        return response()->json([
            'success' => true,
            'message' => 'Đã ghi nhận người ở ghép rời đi & mở lại chỗ trống.',
            'data' => $updated,
        ]);
    }

    public function checkoutPreview(Request $request, Contract $contract): JsonResponse
    {
        abort_if((int) $contract->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'actual_end_date' => ['required', 'date'],
            'meter_readings' => ['nullable', 'array'],
            'meter_readings.*.service_id' => ['required', 'integer', 'exists:services,id'],
            'meter_readings.*.old_index' => ['nullable', 'integer', 'min:0'],
            'meter_readings.*.new_index' => ['required', 'integer', 'min:0'],
            'compensation_amount' => ['nullable', 'numeric', 'min:0'],
        ]);

        $preview = $this->checkoutService->previewCheckout(
            $contract,
            $data['actual_end_date'],
            $data['meter_readings'] ?? [],
            (float) ($data['compensation_amount'] ?? 0)
        );

        return response()->json([
            'success' => true,
            'data' => $preview,
        ]);
    }

    public function checkout(Request $request, Contract $contract): JsonResponse
    {
        abort_if((int) $contract->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'actual_end_date' => ['required', 'date'],
            'meter_readings' => ['nullable', 'array'],
            'meter_readings.*.service_id' => ['required', 'integer', 'exists:services,id'],
            'meter_readings.*.old_index' => ['nullable', 'integer', 'min:0'],
            'meter_readings.*.new_index' => ['required', 'integer', 'min:0'],
            'compensation_amount' => ['nullable', 'numeric', 'min:0'],
            'note' => ['nullable', 'string'],
        ]);

        $invoice = $this->checkoutService->executeCheckout(
            $contract,
            $data['actual_end_date'],
            $data['meter_readings'] ?? [],
            (float) ($data['compensation_amount'] ?? 0),
            $data['note'] ?? null
        );

        return response()->json([
            'success' => true,
            'message' => 'Thanh lý hợp đồng thành công và đã xuất hóa đơn quyết toán.',
            'data' => $invoice,
        ]);
    }
}
