<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    use HasUuids;

    protected $fillable = [
        'tenant_id',
        'destination_id',
        'package_id',
        'slot_id',
        'visitor_name',
        'visitor_email',
        'visitor_phone',
        'quantity',
        'total_amount',
        'payment_status',
        'midtrans_transaction_id',
        'midtrans_snap_token',
        'payment_type'
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    public function destination(): BelongsTo
    {
        return $this->belongsTo(Destination::class);
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(TicketPackage::class, 'package_id');
    }

    public function slot(): BelongsTo
    {
        return $this->belongsTo(QuotaSlot::class, 'slot_id');
    }

    public function tickets(): HasMany
    {
        return $this->hasMany(Ticket::class);
    }
}
