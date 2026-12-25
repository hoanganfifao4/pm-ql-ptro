<?php

namespace App\Services;

use App\Exceptions\BusinessException;
use App\Models\Building;
use App\Models\ChatMessage;
use App\Models\Contract;
use App\Models\Invoice;
use App\Models\MeterReading;
use App\Models\User;
use Illuminate\Support\Facades\Http;

class GeminiChatbotService
{
    public function askAsTenant(User $user, string $question): array
    {
        $tenant = $user->tenant;
        if (! $tenant) {
            throw new BusinessException('Không tìm thấy hồ sơ khách thuê của tài khoản này.', 'TENANT_PROFILE_NOT_FOUND', 404);
        }

        // Strict isolation: only load active contract belonging to authenticated tenant
        $contract = Contract::with([
            'room.building',
            'room.roomType.servicePrices.service',
            'contractServices.service',
        ])
            ->where('status', 'active')
            ->whereHas('contractTenants', fn ($q) => $q->where('tenant_id', $tenant->id)->where('status', 'active'))
            ->first();

        $contextLines = [
            "Khách thuê đang hỏi: {$tenant->full_name}",
        ];

        $latestInvoice = null;

        if ($contract) {
            $building = $contract->room?->building;
            $contextLines[] = "Khu trọ: {$building?->name} ({$building?->address})";
            $contextLines[] = "Phòng: {$contract->room?->room_code} - Loại: {$contract->room?->roomType?->name}";
            $contextLines[] = "Hợp đồng: {$contract->contract_code}, từ {$contract->start_date?->format('d/m/Y')} đến {$contract->end_date?->format('d/m/Y')}, giá thuê chốt: ".number_format($contract->agreed_rent_price, 0, ',', '.')." đ/tháng, tiền cọc: ".number_format($contract->deposit_amount, 0, ',', '.').' đ.';
            $contextLines[] = "Nội quy khu trọ:\n".($building?->rules_content ?: 'Chưa có nội quy.');

            if ($contract->room?->roomType?->servicePrices) {
                $priceList = $contract->room->roomType->servicePrices
                    ->map(fn ($sp) => "{$sp->service?->name}: ".number_format($sp->unit_price, 0, ',', '.')." đ/{$sp->service?->unit_label}")
                    ->implode('; ');
                $contextLines[] = "Bảng giá dịch vụ áp dụng cho phòng: {$priceList}";
            }

            $readings = MeterReading::with('service')
                ->where('contract_id', $contract->id)
                ->orderByDesc('billing_year')
                ->orderByDesc('billing_month')
                ->limit(4)
                ->get();

            if ($readings->isNotEmpty()) {
                $rText = $readings->map(fn ($r) => "Tháng {$r->billing_month}/{$r->billing_year} - {$r->service?->name}: cũ {$r->old_index}, mới {$r->new_index}, tiêu thụ ".($r->new_index - $r->old_index)." {$r->service?->unit_label}")->implode(' | ');
                $contextLines[] = "Chỉ số điện/nước gần nhất của phòng: {$rText}";
            }

            $latestInvoice = Invoice::with('items')
                ->where('contract_id', $contract->id)
                ->where('status', '!=', 'cancelled')
                ->orderByDesc('billing_year')
                ->orderByDesc('billing_month')
                ->first();

            if ($latestInvoice) {
                $itemsText = $latestInvoice->items->map(fn ($i) => "{$i->description}: ".number_format($i->amount, 0, ',', '.').' đ')->implode('; ');
                $contextLines[] = "Hóa đơn gần nhất ({$latestInvoice->invoice_code}, T{$latestInvoice->billing_month}/{$latestInvoice->billing_year}, trạng thái {$latestInvoice->status}): tổng ".number_format($latestInvoice->final_amount, 0, ',', '.')." đ. Chi tiết: {$itemsText}";
            }
        } else {
            $contextLines[] = 'Hiện tại tài khoản chưa gắn hợp đồng nào đang hiệu lực.';
        }

        $systemInstruction = "Bạn là Trợ lý ảo SmartStay Kiot. Chỉ trả lời bằng tiếng Việt ngắn gọn, rõ ràng dựa trên dữ liệu thực tế của chính phòng khách đang đăng nhập dưới đây. Tuyệt đối KHÔNG bịa số liệu và KHÔNG tự ý tạo phiếu báo hỏng hay sửa dữ liệu (chỉ đọc và hướng dẫn thao tác trên app nếu cần).\n\nDỮ LIỆU PHÒNG:\n".implode("\n", $contextLines);

        return $this->completeChat($user->id, $question, $systemInstruction, $latestInvoice ? [
            'invoice_id' => $latestInvoice->id,
            'invoice_code' => $latestInvoice->invoice_code,
            'final_amount' => (float) $latestInvoice->final_amount,
            'status' => $latestInvoice->status,
        ] : null);
    }

