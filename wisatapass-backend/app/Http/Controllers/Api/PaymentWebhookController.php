<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Ticket;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class PaymentWebhookController extends Controller
{
    /**
     * Handle incoming Payment / Midtrans HTTP Notification Webhook & Simulation.
     */
    public function handleNotification(Request $request): JsonResponse
    {
        $data = $request->all();

        $orderId = $data['order_id'] ?? null;
        $transactionStatus = $data['transaction_status'] ?? 'settlement';

        if (!$orderId) {
            return response()->json(['status' => 'error', 'message' => 'Order ID is required'], 400);
        }

        $order = Order::find($orderId);
        if (!$order) {
            return response()->json(['status' => 'error', 'message' => 'Order not found'], 404);
        }

        // Process Transaction Status
        if (in_array($transactionStatus, ['settlement', 'capture', 'success', 'paid'], true)) {
            // Payment Success -> Update order to PAID
            $order->update([
                'payment_status'          => 'PAID',
                'midtrans_transaction_id' => $data['transaction_id'] ?? 'SIM-' . time(),
                'payment_type'            => $data['payment_type'] ?? 'qris',
                'paid_at'                 => now(),
            ]);

            // Ensure Ticket records exist: 1 Orang = 1 Tiket = 1 Dynamic QR Code
            $existingTicketsCount = Ticket::where('order_id', $order->id)->count();

            if ($existingTicketsCount === 0) {
                $orderItems = $order->orderItems()->with('ticketPackage')->get();

                if ($orderItems->count() > 0) {
                    $counter = 1;
                    foreach ($orderItems as $item) {
                        $packageTitle = $item->ticketPackage?->title ?? 'Tiket Masuk';
                        for ($i = 0; $i < $item->quantity; $i++) {
                            $suffix = " ({$packageTitle} #" . ($i + 1) . ")";
                            Ticket::create([
                                'order_id'          => $order->id,
                                'destination_id'    => $order->destination_id,
                                'ticket_package_id' => $item->ticket_package_id,
                                'ticket_type_title' => $packageTitle,
                                'visitor_name'      => $order->visitor_name . $suffix,
                                'valid_date'        => $order->visit_date,
                                'status'            => 'ISSUED',
                            ]);
                            $counter++;
                        }
                    }
                } else {
                    for ($i = 0; $i < $order->quantity; $i++) {
                        $suffix = $order->quantity > 1 ? ' #' . ($i + 1) : '';
                        Ticket::create([
                            'order_id'          => $order->id,
                            'destination_id'    => $order->destination_id,
                            'ticket_package_id' => $order->package_id,
                            'ticket_type_title' => $order->package?->title ?? 'Tiket Masuk',
                            'visitor_name'      => $order->visitor_name . $suffix,
                            'valid_date'        => $order->visit_date,
                            'status'            => 'ISSUED',
                        ]);
                    }
                }
            } else {
                Ticket::where('order_id', $order->id)->update(['status' => 'ISSUED']);
            }

            Log::info("Payment Settled & 1-Orang-1-Tiket-1-QR Generated for Order: {$orderId}");

        } elseif (in_array($transactionStatus, ['expire', 'cancel', 'deny', 'failed'], true)) {
            $order->update(['payment_status' => strtoupper($transactionStatus)]);
            Ticket::where('order_id', $order->id)->update(['status' => 'CANCELLED']);
            Log::info("Order Cancelled/Expired for Order: {$orderId}");
        }

        return response()->json([
            'status'         => 'success',
            'message'        => 'Notifikasi pembayaran berhasil diproses. E-Ticket QR Code telah diterbitkan.',
            'order_id'       => $orderId,
            'payment_status' => $order->payment_status,
            'tickets_count'  => Ticket::where('order_id', $order->id)->count(),
        ]);
    }
}
