<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Ticket extends Model
{
    protected $keyType      = 'string';
    public    $incrementing = false;

    protected $fillable = [
        'order_id', 'destination_id', 'ticket_package_id', 'ticket_type_title',
        'ticket_code', 'qr_seed_secret', 'visitor_name', 'valid_date', 'status', 'used_at',
    ];

    protected $casts = [
        'valid_date' => 'date',
        'used_at'    => 'datetime',
    ];

    protected static function booted(): void
    {
        static::creating(function (Ticket $model) {
            if (empty($model->id)) {
                $model->id = (string) Str::uuid();
            }
            if (empty($model->ticket_code)) {
                $model->ticket_code = 'WISA-' . strtoupper(Str::random(4)) . '-' . strtoupper(Str::random(4));
            }
            if (empty($model->qr_seed_secret)) {
                $model->qr_seed_secret = Str::random(64);
            }
        });
    }

    // Generate TOTP-style dynamic QR payload (HMAC)
    public function generateQrPayload(): string
    {
        $window = floor(time() / 30); // 30-second window
        $payload = $this->ticket_code . '|' . $window;
        $hmac = hash_hmac('sha256', $payload, $this->qr_seed_secret);
        return base64_encode(json_encode([
            'tc'  => $this->ticket_code,
            'ts'  => $window,
            'sig' => substr($hmac, 0, 16),
        ]));
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function destination()
    {
        return $this->belongsTo(Destination::class);
    }

    public function package()
    {
        return $this->belongsTo(TicketPackage::class, 'ticket_package_id');
    }

    public function gateLogs()
    {
        return $this->hasMany(GateLog::class, 'ticket_code', 'ticket_code');
    }
}