    public function askAsLandlord(User $user, int $buildingId, string $question): array
    {
        $building = Building::where('id', $buildingId)
            ->where('landlord_id', $user->id)
            ->firstOrFail();

        $unpaidInvoices = Invoice::with(['contract.room', 'contract.activeContractTenants.tenant'])
            ->whereIn('status', ['unpaid', 'overdue'])
            ->whereHas('contract.room', fn ($q) => $q->where('building_id', $buildingId))
            ->get();

        $expiringContracts = Contract::with(['room', 'activeContractTenants.tenant'])
            ->where('status', 'active')
            ->whereBetween('end_date', [now()->toDateString(), now()->addDays(30)->toDateString()])
            ->whereHas('room', fn ($q) => $q->where('building_id', $buildingId))
            ->get();

        $unpaidSummary = $unpaidInvoices->map(function ($inv) {
            $rep = $inv->contract?->activeContractTenants->firstWhere('is_representative', true)?->tenant?->full_name ?? '';

            return "Phòng {$inv->contract?->room?->room_code} ({$rep}) - {$inv->invoice_code} - ".number_format($inv->final_amount, 0, ',', '.')." đ - Hạn {$inv->due_date?->format('d/m/Y')} ({$inv->status})";
        })->implode("\n");

        $expiringSummary = $expiringContracts->map(fn ($c) => "HĐ {$c->contract_code} (Phòng {$c->room?->room_code}) hết hạn {$c->end_date?->format('d/m/Y')}")->implode("\n");

        $systemInstruction = "Bạn là Trợ lý Điều hành AI cho Chủ trọ khu '{$building->name}'. Hãy hỗ trợ tổng hợp công nợ, hợp đồng sắp hết hạn và soạn mẫu tin nhắn nhắc nợ lịch sự bằng tiếng Việt (chỉ đọc, không tự gửi hay sửa dữ liệu).\n\nHóa đơn chưa thu:\n".($unpaidSummary ?: 'Không có')."\n\nHợp đồng sắp hết hạn 30 ngày:\n".($expiringSummary ?: 'Không có');

        return $this->completeChat($user->id, $question, $systemInstruction);
    }

    private function completeChat(int $userId, string $question, string $systemInstruction, ?array $metadata = null): array
    {
        $userMsg = ChatMessage::create([
            'user_id' => $userId,
            'role' => 'user',
            'content' => $question,
            'created_at' => now(),
        ]);

        $answer = $this->callGeminiOrFallback($systemInstruction, $question);

        $assistantMsg = ChatMessage::create([
            'user_id' => $userId,
            'role' => 'assistant',
            'content' => $answer,
            'created_at' => now(),
        ]);

        return [
            'user_message' => $userMsg,
            'assistant_message' => $assistantMsg,
            'context_card' => $metadata,
        ];
    }

    private function callGeminiOrFallback(string $systemInstruction, string $question): string
    {
        $apiKey = config('services.gemini.api_key');
        $model = config('services.gemini.model', 'gemini-2.5-flash');

        if (! $apiKey) {
            return "Hiện chưa cấu hình `GEMINI_API_KEY` trong máy chủ, nên đây là phản hồi tóm tắt trực tiếp từ dữ liệu phòng/khu trọ của bạn:\n\n".$this->buildOfflineSummary($systemInstruction, $question);
        }

        try {
            $response = Http::timeout(20)->post(
                "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}",
                [
                    'systemInstruction' => [
                        'parts' => [['text' => $systemInstruction]],
                    ],
                    'contents' => [
                        ['role' => 'user', 'parts' => [['text' => $question]]],
                    ],
                ]
            );

            if ($response->successful()) {
                $text = $response->json('candidates.0.content.parts.0.text');
                if (is_string($text) && $text !== '') {
                    return $text;
                }
            }
        } catch (\Throwable) {
            // Fall through to structured local summary
        }

        return "Không thể kết nối tới Google Gemini lúc này. Dưới đây là dữ liệu trực tiếp của bạn:\n\n".$this->buildOfflineSummary($systemInstruction, $question);
    }

    private function buildOfflineSummary(string $context, string $question): string
    {
        $parts = explode("DỮ LIỆU PHÒNG:\n", $context);
        $dataBlock = $parts[1] ?? $context;

        return "Câu hỏi: \"{$question}\"\n\n{$dataBlock}";
    }
}
