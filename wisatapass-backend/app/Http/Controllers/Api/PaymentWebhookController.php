<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Ticket;
use App\Models\QuotaSlot;
use App\Services\MidtransService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class PaymentWebhookController extends Controller
{
    private MidtransService $midtransService;

    public function __construct()
    {
        $this->midtransService = new MidtransService();
    }

    /**
     * Handle incoming Midtrans HTTP Notification Webhook.
     */
    public function handleNotification(Request $request): JsonResponse
    {
        $data = $request->all();

        // 1. Verify Midtrans Signature Key
        $orderId = $data['order_id'] ?? null;
        $transactionStatus = $data['transaction_status'] ?? null;
        $fraudStatus = $data['fraud_status'] ?? null;

        if (!$orderId) {
            return response()->json(['status' => 'error', 'message' => 'Invalid notification payload'], 400);
        }

        $order = Order::find($orderId);
        if (!$order) {
            return response()->json(['status' => 'error', 'message' => 'Order not found'], 404);
        }

        // Verify SHA-512 Signature
        $isValidSignature = $this->midtransService->verifyNotificationSignature($data);
        if (!$isValidSignature) {
            Log::warning("Midtrans Webhook Signature Verification Failed for Order: {$orderId}");
            return response()->json(['status' => 'error', 'message' => 'Invalid signature key'], 403);
        }

        // 2. Process Transaction Status
        if ($transactionStatus === 'settlement' || ($transactionStatus === 'capture' && $fraudStatus === 'accept')) {
            // Payment Success
            $order->update([
                'payment_status' => 'PAID',
                'midtrans_transaction_id' => $data['transaction_id'] ?? null,
                'payment_type' => $data['payment_type'] ?? $order->payment_type,
            ]);

            // Update Ticket Status to ISSUED
            Ticket::where('order_id', $order->id)->update(['status' => 'ISSUED']);

            Log::info("Payment Settled for Order: {$orderId}");

        } elseif (in_array($transactionStatus, ['expire', 'cancel', 'deny'], true)) {
            // Payment Expired / Failed -> Release Quota Slot
            $oldStatus = $order->payment_status;

            $order->update(['payment_status' => strtoupper($transactionStatus)]);
            Ticket::where('order_id', $order->id)->update(['status' => 'CANCELLED']);

            // Auto-Release Reserved Quota Slot
            if ($oldStatus !== 'CANCELLED' && $oldStatus !== 'EXPIRED' && $order->slot_id) {
                $slot = QuotaSlot::find($order->slot_id);
                if ($slot && $slot->booked_quota >= $order->quantity) {
                    $slot->decrement('booked_quota', $order->quantity);
                    Log::info("Quota slot {$slot->id} released by {$order->quantity} due to {$transactionStatus} order {$orderId}");
                }
            }
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Webhook notification processed successfully',
            'order_id' => $orderId,
            'payment_status' => $order->payment_status
        ]);
    }
}
