<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GateLog extends Model
{
    use HasUuids;

    protected $fillable = [
        'ticket_code',
        'attraction_id',
        'gate_officer_user_id',
        'scan_timestamp',
        'validation_status',
        'is_synced_offline'
    ];

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(Ticket::class, 'ticket_code', 'ticket_code');
    }

    public function attraction(): BelongsTo
    {
        return $this->belongsTo(Attraction::class);
    }
}
