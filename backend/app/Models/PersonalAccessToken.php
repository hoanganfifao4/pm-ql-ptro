<?php

namespace App\Models;

use Laravel\Sanctum\PersonalAccessToken as SanctumPersonalAccessToken;

class PersonalAccessToken extends SanctumPersonalAccessToken
{
    /**
     * Avoid hitting Supabase with a synchronous UPDATE on every single API read.
     * Touch last_used_at at most once every 10 minutes.
     */
    public function save(array $options = []): bool
    {
        if ($this->exists && $this->isDirty('last_used_at') && count($this->getDirty()) === 1) {
            $prev = $this->getOriginal('last_used_at');
            if ($prev && now()->diffInMinutes($prev) < 10) {
                return true;
            }
        }

        return parent::save($options);
    }
}
