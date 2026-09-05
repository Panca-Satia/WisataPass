<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\GateLog;
use App\Models\Destination;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class GateController extends Controller
{
    /**
     * GET /api/v1/pengelola/gate/sync
     * Offline gate sync: download tiket aktif untuk destinasi pengelola
     */
    public function sync(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Ticket::where('status', 'ISSUED')
            ->whereDate('valid_date', '>=', now()->toDateString());

        // Scope ke destinasi milik pengelola ini
        if ($user && $user->role === 'PENGELOLA') {
            $destIds = Destination::where('pengelola_id', $user->id)->pluck('id');
            $query->whereIn('destination_id', $destIds);
        }

        $tickets = $query->get();

        $activeSeeds = $tickets->map(fn($t) => [
            'ticket_code'    => $t->ticket_code,
            'seed_secret'    => $t->qr_seed_secret,
            'status'         => $t->status,
            'destination_id' => $t->destination_id,
            'valid_date'     => $t->valid_date,
        ]);

        return response()->json([
            'status'         => 'success',
            'sync_timestamp' => now()->toDateTimeString(),
            'total'          => $tickets->count(),
            'active_seeds'   => $activeSeeds,
        ]);
    }

    /**
     * POST /api/v1/pengelola/gate/validate
     * Live 6-Layer QR Ticket Validation Engine untuk Mobile App
     *
     * QR Payload format (base64 JSON): { "tc": ticket_code, "ts": window, "sig": hmac_prefix }
     */
    public function validateQR(Request $request): JsonResponse
    {
        $request->validate([
            'qr_data'        => 'required|string',
            'destination_id' => 'nullable|uuid',
        ]);

        $user   = $request->user();
        $qrData = $request->input('qr_data');

        // === LAYER 1: Format validation ===
        $decoded = base64_decode($qrData, true);
        if (!$decoded) {
            return $this->reject('FORMAT_INVALID', '❌ FORMAT QR CODE TIDAK VALID', 400);
        }

        $payload = json_decode($decoded, true);
        if (!isset($payload['tc'], $payload['ts'], $payload['sig'])) {
            return $this->reject('FORMAT_INVALID', '❌ FORMAT QR CODE TIDAK VALID', 400);
        }

        $ticketCode = $payload['tc'];

        // === LAYER 2: Ticket existence ===
        $ticket = Ticket::with(['destination', 'order'])->where('ticket_code', $ticketCode)->first();
        if (!$ticket) {
            return $this->reject('TICKET_NOT_FOUND', '❌ TIKET TIDAK DITEMUKAN', 404);
        }

        // === LAYER 3: Destination ownership ===
        if ($user && $user->role === 'PENGELOLA') {
            $myDestIds = Destination::where('pengelola_id', $user->id)->pluck('id')->toArray();
            if (!in_array($ticket->destination_id, $myDestIds)) {
                return $this->reject('WRONG_DESTINATION', '❌ TIKET TIDAK BERLAKU DI WISATA INI', 403);
            }
        }

        // === LAYER 4: HMAC-SHA256 Signature Verification ===
        $window        = $payload['ts'];
        $currentWindow = floor(time() / 30);
        // Terima jika window masih dalam ±1 (30 detik toleransi)
        $isValidSig = false;
        for ($w = $currentWindow - 1; $w <= $currentWindow + 1; $w++) {
            $verifyPayload = $ticketCode . '|' . $w;
            $hmac          = hash_hmac('sha256', $verifyPayload, $ticket->qr_seed_secret);
            if (substr($hmac, 0, 16) === $payload['sig'] && $w == $window) {
                $isValidSig = true;
                break;
            }
        }

        if (!$isValidSig) {
            $this->logGate($ticketCode, $ticket->destination_id, $user?->id, 'REJECTED_QR_INVALID', 'QR expired or screenshot');
            return $this->reject('DYNAMIC_QR_EXPIRED', '❌ QR KODE EXPIRED / SCREENSHOT TIDAK VALID', 422);
        }

        // === LAYER 5: Date validation ===
        $today = now()->toDateString();
        if ((string) $ticket->valid_date !== $today) {
            return $this->reject('INVALID_DATE', "❌ TIKET TIDAK BERLAKU HARI INI (Berlaku: {$ticket->valid_date})", 422);
        }

        // === LAYER 6: Already used? ===
        if ($ticket->status === 'USED') {
            $this->logGate($ticketCode, $ticket->destination_id, $user?->id, 'REJECTED_ALREADY_USED', 'Tiket sudah digunakan');
            return $this->reject('ALREADY_USED', '❌ TIKET SUDAH DIGUNAKAN', 409);
        }

        // === LAYER 7: Payment confirmed? ===
        if (!$ticket->order || $ticket->order->payment_status !== 'PAID') {
            return $this->reject('UNPAID', '❌ TIKET BELUM DIBAYAR', 402);
        }

        // ALL LAYERS PASSED → Mark as USED
        $ticket->update(['status' => 'USED', 'used_at' => now()]);
        $this->logGate($ticketCode, $ticket->destination_id, $user?->id, 'ACCEPTED', null);

        return response()->json([
            'status'  => 'accepted',
            'message' => '✅ TIKET VALID — SILAKAN MASUK',
            'data'    => [
                'ticket_code'      => $ticketCode,
                'visitor_name'     => $ticket->visitor_name,
                'destination_name' => $ticket->destination?->name ?? 'N/A',
                'package_title'    => $ticket->order?->package?->title ?? 'N/A',
                'valid_date'       => $ticket->valid_date,
                'used_at'          => now()->toDateTimeString(),
            ],
        ]);
    }

    /**
     * GET /api/v1/pengelola/gate/logs
     * Pengelola: Lihat log scan di destinasinya
     */
    public function logs(Request $request): JsonResponse
    {
        $user    = $request->user();
        $destIds = Destination::where('pengelola_id', $user->id)->pluck('id');

        $logs = GateLog::with('ticket')
            ->whereIn('destination_id', $destIds)
            ->when($request->date, fn($q) => $q->whereDate('scan_timestamp', $request->date))
            ->orderByDesc('scan_timestamp')
            ->take(100)
            ->get();

        return response()->json(['status' => 'success', 'data' => $logs]);
    }

    // ==========================================
    // Private helpers
    // ==========================================

    private function reject(string $reason, string $message, int $status): JsonResponse
    {
        return response()->json(['status' => 'rejected', 'reason' => $reason, 'message' => $message], $status);
    }

    private function logGate(string $ticketCode, ?string $destId, ?int $officerId, string $validationStatus, ?string $reason): void
    {
        GateLog::create([
            'ticket_code'       => $ticketCode,
            'destination_id'    => $destId,
            'gate_officer_id'   => $officerId,
            'scan_timestamp'    => now(),
            'validation_status' => $validationStatus,
            'rejection_reason'  => $reason,
        ]);
    }
}
