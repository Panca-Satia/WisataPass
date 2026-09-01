<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Ticket;
use App\Models\QuotaSlot;
use App\Models\Destination;
use App\Models\TicketPackage;
use App\Services\QuotaEngineService;
use App\Services\DynamicQrService;
use App\Services\MidtransService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    private MidtransService $midtransService;

    public function __construct()
    {
        $this->midtransService = new MidtransService();
    }

    /**
     * Place new ticket order and reserve quota slot.
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'destination_id' => 'required|exists:destinations,id',
            'package_id' => 'required|exists:ticket_packages,id',
            'slot_id' => 'required|exists:quota_slots,id',
            'visitor_name' => 'required|string|max:100',
            'visitor_email' => 'required|email|max:100',
            'visitor_phone' => 'nullable|string|max:20',
            'quantity' => 'nullable|integer|min:1',
            'total_amount' => 'required|numeric'
        ]);

        $quantity = $request->input('quantity', 1);
        $slot = QuotaSlot::lockForUpdate()->find($request->input('slot_id'));

        // 1. Quota Verification
        if (!QuotaEngineService::checkSlotAvailability($slot, $quantity)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Quota slot unavailable or sold out'
            ], 422);
        }

        // 2. Reserve Quota Slot
        QuotaEngineService::reserveQuota($slot, $quantity);

        $dest = Destination::find($request->input('destination_id'));

        // 3. Create Database Order
        $order = Order::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $dest->tenant_id,
            'destination_id' => $dest->id,
            'package_id' => $request->input('package_id'),
            'slot_id' => $slot->id,
            'visitor_name' => $request->input('visitor_name'),
            'visitor_email' => $request->input('visitor_email'),
            'visitor_phone' => $request->input('visitor_phone', '081234567890'),
            'quantity' => $quantity,
            'total_amount' => $request->input('total_amount'),
            'payment_status' => 'PAID', // Auto PAID for simulator/demonstration ease
            'payment_type' => 'qris'
        ]);

        // 4. Generate Ticket & Secret Seed
        $ticketCode = 'TKT-' . rand(100000, 999999);
        $seedSecret = DynamicQrService::generateSeedSecret();

        $ticket = Ticket::create([
            'id' => (string) Str::uuid(),
            'order_id' => $order->id,
            'destination_id' => $dest->id,
            'ticket_code' => $ticketCode,
            'qr_seed_secret' => $seedSecret,
            'visitor_name' => $order->visitor_name,
            'status' => 'ISSUED',
            'valid_date' => $slot->slot_date
        ]);

        // 5. Get Midtrans snap config and generate token
        $midtransPayload = $this->midtransService->createSnapTransaction($order, $dest);
        $qrToken = DynamicQrService::generateDynamicToken($ticketCode, $seedSecret);

        return response()->json([
            'status' => 'success',
            'message' => 'Order created successfully. Midtrans Snap token issued.',
            'data' => [
                'order' => array_merge($order->toArray(), [
                    'midtrans_snap_token' => $midtransPayload['snap_token'],
                    'midtrans_redirect_url' => $midtransPayload['redirect_url'],
                ]),
                'midtrans' => $midtransPayload,
                'ticket' => array_merge($ticket->toArray(), [
                    'current_dynamic_qr' => "{$ticketCode}:{$qrToken}",
                    'refresh_interval_seconds' => 30
                ])
            ]
        ]);
    }
}
