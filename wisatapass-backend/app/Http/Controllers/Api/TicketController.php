<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Services\DynamicQrService;
use Illuminate\Http\JsonResponse;

class TicketController extends Controller
{
    /**
     * Get ticket details and generate current Dynamic QR Token.
     */
    public function show(string $code): JsonResponse
    {
        $ticket = Ticket::where('ticket_code', $code)->first();

        if (!$ticket) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ticket code invalid'
            ], 404);
        }

        $qrToken = DynamicQrService::generateDynamicToken($ticket->ticket_code, $ticket->qr_seed_secret);

        return response()->json([
            'status' => 'success',
            'data' => array_merge($ticket->toArray(), [
                'current_dynamic_qr' => "{$ticket->ticket_code}:{$qrToken}",
                'time_window' => DynamicQrService::getTimeWindow(),
                'refresh_interval_seconds' => 30
            ])
        ]);
    }
}
