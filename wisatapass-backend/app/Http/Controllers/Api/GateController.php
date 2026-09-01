<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\GateLog;
use App\Models\Destination;
use App\Services\DynamicQrService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class GateController extends Controller
{
    /**
     * Offline gate sync: download active tickets & seeds for officer's destination.
     */
    public function sync(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Ticket::where('status', 'ISSUED');

        // Scope to officer's tenant destinations if not SUPERADMIN
        if ($user && $user->role !== 'SUPERADMIN' && $user->tenant_id) {
            $destIds = Destination::where('tenant_id', $user->tenant_id)->pluck('id');
            $query->whereIn('destination_id', $destIds);
        }

        $tickets = $query->get();

        $activeSeeds = $tickets->map(function ($t) {
            return [
                'ticket_code' => $t->ticket_code,
                'seed_secret' => $t->qr_seed_secret,
                'status' => $t->status,
                'destination_id' => $t->destination_id,
                'valid_date' => $t->valid_date
            ];
        });

        return response()->json([
            'status' => 'success',
            'sync_timestamp' => date('Y-m-d H:i:s'),
            'active_seeds' => $activeSeeds
        ]);
    }

    /**
     * Live 6-Layer QR Ticket Validation Engine for Mobile App.
     */
    public function validateQR(Request $request): JsonResponse
    {
        $request->validate([
            'qr_data' => 'required|string',
            'destination_id' => 'nullable|string'
        ]);

        $user = $request->user();
        $qrData = $request->input('qr_data');

        // Parse Payload Code & Hash
        $parts = explode(':', trim($qrData));
        if (count($parts) !== 2) {
            return response()->json([
                'status' => 'rejected',
                'reason' => 'FORMAT_INVALID',
                'message' => '❌ FORMAT QR CODE INVALID'
            ], 400);
        }

        $ticketCode = $parts[0];
        $receivedHash = $parts[1];

        // 1. Cek: Tiket ada?
        $ticket = Ticket::with(['destination', 'order.package'])->where('ticket_code', $ticketCode)->first();
        if (!$ticket) {
            return response()->json([
                'status' => 'rejected',
                'reason' => 'TICKET_NOT_FOUND',
                'message' => '❌ TIKET TIDAK DITEMUKAN'
            ], 404);
        }

        // 2. Cek: Tiket milik wisata tersebut?
        $officerTenantId = $user ? $user->tenant_id : null;
        if ($officerTenantId && $ticket->destination && $ticket->destination->tenant_id !== $officerTenantId && $user->role !== 'SUPERADMIN') {
            return response()->json([
                'status' => 'rejected',
                'reason' => 'WRONG_DESTINATION',
                'message' => '❌ TIKET TIDAK BERLAKU DI WISATA INI',
                'ticket_destination' => $ticket->destination->name
            ], 403);
        }

        // 3. Cek: QR Valid? (TOTP HMAC-SHA256 Verification)
        $isValidQR = DynamicQrService::verifyToken($ticketCode, $ticket->qr_seed_secret, $receivedHash);
        if (!$isValidQR) {
            GateLog::create([
                'id' => (string) Str::uuid(),
                'ticket_code' => $ticketCode,
                'scan_timestamp' => now(),
                'validation_status' => 'REJECTED_EXPIRED'
            ]);

            return response()->json([
                'status' => 'rejected',
                'reason' => 'DYNAMIC_QR_EXPIRED',
                'message' => '❌ DYNAMIC QR EXPIRED / SCREENSHOT INVALID'
            ], 422);
        }

        // 4. Cek: Tanggal kunjungan sesuai?
        $today = date('Y-m-d');
        if ($ticket->valid_date !== $today) {
            return response()->json([
                'status' => 'rejected',
                'reason' => 'INVALID_DATE',
                'message' => "❌ TIKET TIDAK BERLAKU UNTUK HARI INI (Berlaku: {$ticket->valid_date})"
            ], 422);
        }

        // 5. Cek: Tiket belum digunakan?
        if ($ticket->status === 'CHECKED_IN') {
            return response()->json([
                'status' => 'rejected',
                'reason' => 'ALREADY_USED',
                'message' => '❌ TIKET SUDAH DIGUNAKAN',
                'ticket_code' => $ticketCode
            ], 409);
        }

        // 6. Cek: Pembayaran sudah berhasil?
        if (!$ticket->order || $ticket->order->payment_status !== 'PAID') {
            return response()->json([
                'status' => 'rejected',
                'reason' => 'UNPAID',
                'message' => '❌ TIKET BELUM DIBAYAR'
            ], 402);
        }

        // ALL 6 CHECKS PASSED -> Check-in Successful!
        $ticket->status = 'CHECKED_IN';
        $ticket->save();

        GateLog::create([
            'id' => (string) Str::uuid(),
            'ticket_code' => $ticketCode,
            'attraction_id' => null,
            'gate_officer_user_id' => $user ? $user->id : null,
            'scan_timestamp' => now(),
            'validation_status' => 'ACCEPTED'
        ]);

        return response()->json([
            'status' => 'accepted',
            'message' => '✅ TIKET VALID',
            'data' => [
                'ticket_code' => $ticketCode,
                'visitor_name' => $ticket->visitor_name,
                'destination_name' => $ticket->destination ? $ticket->destination->name : 'N/A',
                'package_title' => $ticket->order && $ticket->order->package ? $ticket->order->package->title : 'N/A',
                'valid_date' => $ticket->valid_date,
                'quantity' => $ticket->order ? $ticket->order->quantity : 1,
                'status' => 'CHECK-IN BERHASIL'
            ]
        ]);
    }

    /**
     * Get checked-in history logs for officer's destination.
     */
    public function history(Request $request): JsonResponse
    {
        $logs = GateLog::with('ticket')->orderByDesc('scan_timestamp')->take(50)->get();

        return response()->json([
            'status' => 'success',
            'data' => $logs
        ]);
    }
}
