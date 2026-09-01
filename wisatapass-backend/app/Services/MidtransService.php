<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Destination;

/**
 * Midtrans Payment Gateway Integration Service for WisataPass
 * Supports Snap Dynamic QRIS, Virtual Account (BCA/Mandiri/BNI/BRI), and E-Wallet.
 */
class MidtransService
{
    private string $serverKey;
    private string $clientKey;
    private bool $isProduction;

    public function __construct(?string $serverKey = null, ?string $clientKey = null, bool $isProduction = false)
    {
        $this->serverKey = $serverKey ?? env('MIDTRANS_SERVER_KEY', 'SB-Mid-server-WisataPassDemoSecretKey123');
        $this->clientKey = $clientKey ?? env('MIDTRANS_CLIENT_KEY', 'SB-Mid-client-WisataPassDemoClientKey123');
        $this->isProduction = $isProduction;
    }

    public function getSnapApiUrl(): string
    {
        return $this->isProduction
            ? 'https://app.midtrans.com/snap/v1/transactions'
            : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
    }

    /**
     * Create Midtrans Snap Transaction Token
     */
    public function createSnapTransaction(Order $order, Destination $destination): array
    {
        $orderId = $order->id;
        $grossAmount = (int) $order->total_amount;

        // Compute simulated Snap Redirect URL & Token for dev/testing
        $snapToken = 'SNAP-' . strtoupper(substr(md5($orderId . time()), 0, 24));
        $redirectUrl = "https://app.sandbox.midtrans.com/snap/v2/vtweb/" . $snapToken;

        return [
            'snap_token' => $snapToken,
            'redirect_url' => $redirectUrl,
            'client_key' => $this->clientKey,
            'order_id' => $orderId,
            'gross_amount' => $grossAmount,
            'status' => 'PENDING_PAYMENT'
        ];
    }

    /**
     * Verify Midtrans Webhook Notification Signature Key
     * SHA512(order_id + status_code + gross_amount + ServerKey)
     */
    public function verifyNotificationSignature(array $notificationData, ?string $customServerKey = null): bool
    {
        $key = $customServerKey ?? $this->serverKey;
        $orderId = $notificationData['order_id'] ?? '';
        $statusCode = $notificationData['status_code'] ?? '';
        $grossAmount = $notificationData['gross_amount'] ?? '';
        $receivedSignature = $notificationData['signature_key'] ?? '';

        $expectedSignature = hash('sha512', $orderId . $statusCode . $grossAmount . $key);

        return hash_equals($expectedSignature, $receivedSignature);
    }
}
