<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MeterReading extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'contract_id',
        'service_id',
        'billing_month',
        'billing_year',
        'reading_date',
        'reading_type',
        'old_index',
        'new_index',
        'meter_image_url',
    ];

    protected function casts(): array
    {
        return [
            'billing_month' => 'integer',
            'billing_year' => 'integer',
            'reading_date' => 'date:Y-m-d',
            'old_index' => 'integer',
            'new_index' => 'integer',
        ];
    }

    public function contract(): BelongsTo
    {
        return $this->belongsTo(Contract::class, 'contract_id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'service_id');
    }
}
