<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Order;
use App\Models\Ticket;
use App\Services\DynamicQrService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class CustomerController extends Controller
{
    /**
     * Customer Account Registration.
     */
    public function register(Request $request): JsonResponse
    {
        $request->validate([
            'name' => 'nullable|string|max:100',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:6',
        ]);

        $name = trim((string) $request->name);
        if (empty($name)) {
            $name = explode('@', $request->email)[0];
        }

        $user = User::create([
            'name' => $name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => 'CUSTOMER'
        ]);

        $token = $user->createToken('WisataPass-Customer', ['CUSTOMER'])->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Registrasi akun Customer berhasil',
            'data' => [
                'token' => $token,
                'token_type' => 'Bearer',
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                ]
            ]
        ], 201);
    }

    /**
     * Customer Order History.
     */
    public function myOrders(Request $request): JsonResponse
    {
        $user = $request->user();

        $orders = Order::with(['destination', 'package', 'tickets'])
            ->where('visitor_email', $user->email)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $orders
        ]);
    }

    /**
     * Customer E-Ticket Details with Dynamic QR Token.
     */
    public function showTicket(Request $request, string $code): JsonResponse
    {
        $ticket = Ticket::with(['destination', 'order.package'])->where('ticket_code', $code)->first();

        if (!$ticket) {
            return response()->json(['status' => 'error', 'message' => 'Tiket tidak ditemukan'], 404);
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

    /**
     * Cancel Ticket if eligible.
     */
    public function cancelTicket(Request $request, string $code): JsonResponse
    {
        $ticket = Ticket::where('ticket_code', $code)->first();

        if (!$ticket) {
            return response()->json(['status' => 'error', 'message' => 'Tiket tidak ditemukan'], 404);
        }

        if ($ticket->status === 'CHECKED_IN') {
            return response()->json(['status' => 'error', 'message' => 'Tiket yang sudah digunakan tidak dapat dibatalkan'], 422);
        }

        if ($ticket->status === 'CANCELLED') {
            return response()->json(['status' => 'error', 'message' => 'Tiket sudah dibatalkan sebelumnya'], 422);
        }

        $ticket->status = 'CANCELLED';
        $ticket->save();

        if ($ticket->order) {
            $ticket->order->payment_status = 'CANCELLED';
            $ticket->order->save();
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Tiket berhasil dibatalkan'
        ]);
    }

    /**
     * Customer Profile Details.
     */
    public function profile(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data'   => $request->user(),
        ]);
    }
}
