<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuotaSlot extends Model
{
    use HasUuids;

    protected $fillable = [
        'ticket_package_id',
        'slot_date',
        'start_time',
        'end_time',
        'total_quota',
        'booked_quota'
    ];

    public function package(): BelongsTo
    {
        return $this->belongsTo(TicketPackage::class, 'ticket_package_id');
    }
}
