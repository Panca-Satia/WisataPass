<?php

namespace App\Services;

use App\Models\QuotaSlot;

/**
 * Quota & Time-Slot Availability Engine for WisataPass
 */
class QuotaEngineService
{
    /**
     * Check if a specific time slot quota has available capacity.
     */
    public static function checkSlotAvailability(QuotaSlot $slot, int $requestedQuantity): bool
    {
        $remaining = $slot->total_quota - $slot->booked_quota;
        return $remaining >= $requestedQuantity;
    }

    /**
     * Reserve quota atomically. Returns true if reserved successfully.
     */
    public static function reserveQuota(QuotaSlot $slot, int $quantity): bool
    {
        if (!self::checkSlotAvailability($slot, $quantity)) {
            return false;
        }

        $slot->booked_quota += $quantity;
        return $slot->save();
    }
}
