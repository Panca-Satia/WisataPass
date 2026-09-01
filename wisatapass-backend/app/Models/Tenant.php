<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Tenant extends Model
{
    use HasUuids;

    protected $fillable = [
        'name',
        'subdomain',
        'custom_domain',
        'midtrans_server_key',
        'midtrans_client_key',
        'midtrans_merchant_id',
        'theme_color'
    ];

    public function destinations(): HasMany
    {
        return $this->hasMany(Destination::class);
    }
}
