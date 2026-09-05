<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class PartnerApplication extends Model
{
    protected $keyType      = 'string';
    public    $incrementing = false;

    protected $fillable = [
        'user_id', 'business_name', 'business_address',
        'destination_name', 'destination_province', 'destination_city',
        'destination_category', 'destination_description',
        'website_url', 'social_media',
        'contact_name', 'contact_email', 'contact_phone',
        'status', 'admin_notes', 'reviewed_by', 'reviewed_at', 'destination_id',
    ];

    protected $casts = [
        'reviewed_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::creating(function (PartnerApplication $model) {
            if (empty($model->id)) {
                $model->id = (string) Str::uuid();
            }
        });
    }

    public function applicant()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function destination()
    {
        return $this->belongsTo(Destination::class, 'destination_id');
    }
}
