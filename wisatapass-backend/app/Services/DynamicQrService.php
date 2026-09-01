<?php

namespace App\Services;

/**
 * Dynamic QR Code Service for WisataPass
 * 
 * Implements TOTP / HMAC-SHA256 Time-Based Dynamic Token Generation
 * for Anti-Screenshot & Offline Gate Access Control.
 */
class DynamicQrService
{
    private const TIME_STEP_SECONDS = 30;

    /**
     * Generate a unique 256-bit random secret seed for a ticket.
     */
    public static function generateSeedSecret(): string
    {
        return bin2hex(random_bytes(32)); // 64 hex chars
    }

    /**
     * Compute current time window index.
     */
    public static function getTimeWindow(?int $timestamp = null): int
    {
        $time = $timestamp ?? time();
        return (int) floor($time / self::TIME_STEP_SECONDS);
    }

    /**
     * Compute Dynamic QR Token for a specific ticket code and time window.
     */
    public static function generateDynamicToken(string $ticketCode, string $seedSecret, ?int $timestamp = null): string
    {
        $window = self::getTimeWindow($timestamp);
        $payload = "{$ticketCode}:{$window}";
        return hash_hmac('sha256', $payload, $seedSecret);
    }

    /**
     * Verify a received QR token with time-drift tolerance window (±1 period).
     */
    public static function verifyToken(string $ticketCode, string $seedSecret, string $receivedHash, ?int $timestamp = null): bool
    {
        $currentWindow = self::getTimeWindow($timestamp);

        // Check window T-1, T0, T+1 (Tolerance ±30 seconds)
        foreach ([-1, 0, 1] as $offset) {
            $window = $currentWindow + $offset;
            $payload = "{$ticketCode}:{$window}";
            $computedHash = hash_hmac('sha256', $payload, $seedSecret);

            if (hash_equals($computedHash, $receivedHash)) {
                return true;
            }
        }

        return false;
    }
}
