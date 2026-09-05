<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class TicketPackage extends Model
{
    protected $keyType      = 'string';
    public    $incrementing = false;

    protected $fillable = [
        'destination_id', 'title', 'nationality_type', 'day_type',
        'price', 'max_per_order', 'description', 'is_active',
    ];

    protected $casts = [
        'price'       => 'float',
        'is_active'   => 'boolean',
    ];

    protected static function booted(): void
    {
        static::creating(function (TicketPackage $model) {
            if (empty($model->id)) {
                $model->id = (string) Str::uuid();
            }
        });
    }

    public function destination()
    {
        return $this->belongsTo(Destination::class);
    }

    public function orders()
    {
        return $this->hasMany(Order::class, 'package_id');
    }
}
