<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TicketPackage extends Model
{
    use HasUuids;

    protected $fillable = [
        'destination_id',
        'title',
        'nationality_type',
        'day_type',
        'price',
        'validity_description'
    ];

    public function destination(): BelongsTo
    {
        return $this->belongsTo(Destination::class);
    }

    public function slots(): HasMany
    {
        return $this->hasMany(QuotaSlot::class);
    }
}
