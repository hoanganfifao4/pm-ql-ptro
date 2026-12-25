<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Building extends Model
{
    use SoftDeletes;

    public $timestamps = false;

    protected $fillable = [
        'landlord_id',
        'name',
        'address',
        'total_floors',
        'billing_day',
        'due_days',
        'rules_content',
        'bank_code',
        'bank_account_no',
        'bank_account_name',
    ];

    protected function casts(): array
    {
        return [
            'total_floors' => 'integer',
            'billing_day' => 'integer',
            'due_days' => 'integer',
            'deleted_at' => 'datetime',
        ];
    }

    public function landlord(): BelongsTo
    {
        return $this->belongsTo(User::class, 'landlord_id');
    }

    public function roomTypes(): HasMany
    {
        return $this->hasMany(RoomType::class, 'building_id');
    }

    public function rooms(): HasMany
    {
        return $this->hasMany(Room::class, 'building_id');
    }

    public function services(): HasMany
    {
        return $this->hasMany(Service::class, 'building_id');
    }
}
