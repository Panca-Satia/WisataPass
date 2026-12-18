<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'phone',
        'avatar_url',
        'google_id',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password'          => 'hashed',
        ];
    }

    // Helpers role
    public function isSuperAdmin(): bool   { return $this->role === 'SUPERADMIN'; }
    public function isPengelola(): bool    { return $this->role === 'PENGELOLA'; }
    public function isCustomer(): bool     { return $this->role === 'CUSTOMER'; }

    // Relations
    public function managedDestinations()
    {
        return $this->hasMany(Destination::class, 'pengelola_id');
    }

    public function partnerApplications()
    {
        return $this->hasMany(PartnerApplication::class, 'user_id');
    }

    public function orders()
    {
        return $this->hasMany(Order::class, 'user_id');
    }
}
