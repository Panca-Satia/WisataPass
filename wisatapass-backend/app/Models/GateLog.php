<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class GateLog extends Model
{
    protected $keyType      = 'string';
    public    $incrementing = false;

    protected $fillable = [
        'ticket_code', 'destination_id', 'gate_officer_id',
        'scan_timestamp', 'validation_status', 'rejection_reason', 'is_offline_sync',
    ];

    protected $casts = [
        'scan_timestamp'  => 'datetime',
        'is_offline_sync' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(function (GateLog $model) {
            if (empty($model->id)) {
                $model->id = (string) Str::uuid();
            }
        });
    }

    public function ticket()
    {
        return $this->belongsTo(Ticket::class, 'ticket_code', 'ticket_code');
    }

    public function destination()
    {
        return $this->belongsTo(Destination::class);
    }

    public function officer()
    {
        return $this->belongsTo(User::class, 'gate_officer_id');
    }
}
