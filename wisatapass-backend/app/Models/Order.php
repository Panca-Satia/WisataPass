<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Order extends Model
{
    protected $keyType      = 'string';
    public    $incrementing = false;

    protected $fillable = [
        'invoice_number', 'user_id', 'destination_id', 'package_id',
        'visitor_name', 'visitor_email', 'visitor_phone',
        'visit_date', 'quantity', 'unit_price',
        'subtotal', 'platform_fee', 'partner_share', 'total_amount',
        'payment_status', 'midtrans_transaction_id', 'midtrans_snap_token',
        'payment_type', 'paid_at',
    ];

    protected $casts = [
        'visit_date'   => 'date',
        'paid_at'      => 'datetime',
        'unit_price'   => 'float',
        'subtotal'     => 'float',
        'platform_fee' => 'float',
        'partner_share'=> 'float',
        'total_amount' => 'float',
    ];

    protected static function booted(): void
    {
        static::creating(function (Order $model) {
            if (empty($model->id)) {
                $model->id = (string) Str::uuid();
            }
            if (empty($model->invoice_number)) {
                $year = date('Y');
                $lastOrder = static::whereYear('created_at', $year)->orderBy('created_at', 'desc')->first();
                $nextNum = 1;
                if ($lastOrder && preg_match('/INV-\d{4}-(\d+)/', $lastOrder->invoice_number, $matches)) {
                    $nextNum = (int)$matches[1] + 1;
                }
                $model->invoice_number = sprintf('INV-%s-%06d', $year, $nextNum);
            }
        });
    }

    // Relations
    public function customer()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function destination()
    {
        return $this->belongsTo(Destination::class);
    }

    public function package()
    {
        return $this->belongsTo(TicketPackage::class, 'package_id');
    }

    public function tickets()
    {
        return $this->hasMany(Ticket::class);
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }

    public function orderItems()
    {
        return $this->hasMany(OrderItem::class);
    }

    // Helper: hitung komisi berdasarkan PLATFORM_FEE_PERCENTAGE (default 5%)
    public static function calculateFees(float $subtotal): array
    {
        $percentage = (float) config('wisatapass.platform_fee_percentage', 5);
        $platformFee  = round($subtotal * ($percentage / 100), 2);
        $partnerShare = round($subtotal - $platformFee, 2);
        return [
            'platform_fee'  => $platformFee,
            'partner_share' => $partnerShare,
            'total_amount'  => $subtotal,
        ];
    }
}
