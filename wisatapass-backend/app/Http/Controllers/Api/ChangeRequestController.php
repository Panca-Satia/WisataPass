<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ChangeRequest;
use App\Models\Destination;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ChangeRequestController extends Controller
{
    /**
     * GET /api/v1/pengelola/change-requests
     * Pengelola: lihat semua pengajuan perubahan milik sendiri
     */
    public function index(Request $request)
    {
        $requests = ChangeRequest::with(['destination'])
            ->where('requested_by', $request->user()->id)
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return response()->json($requests);
    }

    /**
     * POST /api/v1/pengelola/change-requests
     * Pengelola: ajukan perubahan data/harga
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'destination_id' => 'required|uuid|exists:destinations,id',
            'request_type'   => 'required|in:price_change,status_change,info_update',
            'field_name'     => 'nullable|string|max:80',
            'old_value'      => 'nullable|string',
            'new_value'      => 'required|string',
            'reason'         => 'required|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Pastikan destinasi milik pengelola ini
        $destination = Destination::where('id', $request->destination_id)
            ->where('pengelola_id', $request->user()->id)
            ->first();

        if (!$destination) {
            return response()->json(['message' => 'Destinasi tidak ditemukan atau bukan milik Anda.'], 403);
        }

        $changeRequest = ChangeRequest::create([
            'destination_id' => $request->destination_id,
            'requested_by'   => $request->user()->id,
            'request_type'   => $request->request_type,
            'field_name'     => $request->field_name,
            'old_value'      => $request->old_value,
            'new_value'      => $request->new_value,
            'reason'         => $request->reason,
            'status'         => 'pending',
        ]);

        return response()->json([
            'message' => 'Pengajuan perubahan berhasil dikirim. Menunggu persetujuan admin.',
            'data'    => $changeRequest,
        ], 201);
    }

    /**
     * GET /api/v1/admin/change-requests
     * Admin: lihat semua pengajuan perubahan
     */
    public function adminIndex(Request $request)
    {
        $requests = ChangeRequest::with(['destination', 'requester'])
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->orderByRaw("FIELD(status, 'pending', 'approved', 'rejected')")
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return response()->json($requests);
    }

    /**
     * POST /api/v1/admin/change-requests/{id}/approve
     * Admin: setujui pengajuan → terapkan perubahan ke data destinasi
     */
    public function approve(Request $request, string $id)
    {
        $changeRequest = ChangeRequest::findOrFail($id);

        if ($changeRequest->status !== 'pending') {
            return response()->json(['message' => 'Pengajuan ini sudah diproses.'], 409);
        }

        // Terapkan perubahan ke destinasi
        if ($changeRequest->field_name) {
            $changeRequest->destination->update([
                $changeRequest->field_name => $changeRequest->new_value,
            ]);
        }

        $changeRequest->update([
            'status'      => 'approved',
            'admin_notes' => $request->admin_notes,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        return response()->json(['message' => 'Perubahan disetujui dan telah diterapkan ke data destinasi.']);
    }

    /**
     * POST /api/v1/admin/change-requests/{id}/reject
     * Admin: tolak pengajuan
     */
    public function reject(Request $request, string $id)
    {
        $changeRequest = ChangeRequest::findOrFail($id);

        if ($changeRequest->status !== 'pending') {
            return response()->json(['message' => 'Pengajuan ini sudah diproses.'], 409);
        }

        $changeRequest->update([
            'status'      => 'rejected',
            'admin_notes' => $request->admin_notes ?? 'Tidak disetujui oleh admin.',
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        return response()->json(['message' => 'Pengajuan perubahan ditolak.']);
    }
}
