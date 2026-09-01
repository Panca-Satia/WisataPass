<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use App\Models\TicketPackage;
use App\Models\QuotaSlot;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class AdminDestinationController extends Controller
{
    /**
     * Helper to verify if user has authority over target destination
     */
    private function checkTenantAuthority($user, Destination $destination): bool
    {
        if ($user->role === 'SUPERADMIN') {
            return true;
        }
        return $destination->tenant_id === $user->tenant_id;
    }

    // --- DESTINATION CRUD ---

    public function storeDestination(Request $request): JsonResponse
    {
        $user = $request->user();

        $request->validate([
            'name' => 'required|string|max:100',
            'province' => 'required|string|max:50',
            'city' => 'required|string|max:50',
            'category' => 'required|string|max:50',
            'description' => 'nullable|string',
            'operating_hours' => 'required|string|max:100',
            'image_url' => 'nullable|url',
        ]);

        $tenantId = $user->role === 'SUPERADMIN' 
            ? $request->input('tenant_id', $user->tenant_id) 
            : $user->tenant_id;

        if (!$tenantId) {
            return response()->json(['status' => 'error', 'message' => 'Tenant ID tidak ditemukan'], 422);
        }

        $dest = Destination::create([
            'id' => 'dest-' . Str::slug($request->name) . '-' . rand(100, 999),
            'tenant_id' => $tenantId,
            'name' => $request->name,
            'province' => $request->province,
            'city' => $request->city,
            'category' => $request->category,
            'description' => $request->description,
            'operating_hours' => $request->operating_hours,
            'image_url' => $request->image_url ?? 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80',
            'rating' => 5.0,
            'reviews_count' => 0
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Destinasi wisata berhasil ditambahkan',
            'data' => $dest
        ], 201);
    }

    public function updateDestination(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $dest = Destination::find($id);

        if (!$dest) {
            return response()->json(['status' => 'error', 'message' => 'Destinasi tidak ditemukan'], 404);
        }

        if (!$this->checkTenantAuthority($user, $dest)) {
            return response()->json(['status' => 'error', 'message' => 'Akses ditolak untuk tenant ini'], 403);
        }

        $dest->update($request->only([
            'name', 'province', 'city', 'category', 'description', 'operating_hours', 'image_url'
        ]));

        return response()->json([
            'status' => 'success',
            'message' => 'Data destinasi berhasil diperbarui',
            'data' => $dest
        ]);
    }

    public function destroyDestination(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $dest = Destination::find($id);

        if (!$dest) {
            return response()->json(['status' => 'error', 'message' => 'Destinasi tidak ditemukan'], 404);
        }

        if (!$this->checkTenantAuthority($user, $dest)) {
            return response()->json(['status' => 'error', 'message' => 'Akses ditolak untuk tenant ini'], 403);
        }

        $dest->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Destinasi wisata berhasil dihapus'
        ]);
    }

    // --- TICKET PACKAGE CRUD ---

    public function storePackage(Request $request, string $destinationId): JsonResponse
    {
        $user = $request->user();
        $dest = Destination::find($destinationId);

        if (!$dest) {
            return response()->json(['status' => 'error', 'message' => 'Destinasi tidak ditemukan'], 404);
        }

        if (!$this->checkTenantAuthority($user, $dest)) {
            return response()->json(['status' => 'error', 'message' => 'Akses ditolak untuk tenant ini'], 403);
        }

        $request->validate([
            'title' => 'required|string|max:100',
            'nationality_type' => 'required|in:WNI,WNA',
            'day_type' => 'required|in:REGULAR,WEEKEND,HIGH_SEASON',
            'price' => 'required|numeric|min:0',
            'validity_description' => 'nullable|string',
        ]);

        $package = TicketPackage::create([
            'id' => 'pkg-' . Str::slug($request->title) . '-' . rand(100, 999),
            'destination_id' => $dest->id,
            'title' => $request->title,
            'nationality_type' => $request->nationality_type,
            'day_type' => $request->day_type,
            'price' => $request->price,
            'validity_description' => $request->validity_description ?? '1 Hari'
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Paket tiket berhasil ditambahkan',
            'data' => $package
        ], 201);
    }

    // --- QUOTA SLOT CRUD ---

    public function storeSlot(Request $request, string $packageId): JsonResponse
    {
        $user = $request->user();
        $package = TicketPackage::with('destination')->find($packageId);

        if (!$package) {
            return response()->json(['status' => 'error', 'message' => 'Paket tiket tidak ditemukan'], 404);
        }

        if (!$this->checkTenantAuthority($user, $package->destination)) {
            return response()->json(['status' => 'error', 'message' => 'Akses ditolak untuk tenant ini'], 403);
        }

        $request->validate([
            'slot_date' => 'required|date',
            'start_time' => 'required|string',
            'end_time' => 'required|string',
            'total_quota' => 'required|integer|min:1',
        ]);

        $slot = QuotaSlot::create([
            'id' => 'slot-' . rand(1000, 9999),
            'ticket_package_id' => $package->id,
            'slot_date' => $request->slot_date,
            'start_time' => $request->start_time,
            'end_time' => $request->end_time,
            'total_quota' => $request->total_quota,
            'booked_quota' => 0
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Sesi kuota tiket berhasil ditambahkan',
            'data' => $slot
        ], 201);
    }
}
