<?php

namespace App\Mail;

use App\Models\Invoice;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MonthlyInvoiceMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly Invoice $invoice,
        public readonly ?string $vietQrUrl = null,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "[SmartStay Kiot] Thông báo Hóa đơn Tháng {$this->invoice->billing_month}/{$this->invoice->billing_year} - {$this->invoice->invoice_code}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.monthly_invoice',
        );
    }
}
