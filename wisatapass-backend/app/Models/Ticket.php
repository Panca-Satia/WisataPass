<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Ticket extends Model
{
    use HasUuids;

    protected $fillable = [
        'order_id',
        'destination_id',
        'ticket_code',
        'qr_seed_secret',
        'visitor_name',
        'status',
        'valid_date'
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function destination(): BelongsTo
    {
        return $this->belongsTo(Destination::class);
    }

    public function gateLogs(): HasMany
    {
        return $this->hasMany(GateLog::class, 'ticket_code', 'ticket_code');
    }
}
