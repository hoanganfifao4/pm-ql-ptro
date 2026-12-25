<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RoomTypeService extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'room_type_id',
        'service_id',
        'unit_price',
    ];

    protected function casts(): array
    {
        return [
            'unit_price' => 'float',
        ];
    }

    public function roomType(): BelongsTo
    {
        return $this->belongsTo(RoomType::class, 'room_type_id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'service_id');
    }
}
