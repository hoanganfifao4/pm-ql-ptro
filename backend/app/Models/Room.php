<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Room extends Model
{
    use SoftDeletes;

    public $timestamps = false;

    protected $fillable = [
        'building_id',
        'room_type_id',
        'room_code',
        'floor',
        'area',
        'price',
        'status',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'floor' => 'integer',
            'area' => 'float',
            'price' => 'float',
            'deleted_at' => 'datetime',
        ];
    }

    public function building(): BelongsTo
    {
        return $this->belongsTo(Building::class, 'building_id');
    }

    public function roomType(): BelongsTo
    {
        return $this->belongsTo(RoomType::class, 'room_type_id');
    }

    public function assets(): HasMany
    {
        return $this->hasMany(RoomAsset::class, 'room_id');
    }

    public function contracts(): HasMany
    {
        return $this->hasMany(Contract::class, 'room_id');
    }

    public function activeContract(): HasOne
    {
        return $this->hasOne(Contract::class, 'room_id')->where('status', 'active');
    }

    public function maintenanceRequests(): HasMany
    {
        return $this->hasMany(MaintenanceRequest::class, 'room_id');
    }
}
