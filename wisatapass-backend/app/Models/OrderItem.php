<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class OrderItem extends Model
{
    protected $keyType      = 'string';
    public    $incrementing = false;

    protected $fillable = [
        'order_id',
        'ticket_package_id',
        'quantity',
        'unit_price',
        'subtotal',
    ];

    protected $casts = [
        'quantity'   => 'integer',
        'unit_price' => 'float',
        'subtotal'   => 'float',
    ];

    protected static function booted(): void
    {
        static::creating(function (OrderItem $model) {
            if (empty($model->id)) {
                $model->id = (string) Str::uuid();
            }
        });
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function ticketPackage()
    {
        return $this->belongsTo(TicketPackage::class, 'ticket_package_id');
    }

    public function package()
    {
        return $this->belongsTo(TicketPackage::class, 'ticket_package_id');
    }
}
