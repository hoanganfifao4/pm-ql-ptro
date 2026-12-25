<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Building;
use App\Models\Contract;
use App\Models\ContractTenant;
use App\Models\Invoice;
use App\Models\MaintenanceRequest;
use App\Models\MeterReading;
use App\Models\PaymentTransaction;
use App\Models\Room;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function dashboard(Request $request): JsonResponse
    {
        $landlordId = $request->user()->id;
        $buildingId = $request->filled('building_id') ? (int) $request->input('building_id') : null;
        $month = (int) $request->input('month', now()->month);
        $year = (int) $request->input('year', now()->year);

        // 1. Single aggregate query for room counts (replaces loading all rooms + roomType)
        $roomStats = DB::table('rooms')
            ->join('buildings', 'rooms.building_id', '=', 'buildings.id')
            ->where('buildings.landlord_id', $landlordId)
            ->whereNull('buildings.deleted_at')
            ->whereNull('rooms.deleted_at')
            ->when($buildingId, fn ($q) => $q->where('rooms.building_id', $buildingId))
            ->selectRaw("
                COUNT(*)::int AS total_rooms,
                COUNT(*) FILTER (WHERE rooms.status = 'occupied')::int AS occupied_rooms,
                COUNT(*) FILTER (WHERE rooms.status = 'reserved')::int AS reserved_rooms,
                COUNT(*) FILTER (WHERE rooms.status = 'available')::int AS available_rooms,
                COUNT(*) FILTER (WHERE rooms.status = 'maintenance')::int AS maintenance_rooms
            ")
            ->first();

        $totalRooms = (int) ($roomStats->total_rooms ?? 0);
        $occupiedCount = (int) ($roomStats->occupied_rooms ?? 0);

        // 2. Single aggregate query for monthly invoice status & unpaid total
        $invoiceStats = DB::table('invoices')
            ->join('contracts', 'invoices.contract_id', '=', 'contracts.id')
            ->join('rooms', 'contracts.room_id', '=', 'rooms.id')
            ->join('buildings', 'rooms.building_id', '=', 'buildings.id')
            ->where('buildings.landlord_id', $landlordId)
            ->whereNull('buildings.deleted_at')
            ->where('invoices.billing_month', $month)
            ->where('invoices.billing_year', $year)
            ->where('invoices.status', '!=', 'cancelled')
            ->when($buildingId, fn ($q) => $q->where('rooms.building_id', $buildingId))
            ->selectRaw("
                COALESCE(SUM(CASE WHEN invoices.status IN ('unpaid', 'overdue') AND invoices.final_amount > 0 THEN invoices.final_amount ELSE 0 END), 0) AS unpaid_amount,
                COUNT(*) FILTER (WHERE invoices.status IN ('unpaid', 'overdue'))::int AS unpaid_count,
                COUNT(*) FILTER (WHERE invoices.status = 'paid')::int AS paid_count,
                COUNT(*) FILTER (WHERE invoices.status = 'unpaid')::int AS only_unpaid_count,
                COUNT(*) FILTER (WHERE invoices.status = 'overdue')::int AS overdue_count,
                COUNT(*) FILTER (WHERE invoices.status = 'refunded')::int AS refunded_count
            ")
            ->first();

        // 3. Single grouped query for 6-month revenue chart (replaces 7 sequential SUM queries)
        $startSixMonths = Carbon::create($year, $month, 1)->subMonths(5)->startOfMonth();
        $endSixMonths = Carbon::create($year, $month, 1)->endOfMonth();

        $monthlyTx = DB::table('payment_transactions')
            ->join('invoices', 'payment_transactions.invoice_id', '=', 'invoices.id')
            ->join('contracts', 'invoices.contract_id', '=', 'contracts.id')
            ->join('rooms', 'contracts.room_id', '=', 'rooms.id')
            ->join('buildings', 'rooms.building_id', '=', 'buildings.id')
            ->where('buildings.landlord_id', $landlordId)
            ->whereNull('buildings.deleted_at')
            ->whereBetween('payment_transactions.paid_at', [$startSixMonths, $endSixMonths])
            ->when($buildingId, fn ($q) => $q->where('rooms.building_id', $buildingId))
            ->selectRaw("
                EXTRACT(YEAR FROM payment_transactions.paid_at)::int AS yr,
                EXTRACT(MONTH FROM payment_transactions.paid_at)::int AS mo,
                COALESCE(SUM(payment_transactions.amount), 0) AS total
            ")
            ->groupByRaw('EXTRACT(YEAR FROM payment_transactions.paid_at), EXTRACT(MONTH FROM payment_transactions.paid_at)')
            ->get()
            ->keyBy(fn ($r) => $r->yr.'-'.$r->mo);

        $sixMonths = [];
        for ($i = 5; $i >= 0; $i--) {
            $dt = Carbon::create($year, $month, 1)->subMonths($i);
            $key = $dt->year.'-'.$dt->month;
            $sixMonths[] = [
                'label' => 'T'.$dt->month.'/'.$dt->year,
                'revenue' => (float) ($monthlyTx->get($key)->total ?? 0),
            ];
        }
        $monthNetRevenue = (float) ($monthlyTx->get($year.'-'.$month)->total ?? 0);

        // 4. Single aggregate query for maintenance costs
        $maintStats = DB::table('maintenance_requests')
            ->join('rooms', 'maintenance_requests.room_id', '=', 'rooms.id')
            ->join('buildings', 'rooms.building_id', '=', 'buildings.id')
            ->where('buildings.landlord_id', $landlordId)
            ->whereNull('buildings.deleted_at')
            ->where('maintenance_requests.status', 'done')
            ->when($buildingId, fn ($q) => $q->where('rooms.building_id', $buildingId))
            ->selectRaw("
                COALESCE(SUM(CASE WHEN maintenance_requests.payer = 'landlord' THEN maintenance_requests.actual_cost ELSE 0 END), 0) AS landlord_cost,
                COALESCE(SUM(CASE WHEN maintenance_requests.payer = 'tenant' THEN maintenance_requests.actual_cost ELSE 0 END), 0) AS tenant_cost
            ")
            ->first();

        // 5. Expiring contracts in 30 days
        $expiringContracts = Contract::with(['room:id,building_id,room_code', 'activeContractTenants.tenant:id,full_name,phone'])
            ->where('status', 'active')
            ->whereBetween('end_date', [now()->toDateString(), now()->addDays(30)->toDateString()])
            ->whereHas('room.building', function ($q) use ($landlordId, $buildingId) {
                $q->where('landlord_id', $landlordId);
                if ($buildingId) {
                    $q->where('id', $buildingId);
                }
            })
            ->orderBy('end_date')
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'kpis' => [
                    'month_revenue' => $monthNetRevenue,
                    'unpaid_amount' => (float) ($invoiceStats->unpaid_amount ?? 0),
                    'unpaid_count' => (int) ($invoiceStats->unpaid_count ?? 0),
                    'total_rooms' => $totalRooms,
                    'occupied_rooms' => $occupiedCount,
                    'reserved_rooms' => (int) ($roomStats->reserved_rooms ?? 0),
                    'available_rooms' => (int) ($roomStats->available_rooms ?? 0),
                    'maintenance_rooms' => (int) ($roomStats->maintenance_rooms ?? 0),
                    'occupancy_rate' => $totalRooms > 0 ? round(($occupiedCount / $totalRooms) * 100, 1) : 0,
                    'expiring_contracts_count' => $expiringContracts->count(),
                    'maintenance_landlord_cost' => (float) ($maintStats->landlord_cost ?? 0),
                    'maintenance_tenant_cost' => (float) ($maintStats->tenant_cost ?? 0),
                ],
                'six_months_revenue' => $sixMonths,
                'invoice_status_breakdown' => [
                    'paid' => (int) ($invoiceStats->paid_count ?? 0),
                    'unpaid' => (int) ($invoiceStats->only_unpaid_count ?? 0),
                    'overdue' => (int) ($invoiceStats->overdue_count ?? 0),
                    'refunded' => (int) ($invoiceStats->refunded_count ?? 0),
                ],
                'expiring_contracts' => $expiringContracts,
            ],
        ]);
    }

    public function exportTemporaryResidence(Request $request): StreamedResponse
    {
        $landlordId = $request->user()->id;
        $buildingId = $request->filled('building_id') ? (int) $request->input('building_id') : null;

        $rows = ContractTenant::with(['tenant', 'contract.room.building'])
            ->where('status', 'active')
            ->whereHas('contract', fn ($q) => $q->where('status', 'active'))
            ->whereHas('contract.room.building', function ($q) use ($landlordId, $buildingId) {
                $q->where('landlord_id', $landlordId);
                if ($buildingId) {
                    $q->where('id', $buildingId);
                }
            })
            ->get();

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['STT', 'Họ và tên', 'Số CCCD/CMND', 'Ngày sinh', 'SĐT', 'Quê quán', 'Khu trọ', 'Phòng', 'Khai báo tạm trú'], null, 'A1');

        foreach ($rows as $idx => $ct) {
            $t = $ct->tenant;
            $sheet->fromArray([
                $idx + 1,
                $t?->full_name,
                $t?->identity_card,
                $t?->date_of_birth?->format('d/m/Y'),
                $t?->phone,
                $t?->hometown,
                $ct->contract?->room?->building?->name,
                $ct->contract?->room?->room_code,
                $t?->is_temp_registered ? 'Đã khai báo' : 'Chưa khai báo',
            ], null, 'A'.($idx + 2));
        }

        return $this->streamXlsx($spreadsheet, 'DanhSachTamTru.xlsx');
    }

    public function exportRevenue(Request $request): StreamedResponse
    {
        $landlordId = $request->user()->id;
        $month = (int) $request->input('month', now()->month);
        $year = (int) $request->input('year', now()->year);
        $buildingId = $request->filled('building_id') ? (int) $request->input('building_id') : null;

        $invoices = Invoice::with(['contract.room.building'])
            ->where('billing_month', $month)
            ->where('billing_year', $year)
            ->where('status', '!=', 'cancelled')
            ->whereHas('contract.room.building', function ($q) use ($landlordId, $buildingId) {
                $q->where('landlord_id', $landlordId);
                if ($buildingId) {
                    $q->where('id', $buildingId);
                }
            })
            ->get();

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['Mã hóa đơn', 'Khu trọ', 'Phòng', 'Loại', 'Tổng cộng', 'Khấu trừ cọc', 'Thực thu/Chi', 'Trạng thái'], null, 'A1');

        foreach ($invoices as $idx => $inv) {
            $sheet->fromArray([
                $inv->invoice_code,
                $inv->contract?->room?->building?->name,
                $inv->contract?->room?->room_code,
                $inv->invoice_type,
                (float) $inv->subtotal_amount,
                (float) $inv->deposit_applied,
                (float) $inv->final_amount,
                $inv->status,
            ], null, 'A'.($idx + 2));
        }

        return $this->streamXlsx($spreadsheet, "DoanhThu-T{$month}-{$year}.xlsx");
    }

    public function exportMeterReadings(Request $request): StreamedResponse
    {
        $landlordId = $request->user()->id;
        $month = (int) $request->input('month', now()->month);
        $year = (int) $request->input('year', now()->year);
        $buildingId = $request->filled('building_id') ? (int) $request->input('building_id') : null;

        $readings = MeterReading::with(['contract.room.building', 'service'])
            ->where('billing_month', $month)
            ->where('billing_year', $year)
            ->whereHas('contract.room.building', function ($q) use ($landlordId, $buildingId) {
                $q->where('landlord_id', $landlordId);
                if ($buildingId) {
                    $q->where('id', $buildingId);
                }
            })
            ->get();

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray(['Phòng', 'Dịch vụ', 'Loại chốt', 'Chỉ số cũ', 'Chỉ số mới', 'Tiêu thụ', 'Ngày chốt'], null, 'A1');

        foreach ($readings as $idx => $r) {
            $sheet->fromArray([
                $r->contract?->room?->room_code,
                $r->service?->name,
                $r->reading_type,
                $r->old_index,
                $r->new_index,
                $r->new_index - $r->old_index,
                $r->reading_date?->format('d/m/Y'),
            ], null, 'A'.($idx + 2));
        }

        return $this->streamXlsx($spreadsheet, "ChiSoDienNuoc-T{$month}-{$year}.xlsx");
    }

    public function contractPdf(Request $request, Contract $contract): Response
    {
        abort_if((int) $contract->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $contract->load(['room.building.landlord', 'room.roomType', 'room.assets', 'contractTenants.tenant']);
        $pdf = Pdf::loadView('pdf.contract', ['contract' => $contract]);

        return $pdf->download("HopDong-{$contract->contract_code}.pdf");
    }

    public function invoicePdf(Request $request, Invoice $invoice): Response
    {
        abort_if((int) $invoice->contract?->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $invoice->load(['items', 'contract.room.building']);
        $pdf = Pdf::loadView('pdf.invoice', [
            'invoice' => $invoice,
            'building' => $invoice->contract?->room?->building,
            'qrDataUri' => null,
        ]);

        return $pdf->download("HoaDon-{$invoice->invoice_code}.pdf");
    }

    public function invoiceBatchPdf(Request $request, Building $building): Response
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $month = (int) $request->input('month', now()->month);
        $year = (int) $request->input('year', now()->year);

        $invoices = Invoice::with(['items', 'contract.room.building'])
            ->where('billing_month', $month)
            ->where('billing_year', $year)
            ->where('status', '!=', 'cancelled')
            ->whereHas('contract.room', fn ($q) => $q->where('building_id', $building->id))
            ->get()
            ->map(fn ($inv) => ['invoice' => $inv, 'building' => $building]);

        $pdf = Pdf::loadView('pdf.invoice_batch', ['invoices' => $invoices]);

        return $pdf->download("HoaDonHangLoat-T{$month}-{$year}.pdf");
    }

    public function rulesPdf(Request $request, Building $building): Response
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $pdf = Pdf::loadView('pdf.rules', ['building' => $building]);

        return $pdf->download("NoiQuy-{$building->id}.pdf");
    }

    private function streamXlsx(Spreadsheet $spreadsheet, string $filename): StreamedResponse
    {
        return response()->streamDownload(function () use ($spreadsheet) {
            $writer = new Xlsx($spreadsheet);
            $writer->save('php://output');
        }, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
