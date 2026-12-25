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

        $roomQuery = Room::with('roomType')->whereHas('building', fn ($q) => $q->where('landlord_id', $landlordId));
        if ($buildingId) {
            $roomQuery->where('building_id', $buildingId);
        }
        $rooms = $roomQuery->get();

        $totalRooms = $rooms->count();
        $occupiedCount = $rooms->where('status', 'occupied')->count();
        $reservedCount = $rooms->where('status', 'reserved')->count();
        $availableCount = $rooms->where('status', 'available')->count();
        $maintenanceCount = $rooms->where('status', 'maintenance')->count();

        $invoiceQuery = Invoice::with('contract.room.roomType')
            ->where('status', '!=', 'cancelled')
            ->whereHas('contract.room.building', fn ($q) => $q->where('landlord_id', $landlordId));
        if ($buildingId) {
            $invoiceQuery->whereHas('contract.room', fn ($q) => $q->where('building_id', $buildingId));
        }

        $monthInvoices = (clone $invoiceQuery)
            ->where('billing_month', $month)
            ->where('billing_year', $year)
            ->get();

        $txQuery = PaymentTransaction::whereHas('invoice.contract.room.building', fn ($q) => $q->where('landlord_id', $landlordId));
        if ($buildingId) {
            $txQuery->whereHas('invoice.contract.room', fn ($q) => $q->where('building_id', $buildingId));
        }

        $monthNetRevenue = (clone $txQuery)
            ->whereMonth('paid_at', $month)
            ->whereYear('paid_at', $year)
            ->sum('amount');

        $unpaidAmount = $monthInvoices->whereIn('status', ['unpaid', 'overdue'])->where('final_amount', '>', 0)->sum('final_amount');
        $unpaidCount = $monthInvoices->whereIn('status', ['unpaid', 'overdue'])->count();

        // 6-month revenue chart
        $sixMonths = [];
        for ($i = 5; $i >= 0; $i--) {
            $dt = Carbon::create($year, $month, 1)->subMonths($i);
            $rev = (clone $txQuery)
                ->whereMonth('paid_at', $dt->month)
                ->whereYear('paid_at', $dt->year)
                ->sum('amount');
            $sixMonths[] = [
                'label' => 'T'.$dt->month.'/'.$dt->year,
                'revenue' => (float) $rev,
            ];
        }

        $expiringContracts = Contract::with(['room', 'activeContractTenants.tenant'])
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

        $maintQuery = MaintenanceRequest::where('status', 'done')
            ->whereHas('room.building', fn ($q) => $q->where('landlord_id', $landlordId));
        if ($buildingId) {
            $maintQuery->whereHas('room', fn ($q) => $q->where('building_id', $buildingId));
        }
        $maintLandlordCost = (clone $maintQuery)->where('payer', 'landlord')->sum('actual_cost');
        $maintTenantCost = (clone $maintQuery)->where('payer', 'tenant')->sum('actual_cost');

        return response()->json([
            'success' => true,
            'data' => [
                'kpis' => [
                    'month_revenue' => (float) $monthNetRevenue,
                    'unpaid_amount' => (float) $unpaidAmount,
                    'unpaid_count' => $unpaidCount,
                    'total_rooms' => $totalRooms,
                    'occupied_rooms' => $occupiedCount,
                    'reserved_rooms' => $reservedCount,
                    'available_rooms' => $availableCount,
                    'maintenance_rooms' => $maintenanceCount,
                    'occupancy_rate' => $totalRooms > 0 ? round(($occupiedCount / $totalRooms) * 100, 1) : 0,
                    'expiring_contracts_count' => $expiringContracts->count(),
                    'maintenance_landlord_cost' => (float) $maintLandlordCost,
                    'maintenance_tenant_cost' => (float) $maintTenantCost,
                ],
                'six_months_revenue' => $sixMonths,
                'invoice_status_breakdown' => [
                    'paid' => $monthInvoices->where('status', 'paid')->count(),
                    'unpaid' => $monthInvoices->where('status', 'unpaid')->count(),
                    'overdue' => $monthInvoices->where('status', 'overdue')->count(),
                    'refunded' => $monthInvoices->where('status', 'refunded')->count(),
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
