<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Building;
use App\Models\MeterReading;
use App\Services\MeterReadingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpSpreadsheet\IOFactory;

class MeterReadingController extends Controller
{
    public function __construct(
        private readonly MeterReadingService $meterReadingService,
    ) {}

    public function index(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $month = (int) $request->input('month', now()->month);
        $year = (int) $request->input('year', now()->year);

        $rows = $this->meterReadingService->getBuildingReadingSheet($building->id, $month, $year);

        return response()->json([
            'success' => true,
            'data' => [
                'month' => $month,
                'year' => $year,
                'rooms' => $rows,
            ],
        ]);
    }

    public function storeBulk(Request $request): JsonResponse
    {
        $data = $request->validate([
            'building_id' => ['required', 'integer', 'exists:buildings,id'],
            'month' => ['required', 'integer', 'min:1', 'max:12'],
            'year' => ['required', 'integer', 'min:2020', 'max:2100'],
            'reading_date' => ['required', 'date'],
            'entries' => ['required', 'array', 'min:1'],
            'entries.*.contract_id' => ['required', 'integer', 'exists:contracts,id'],
            'entries.*.service_id' => ['required', 'integer', 'exists:services,id'],
            'entries.*.old_index' => ['nullable', 'integer', 'min:0'],
            'entries.*.new_index' => ['required', 'integer', 'min:0'],
        ]);

        $building = Building::findOrFail($data['building_id']);
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $saved = $this->meterReadingService->saveBulkReadings(
            $building->id,
            $data['month'],
            $data['year'],
            $data['reading_date'],
            $data['entries']
        );

        return response()->json([
            'success' => true,
            'message' => 'Đã lưu bảng chỉ số điện/nước.',
            'data' => $saved,
        ]);
    }

    public function uploadPhoto(Request $request, MeterReading $reading): JsonResponse
    {
        abort_if((int) $reading->contract?->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $path = $request->file('photo')->store("meters/{$reading->billing_year}/{$reading->billing_month}", 'public');
        $url = Storage::disk('public')->url($path);

        $reading->update(['meter_image_url' => $url]);

        return response()->json([
            'success' => true,
            'message' => 'Đã tải ảnh đồng hồ lên hệ thống.',
            'data' => $reading->fresh(),
        ]);
    }

    public function importExcel(Request $request): JsonResponse
    {
        $data = $request->validate([
            'building_id' => ['required', 'integer', 'exists:buildings,id'],
            'month' => ['required', 'integer', 'min:1', 'max:12'],
            'year' => ['required', 'integer', 'min:2020', 'max:2100'],
            'reading_date' => ['required', 'date'],
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv'],
        ]);

        $building = Building::findOrFail($data['building_id']);
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $spreadsheet = IOFactory::load($request->file('file')->getRealPath());
        $sheetRows = $spreadsheet->getActiveSheet()->toArray(null, true, true, true);

        // Expect header row: room_code | service_name | old_index | new_index
        $sheet = $this->meterReadingService->getBuildingReadingSheet($building->id, (int) $data['month'], (int) $data['year']);
        $entries = [];

        foreach (array_slice($sheetRows, 1) as $row) {
            $roomCode = trim((string) ($row['A'] ?? ''));
            $serviceName = mb_strtolower(trim((string) ($row['B'] ?? '')));
            if ($roomCode === '' || $serviceName === '') {
                continue;
            }

            $roomRow = collect($sheet)->firstWhere('room_code', $roomCode);
            if (! $roomRow) {
                continue;
            }

            $svc = collect($roomRow['services'])->first(
                fn ($s) => str_contains(mb_strtolower($s['service_name']), $serviceName)
            );
            if (! $svc) {
                continue;
            }

            $entries[] = [
                'contract_id' => $roomRow['contract_id'],
                'service_id' => $svc['service_id'],
                'old_index' => is_numeric($row['C'] ?? null) ? (int) $row['C'] : $svc['old_index'],
                'new_index' => (int) ($row['D'] ?? 0),
            ];
        }

        $saved = $entries === []
            ? []
            : $this->meterReadingService->saveBulkReadings(
                $building->id,
                (int) $data['month'],
                (int) $data['year'],
                $data['reading_date'],
                $entries
            );

        return response()->json([
            'success' => true,
            'message' => 'Đã nhập '.count($saved).' chỉ số từ Excel.',
            'data' => $saved,
        ]);
    }
}
