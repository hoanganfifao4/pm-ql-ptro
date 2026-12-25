<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\BusinessException;
use App\Http\Controllers\Controller;
use App\Models\Contract;
use App\Models\Invoice;
use App\Models\MeterReading;
use App\Services\VietQrService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;

class TenantPortalController extends Controller
{
    public function __construct(
        private readonly VietQrService $vietQrService,
    ) {}

    private function resolveActiveContract(Request $request): ?Contract
    {
        $tenant = $request->user()->tenant;
        if (! $tenant) {
            return null;
        }

        return Contract::with([
            'room.building',
            'room.roomType.servicePrices.service',
            'room.assets',
            'activeContractTenants.tenant',
            'contractServices.service',
        ])
            ->where('status', 'active')
            ->whereHas('contractTenants', fn ($q) => $q->where('tenant_id', $tenant->id)->where('status', 'active'))
            ->first();
    }

    public function contract(Request $request): JsonResponse
    {
        $contract = $this->resolveActiveContract($request);

        return response()->json([
            'success' => true,
            'data' => $contract,
        ]);
    }

    public function meterReadings(Request $request): JsonResponse
    {
        $tenant = $request->user()->tenant;
        if (! $tenant) {
            return response()->json(['success' => true, 'data' => []]);
        }

        $contractIds = $tenant->contractTenants()->pluck('contract_id');

        $readings = MeterReading::with('service')
            ->whereIn('contract_id', $contractIds)
            ->orderByDesc('billing_year')
            ->orderByDesc('billing_month')
            ->orderBy('service_id')
            ->get();

        return response()->json(['success' => true, 'data' => $readings]);
    }

    public function invoices(Request $request): JsonResponse
    {
        $tenant = $request->user()->tenant;
        if (! $tenant) {
            return response()->json(['success' => true, 'data' => []]);
        }

        $contractIds = $tenant->contractTenants()->pluck('contract_id');

        $invoices = Invoice::with(['items', 'transactions', 'contract.room.building'])
            ->whereIn('contract_id', $contractIds)
            ->where('status', '!=', 'cancelled')
            ->orderByDesc('billing_year')
            ->orderByDesc('billing_month')
            ->orderByDesc('id')
            ->get()
            ->map(function ($inv) {
                $inv->setAttribute('vietqr_url', $this->vietQrService->buildQrUrl($inv));

                return $inv;
            });

        return response()->json(['success' => true, 'data' => $invoices]);
    }

    public function invoiceDetail(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorizeTenantInvoice($request, $invoice);

        $invoice->load(['items', 'transactions', 'contract.room.building']);
        $invoice->setAttribute('vietqr_url', $this->vietQrService->buildQrUrl($invoice));

        $meterReadings = MeterReading::with('service')
            ->where('contract_id', $invoice->contract_id)
            ->where('billing_month', $invoice->billing_month)
            ->where('billing_year', $invoice->billing_year)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'invoice' => $invoice,
                'meter_readings' => $meterReadings,
            ],
        ]);
    }

    public function paymentStatus(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorizeTenantInvoice($request, $invoice);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $invoice->id,
                'invoice_code' => $invoice->invoice_code,
                'status' => $invoice->status,
                'final_amount' => (float) $invoice->final_amount,
                'latest_transaction' => $invoice->transactions()->latest('paid_at')->first(),
            ],
        ]);
    }

    public function submitProof(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorizeTenantInvoice($request, $invoice);

        if (! in_array($invoice->status, ['unpaid', 'overdue'], true)) {
            throw new BusinessException('Hóa đơn này không ở trạng thái chờ thanh toán.', 'INVALID_INVOICE_STATUS');
        }

        $data = $request->validate([
            'proof' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $path = $request->file('proof')->store('payment-proofs/'.now()->format('Y/m'), 'public');
        $url = Storage::disk('public')->url($path);

        $invoice->update([
            'payment_proof_url' => $url,
            'note' => $data['note'] ?? $invoice->note,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Đã gửi ảnh minh chứng chuyển khoản. Vui lòng chờ Chủ trọ duyệt.',
            'data' => $invoice->fresh(),
        ]);
    }

    public function contractPdf(Request $request): Response
    {
        $contract = $this->resolveActiveContract($request);
        abort_if(! $contract, 404, 'Không tìm thấy hợp đồng hiệu lực.');

        $contract->load(['room.building.landlord', 'room.roomType', 'room.assets', 'contractTenants.tenant']);
        $pdf = Pdf::loadView('pdf.contract', ['contract' => $contract]);

        return $pdf->download("HopDong-{$contract->contract_code}.pdf");
    }

    public function invoicePdf(Request $request, Invoice $invoice): Response
    {
        $this->authorizeTenantInvoice($request, $invoice);

        $invoice->load(['items', 'contract.room.building']);
        $pdf = Pdf::loadView('pdf.invoice', [
            'invoice' => $invoice,
            'building' => $invoice->contract?->room?->building,
            'qrDataUri' => null,
        ]);

        return $pdf->download("HoaDon-{$invoice->invoice_code}.pdf");
    }

    private function authorizeTenantInvoice(Request $request, Invoice $invoice): void
    {
        $tenant = $request->user()->tenant;
        abort_if(! $tenant, 403);

        $owns = $tenant->contractTenants()
            ->where('contract_id', $invoice->contract_id)
            ->exists();
        abort_unless($owns, 403, 'Bạn không có quyền xem hóa đơn của phòng khác.');
    }
}
