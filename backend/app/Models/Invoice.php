<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Invoice extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'invoice_code',
        'contract_id',
        'invoice_type',
        'billing_month',
        'billing_year',
        'due_date',
        'subtotal_amount',
        'deposit_applied',
        'final_amount',
        'status',
        'note',
        'payment_proof_url',
    ];

    protected function casts(): array
    {
        return [
            'billing_month' => 'integer',
            'billing_year' => 'integer',
            'due_date' => 'date:Y-m-d',
            'subtotal_amount' => 'float',
            'deposit_applied' => 'float',
            'final_amount' => 'float',
        ];
    }

    public function contract(): BelongsTo
    {
        return $this->belongsTo(Contract::class, 'contract_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(InvoiceItem::class, 'invoice_id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(PaymentTransaction::class, 'invoice_id');
    }

    public function maintenanceRequests(): HasMany
    {
        return $this->hasMany(MaintenanceRequest::class, 'invoice_id');
    }
}
