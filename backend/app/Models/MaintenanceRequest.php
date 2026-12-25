<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MaintenanceRequest extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'room_id',
        'contract_id',
        'reported_by',
        'room_asset_id',
        'category',
        'description',
        'image_url',
        'status',
        'payer',
        'actual_cost',
        'invoice_id',
    ];

    protected function casts(): array
    {
        return [
            'actual_cost' => 'float',
        ];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class, 'room_id');
    }

    public function contract(): BelongsTo
    {
        return $this->belongsTo(Contract::class, 'contract_id');
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'reported_by');
    }

    public function roomAsset(): BelongsTo
    {
        return $this->belongsTo(RoomAsset::class, 'room_asset_id');
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class, 'invoice_id');
    }
}
