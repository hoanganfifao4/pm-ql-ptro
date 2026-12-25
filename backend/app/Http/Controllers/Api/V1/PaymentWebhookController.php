<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\PaymentWebhookService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentWebhookController extends Controller
{
    public function __construct(
        private readonly PaymentWebhookService $webhookService,
    ) {}

    public function handle(Request $request): JsonResponse
    {
        $result = $this->webhookService->handleWebhook($request->all());

        return response()->json([
            'success' => $result['processed'],
            'data' => $result,
        ]);
    }
}
