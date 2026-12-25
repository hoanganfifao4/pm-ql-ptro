<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class RoomType extends Model
{
    use SoftDeletes;

    public $timestamps = false;

    protected $fillable = [
        'building_id',
        'name',
        'max_occupancy',
        'base_price',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'max_occupancy' => 'integer',
            'base_price' => 'float',
            'deleted_at' => 'datetime',
        ];
    }

    public function building(): BelongsTo
    {
        return $this->belongsTo(Building::class, 'building_id');
    }

    public function rooms(): HasMany
    {
        return $this->hasMany(Room::class, 'room_type_id');
    }

    public function servicePrices(): HasMany
    {
        return $this->hasMany(RoomTypeService::class, 'room_type_id');
    }
}
