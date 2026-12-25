<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Contract extends Model
{
    use SoftDeletes;

    public $timestamps = false;

    protected $fillable = [
        'contract_code',
        'room_id',
        'start_date',
        'end_date',
        'actual_end_date',
        'agreed_rent_price',
        'deposit_amount',
        'handover_note',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'actual_end_date' => 'date:Y-m-d',
            'agreed_rent_price' => 'float',
            'deposit_amount' => 'float',
            'deleted_at' => 'datetime',
        ];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class, 'room_id');
    }

    public function contractTenants(): HasMany
    {
        return $this->hasMany(ContractTenant::class, 'contract_id');
    }

    public function activeContractTenants(): HasMany
    {
        return $this->hasMany(ContractTenant::class, 'contract_id')->where('status', 'active');
    }

    public function contractServices(): HasMany
    {
        return $this->hasMany(ContractService::class, 'contract_id');
    }

    public function meterReadings(): HasMany
    {
        return $this->hasMany(MeterReading::class, 'contract_id');
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class, 'contract_id');
    }

    public function maintenanceRequests(): HasMany
    {
        return $this->hasMany(MaintenanceRequest::class, 'contract_id');
    }
}
