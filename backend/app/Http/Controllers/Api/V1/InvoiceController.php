<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Mail\MonthlyInvoiceMail;
use App\Models\Building;
use App\Models\Invoice;
use App\Models\PaymentTransaction;
use App\Services\CheckoutService;
use App\Services\InvoiceService;
use App\Services\PaymentWebhookService;
use App\Services\VietQrService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;

class InvoiceController extends Controller
{
    public function __construct(
        private readonly InvoiceService $invoiceService,
        private readonly PaymentWebhookService $paymentService,
        private readonly CheckoutService $checkoutService,
        private readonly VietQrService $vietQrService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $landlordId = $request->user()->id;

        $query = Invoice::with([
            'contract.room.building',
            'contract.activeContractTenants.tenant',
            'items',
            'transactions',
        ])->whereHas('contract.room.building', fn ($q) => $q->where('landlord_id', $landlordId));

        if ($request->filled('building_id')) {
            $bId = (int) $request->input('building_id');
            $query->whereHas('contract.room', fn ($q) => $q->where('building_id', $bId));
        }

        if ($request->filled('month')) {
            $query->where('billing_month', (int) $request->input('month'));
        }
        if ($request->filled('year')) {
            $query->where('billing_year', (int) $request->input('year'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->boolean('has_proof')) {
            $query->whereNotNull('payment_proof_url')->where('status', 'unpaid');
        }

        $invoices = $query->orderByDesc('id')->get()->map(function ($inv) {
            $inv->setAttribute('vietqr_url', $this->vietQrService->buildQrUrl($inv));

            return $inv;
        });

        return response()->json(['success' => true, 'data' => $invoices]);
    }

    public function generateMonthly(Request $request, Building $building): JsonResponse
    {
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'month' => ['required', 'integer', 'min:1', 'max:12'],
            'year' => ['required', 'integer', 'min:2020', 'max:2100'],
            'contract_id' => ['nullable', 'integer', 'exists:contracts,id'],
        ]);

        $result = $this->invoiceService->generateMonthlyForBuilding(
            $building->id,
            $data['month'],
            $data['year'],
            $data['contract_id'] ?? null
        );

        return response()->json([
            'success' => true,
            'message' => 'Đã phát hành '.count($result['created']).' hóa đơn tháng.',
            'data' => $result,
        ]);
    }

    public function show(Request $request, Invoice $invoice): JsonResponse
    {
        abort_if((int) $invoice->contract?->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $invoice->load(['contract.room.building', 'contract.contractTenants.tenant', 'items', 'transactions']);
        $invoice->setAttribute('vietqr_url', $this->vietQrService->buildQrUrl($invoice));

        return response()->json(['success' => true, 'data' => $invoice]);
    }

    public function cancel(Request $request, Invoice $invoice): JsonResponse
    {
        abort_if((int) $invoice->contract?->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $cancelled = $this->invoiceService->cancelInvoice($invoice, $data['reason'] ?? null);

        return response()->json([
            'success' => true,
            'message' => 'Đã hủy hóa đơn và mở lại quyền sửa chỉ số điện/nước.',
            'data' => $cancelled,
        ]);
    }

    public function confirmPayment(Request $request, Invoice $invoice): JsonResponse
    {
        abort_if((int) $invoice->contract?->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'payment_method' => ['required', Rule::in(['cash', 'manual_transfer', 'bank_transfer'])],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $paid = $this->paymentService->confirmManualPayment(
            $invoice,
            $request->user()->id,
            $data['payment_method'],
            $data['note'] ?? null
        );

        return response()->json([
            'success' => true,
            'message' => 'Đã xác nhận thu đủ 100% hóa đơn.',
            'data' => $paid,
        ]);
    }

    public function rejectProof(Request $request, Invoice $invoice): JsonResponse
    {
        abort_if((int) $invoice->contract?->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $invoice->update([
            'payment_proof_url' => null,
            'note' => $data['reason'] ? "Từ chối ảnh bill: {$data['reason']}" : 'Chủ trọ từ chối ảnh minh chứng, vui lòng gửi lại.',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Đã từ chối ảnh minh chứng chuyển khoản.',
            'data' => $invoice->fresh(),
        ]);
    }

    public function confirmRefund(Request $request, Invoice $invoice): JsonResponse
    {
        abort_if((int) $invoice->contract?->room?->building?->landlord_id !== (int) $request->user()->id, 403);

        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $refunded = $this->checkoutService->confirmRefund($invoice, $request->user()->id, $data['note'] ?? null);

        return response()->json([
            'success' => true,
            'message' => 'Đã ghi nhận hoàn trả tiền cọc thừa và chuyển hóa đơn sang REFUNDED.',
            'data' => $refunded,
        ]);
    }

    public function sendReminders(Request $request): JsonResponse
    {
        $data = $request->validate([
            'building_id' => ['required', 'integer', 'exists:buildings,id'],
            'month' => ['nullable', 'integer', 'min:1', 'max:12'],
            'year' => ['nullable', 'integer', 'min:2020', 'max:2100'],
        ]);

        $building = Building::findOrFail($data['building_id']);
        abort_if((int) $building->landlord_id !== (int) $request->user()->id, 403);

        $query = Invoice::with(['items', 'contract.room.building', 'contract.activeContractTenants.tenant.user'])
            ->whereIn('status', ['unpaid', 'overdue'])
            ->where('final_amount', '>', 0)
            ->whereHas('contract.room', fn ($q) => $q->where('building_id', $building->id));

        if (! empty($data['month'])) {
            $query->where('billing_month', $data['month']);
        }
        if (! empty($data['year'])) {
            $query->where('billing_year', $data['year']);
        }

        $sentCount = 0;
        foreach ($query->get() as $inv) {
            $email = $inv->contract?->activeContractTenants->firstWhere('is_representative', true)?->tenant?->user?->email;
            if ($email) {
                try {
                    Mail::to($email)->send(new MonthlyInvoiceMail($inv, $this->vietQrService->buildQrUrl($inv, $building)));
                    $sentCount++;
                } catch (\Throwable $e) {
                    Log::warning("Failed reminder email for {$inv->invoice_code}: ".$e->getMessage());
                }
            }
        }

        return response()->json([
            'success' => true,
            'message' => "Đã gửi nhắc nợ qua Email cho {$sentCount} hóa đơn.",
        ]);
    }

    public function transactions(Request $request): JsonResponse
    {
        $landlordId = $request->user()->id;

        $query = PaymentTransaction::with(['invoice.contract.room.building', 'confirmer'])
            ->whereHas('invoice.contract.room.building', fn ($q) => $q->where('landlord_id', $landlordId));

        if ($request->filled('building_id')) {
            $bId = (int) $request->input('building_id');
            $query->whereHas('invoice.contract.room', fn ($q) => $q->where('building_id', $bId));
        }

        return response()->json([
            'success' => true,
            'data' => $query->orderByDesc('paid_at')->get(),
        ]);
    }
}
