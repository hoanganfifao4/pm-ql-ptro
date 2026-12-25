<?php

namespace App\Services;

use App\Models\Building;
use App\Models\Invoice;

class VietQrService
{
    public function buildQrUrl(Invoice $invoice, ?Building $building = null): ?string
    {
        $building ??= $invoice->contract?->room?->building;

        if (! $building || ! $building->bank_code || ! $building->bank_account_no || $invoice->final_amount <= 0) {
            return null;
        }

        $bank = urlencode(trim($building->bank_code));
        $account = urlencode(trim($building->bank_account_no));
        $amount = (int) round($invoice->final_amount);
        $addInfo = urlencode($invoice->invoice_code);
        $accountName = urlencode((string) ($building->bank_account_name ?? ''));

        return "https://img.vietqr.io/image/{$bank}-{$account}-compact2.png?amount={$amount}&addInfo={$addInfo}&accountName={$accountName}";
    }
}
