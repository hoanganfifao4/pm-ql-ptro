<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyWebhookSignature
{
    public function handle(Request $request, Closure $next): Response
    {
        $expectedKey = config('services.sepay.webhook_api_key');

        if ($expectedKey) {
            $authHeader = (string) $request->header('Authorization', '');
            $apiKeyHeader = (string) $request->header('X-Api-Key', '');

            $token = str_starts_with($authHeader, 'Apikey ')
                ? trim(substr($authHeader, 7))
                : (str_starts_with($authHeader, 'Bearer ')
                    ? trim(substr($authHeader, 7))
                    : $apiKeyHeader);

            if (! hash_equals($expectedKey, $token)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Webhook signature không hợp lệ.',
                    'error_code' => 'INVALID_WEBHOOK_SIGNATURE',
                ], 401);
            }
        }

        return $next($request);
    }
}
