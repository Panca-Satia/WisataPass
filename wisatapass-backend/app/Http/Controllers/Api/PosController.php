<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Ticket;
use App\Models\QuotaSlot;
use App\Models\Destination;
use App\Services\QuotaEngineService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class PosController extends Controller
{
    /**
     * POS Kasir Loket Walk-in Ticket Checkout
     */
    public function checkout(Request $request): JsonResponse
    {
        $request->validate([
            'destination_id' => 'required|exists:destinations,id',
            'package_id' => 'required|exists:ticket_packages,id',
            'slot_id' => 'required|exists:quota_slots,id',
            'visitor_name' => 'nullable|string|max:100',
            'visitor_email' => 'nullable|email|max:100',
            'total_amount' => 'required|numeric'
        ]);

        $visitorName = $request->input('visitor_name', 'Pengunjung Walk-in Loket');
        $visitorEmail = $request->input('visitor_email', 'pos-cashier@wisatapass.id');
        $slot = QuotaSlot::lockForUpdate()->find($request->input('slot_id'));

        // Reserve Quota
        if (!QuotaEngineService::checkSlotAvailability($slot, 1)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Quota slot unavailable'
            ], 422);
        }

        QuotaEngineService::reserveQuota($slot, 1);

        $dest = Destination::find($request->input('destination_id'));

        // Create POS cash order
        $order = Order::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $dest->tenant_id,
            'destination_id' => $dest->id,
            'package_id' => $request->input('package_id'),
            'slot_id' => $slot->id,
            'visitor_name' => $visitorName,
            'visitor_email' => $visitorEmail,
            'visitor_phone' => '081234567890',
            'quantity' => 1,
            'total_amount' => $request->input('total_amount'),
            'payment_status' => 'PAID',
            'payment_type' => 'cash_pos'
        ]);

        $ticketCode = 'TKT-' . rand(100000, 999999);
        $seedSecret = bin2hex(random_bytes(32));

        $ticket = Ticket::create([
            'id' => (string) Str::uuid(),
            'order_id' => $order->id,
            'destination_id' => $dest->id,
            'ticket_code' => $ticketCode,
            'qr_seed_secret' => $seedSecret,
            'visitor_name' => $visitorName,
            'status' => 'ISSUED',
            'valid_date' => $slot->slot_date
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Tiket Loket Kasir Berhasil Diterbitkan & Struk Thermal Siap Dicetak',
            'data' => [
                'order' => $order,
                'ticket' => $ticket,
                'pos_receipt_qr' => "{$ticketCode}:{$seedSecret}"
            ]
        ]);
    }
}
