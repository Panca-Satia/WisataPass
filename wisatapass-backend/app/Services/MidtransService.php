<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Destination;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Midtrans Payment Gateway Integration Service for WisataPass
 * Supports Snap Dynamic QRIS, Virtual Account (BCA/Mandiri/BNI/BRI), and E-Wallet.
 */
class MidtransService
{
    private string $serverKey;
    private string $clientKey;
    private bool $isProduction;

    public function __construct(?string $serverKey = null, ?string $clientKey = null, ?bool $isProduction = null)
    {
        $this->serverKey = $serverKey ?? config('services.midtrans.server_key', env('MIDTRANS_SERVER_KEY', ''));
        $this->clientKey = $clientKey ?? config('services.midtrans.client_key', env('MIDTRANS_CLIENT_KEY', ''));
        $this->isProduction = $isProduction ?? config('services.midtrans.is_production', false);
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
        // Midtrans requires order_id to be max 50 characters:
        $orderId = ($order->invoice_number ? str_replace(' ', '', $order->invoice_number) : 'WP-' . rand(1000, 9999)) . '-' . substr(time(), -6);
        $grossAmount = (int) $order->total_amount;

        $cleanName = trim(preg_replace('/[^a-zA-Z0-9\s]/', ' ', $order->visitor_name ?? 'Pengunjung'));
        if (empty($cleanName)) {
            $cleanName = 'Pengunjung WisataPass';
        }

        $payload = [
            'transaction_details' => [
                'order_id'     => $orderId,
                'gross_amount' => $grossAmount,
            ],
            'customer_details' => [
                'first_name' => mb_substr($cleanName, 0, 50),
                'email'      => $order->visitor_email ?? 'customer@wisatapass.id',
                'phone'      => $order->visitor_phone ?? '081234567890',
            ],
            'item_details' => [
                [
                    'id'       => 'DEST-' . substr(str_replace('-', '', $destination->id), 0, 20),
                    'price'    => $grossAmount,
                    'quantity' => 1,
                    'name'     => mb_substr('Tiket ' . ($destination->name ?? $destination->title ?? 'Wisata'), 0, 50),
                ]
            ]
        ];

        try {
            $snapUrl = $this->getSnapApiUrl();
            $authHeader = 'Basic ' . base64_encode($this->serverKey . ':');

            $response = Http::withHeaders([
                'Content-Type'  => 'application/json',
                'Accept'        => 'application/json',
                'Authorization' => $authHeader,
            ])->post($snapUrl, $payload);

            if ($response->successful()) {
                $data = $response->json();
                if (isset($data['token'])) {
                    // Update token to order record
                    $order->update([
                        'midtrans_snap_token' => $data['token'],
                        'midtrans_transaction_id' => $orderId,
                    ]);

                    return [
                        'snap_token'   => $data['token'],
                        'redirect_url' => $data['redirect_url'] ?? '',
                        'client_key'   => $this->clientKey,
                        'order_id'     => $orderId,
                        'gross_amount' => $grossAmount,
                        'status'       => 'SUCCESS'
                    ];
                }
            } else {
                Log::error('Midtrans API Failed: ' . $response->body());
            }
        } catch (\Exception $e) {
            Log::error('Midtrans Snap Error: ' . $e->getMessage());
        }

        // Fallback simulation snap token
        $fallbackToken = 'SNAP-' . strtoupper(substr(md5($orderId . time()), 0, 24));
        return [
            'snap_token'   => $fallbackToken,
            'redirect_url' => 'https://app.sandbox.midtrans.com/snap/v2/vtweb/' . $fallbackToken,
            'client_key'   => $this->clientKey,
            'order_id'     => $orderId,
            'gross_amount' => $grossAmount,
            'status'       => 'FALLBACK'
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
