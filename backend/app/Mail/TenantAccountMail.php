<?php

namespace App\Mail;

use App\Models\Contract;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class TenantAccountMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $user,
        public readonly string $plainPassword,
        public readonly Contract $contract,
    ) {}

    public function envelope(): Envelope
    {
        $roomCode = $this->contract->room?->room_code ?? '';

        return new Envelope(
            subject: "[SmartStay Kiot] Cấp tài khoản Cổng Khách thuê - Phòng {$roomCode}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.tenant_account',
        );
    }
}
