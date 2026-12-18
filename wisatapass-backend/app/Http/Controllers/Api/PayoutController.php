<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payout;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class PayoutController extends Controller
{
    /**
     * GET /api/v1/admin/payouts
     * Admin: lihat daftar seluruh payout/settlement
     */
    public function adminIndex(Request $request)
    {
        $payouts = Payout::with(['user:id,name,email,phone', 'destination:id,name'])
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->when($request->user_id, fn($q) => $q->where('user_id', $request->user_id))
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return response()->json($payouts);
    }

    /**
     * POST /api/v1/admin/payouts
     * Admin: buat pencatatan payout baru untuk partner
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'user_id'        => 'required|exists:users,id',
            'destination_id' => 'nullable|uuid|exists:destinations,id',
            'amount'         => 'required|numeric|min:1000',
            'notes'          => 'nullable|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $user = User::findOrFail($request->user_id);
        if ($user->role !== 'PENGELOLA') {
            return response()->json(['message' => 'User harus memiliki role PENGELOLA.'], 422);
        }

        $payout = Payout::create([
            'user_id'        => $request->user_id,
            'destination_id' => $request->destination_id,
            'amount'         => $request->amount,
            'status'         => 'pending',
            'notes'          => $request->notes,
        ]);

        return response()->json([
            'message' => 'Pencatatan settlement/payout berhasil dibuat.',
            'payout'  => $payout,
        ], 201);
    }

    /**
     * PUT /api/v1/admin/payouts/{id}/status
     * Admin: update status payout (pending -> processing -> paid/failed)
     */
    public function updateStatus(Request $request, string $id)
    {
        $validator = Validator::make($request->all(), [
            'status' => 'required|in:pending,processing,paid,failed',
            'notes'  => 'nullable|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $payout = Payout::findOrFail($id);

        $updateData = ['status' => $request->status];
        if ($request->notes) {
            $updateData['notes'] = $request->notes;
        }

        if ($request->status === 'processing' && !$payout->processed_at) {
            $updateData['processed_at'] = now();
        }

        if ($request->status === 'paid' && !$payout->paid_at) {
            $updateData['paid_at'] = now();
            if (!$payout->processed_at) {
                $updateData['processed_at'] = now();
            }
        }

        $payout->update($updateData);

        return response()->json([
            'message' => "Status payout berhasil diperbarui menjadi {$request->status}.",
            'payout'  => $payout,
        ]);
    }

    /**
     * GET /api/v1/pengelola/payouts
     * Pengelola: lihat status settlement/payout sendiri
     */
    public function pengelolaIndex(Request $request)
    {
        $payouts = Payout::with(['destination:id,name'])
            ->where('user_id', $request->user()->id)
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return response()->json($payouts);
    }

    /**
     * GET /api/v1/admin/pengelola-list
     * Admin: dapatkan daftar semua pengelola untuk dropdown payout
     */
    public function pengelolaList(Request $request)
    {
        $pengelola = User::where('role', 'PENGELOLA')
            ->select('id', 'name', 'email', 'phone')
            ->orderBy('name')
            ->get();

        return response()->json(['data' => $pengelola]);
    }
}
