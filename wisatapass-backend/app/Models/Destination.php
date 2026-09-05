<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Destination extends Model
{
    protected $keyType   = 'string';
    public    $incrementing = false;

    protected $fillable = [
        'name', 'slug', 'province', 'city', 'category',
        'description', 'address', 'operating_hours', 'maps_url',
        'image_url', 'facilities', 'rules', 'status', 'type',
        'rating', 'reviews_count', 'pengelola_id',
    ];

    protected $casts = [
        'facilities'  => 'array',
        'rules'       => 'array',
        'rating'      => 'float',
    ];

    protected static function booted(): void
    {
        static::creating(function (Destination $model) {
            if (empty($model->id)) {
                $model->id = (string) Str::uuid();
            }
            if (empty($model->slug)) {
                $model->slug = Str::slug($model->name) . '-' . Str::random(4);
            }
        });
    }

    // Scopes
    public function scopePartner($query)     { return $query->where('type', 'partner'); }
    public function scopeInformasi($query)   { return $query->where('type', 'informasi'); }
    public function scopeAktif($query)       { return $query->where('status', 'aktif'); }

    // Relations
    public function pengelola()
    {
        return $this->belongsTo(User::class, 'pengelola_id');
    }

    public function ticketPackages()
    {
        return $this->hasMany(TicketPackage::class);
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function tickets()
    {
        return $this->hasMany(Ticket::class);
    }

    public function gateLogs()
    {
        return $this->hasMany(GateLog::class);
    }

    public function changeRequests()
    {
        return $this->hasMany(ChangeRequest::class);
    }
}
