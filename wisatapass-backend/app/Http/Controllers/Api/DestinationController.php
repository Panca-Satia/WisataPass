<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class DestinationController extends Controller
{
    /**
     * GET /api/v1/destinations
     * Publik: Semua pengunjung bisa lihat daftar destinasi
     */
    public function index(Request $request)
    {
        $query = Destination::with(['ticketPackages' => fn($q) => $q->where('is_active', true)])
            ->where('status', 'aktif');

        // Filter pencarian
        if ($request->search) {
            $q = $request->search;
            $query->where(fn($sq) =>
                $sq->where('name', 'like', "%$q%")
                   ->orWhere('city', 'like', "%$q%")
                   ->orWhere('description', 'like', "%$q%")
            );
        }

        if ($request->province) {
            $query->where('province', $request->province);
        }

        if ($request->category) {
            $query->where('category', $request->category);
        }

        if ($request->type) {
            $query->where('type', $request->type); // informasi | partner
        }

        $destinations = $query->orderBy('rating', 'desc')->paginate(12);

        // Tambahkan field computed: can_order, cta_label
        $destinations->getCollection()->transform(function ($item) {
            $item->can_order  = ($item->type === 'partner' && $item->status === 'aktif');
            $item->cta_label  = $item->can_order ? 'Pesan Tiket' : 'Lihat Informasi';
            $item->price_from = $item->ticketPackages->min('price');
            return $item;
        });

        return response()->json($destinations);
    }

    /**
     * GET /api/v1/destinations/{slug}
     * Publik: Detail destinasi by slug
     */
    public function show(string $slug)
    {
        $destination = Destination::with([
                'ticketPackages' => fn($q) => $q->where('is_active', true)->orderBy('price'),
                'pengelola:id,name',
            ])
            ->where('slug', $slug)
            ->orWhere('id', $slug)
            ->firstOrFail();

        $destination->can_order  = ($destination->type === 'partner' && $destination->status === 'aktif');
        $destination->cta_label  = $destination->can_order ? 'Pesan Tiket' : 'Lihat Informasi';
        $destination->price_from = $destination->ticketPackages->min('price');

        return response()->json($destination);
    }

    /**
     * GET /api/v1/destinations/filters
     * Publik: Ambil list provinsi & kategori unik untuk filter dropdown
     */
    public function filters()
    {
        $provinces  = Destination::where('status', 'aktif')->distinct()->pluck('province')->sort()->values();
        $categories = Destination::where('status', 'aktif')->distinct()->pluck('category')->sort()->values();

        return response()->json([
            'provinces'  => $provinces,
            'categories' => $categories,
        ]);
    }

    // ==========================================
    // ADMIN ENDPOINTS
    // ==========================================

    /**
     * GET /api/v1/admin/destinations
     * Admin: Semua destinasi (termasuk nonaktif)
     */
    public function adminIndex(Request $request)
    {
        $destinations = Destination::with(['pengelola:id,name,email'])
            ->when($request->type, fn($q) => $q->where('type', $request->type))
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json($destinations);
    }

    /**
     * POST /api/v1/admin/destinations
     * Admin: Tambah destinasi baru (Informasi atau Partner)
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name'            => 'required|string|max:150',
            'province'        => 'required|string|max:80',
            'city'            => 'required|string|max:80',
            'category'        => 'required|string|max:60',
            'description'     => 'nullable|string',
            'address'         => 'nullable|string',
            'operating_hours' => 'nullable|string|max:150',
            'maps_url'        => 'nullable|url',
            'image_url'       => 'nullable|string',
            'facilities'      => 'nullable|array',
            'rules'           => 'nullable|array',
            'status'          => 'in:aktif,nonaktif,maintenance',
            'type'            => 'required|in:informasi,partner',
            'pengelola_id'    => 'nullable|exists:users,id',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $destination = Destination::create($validator->validated());

        return response()->json(['message' => 'Destinasi berhasil ditambahkan.', 'data' => $destination], 201);
    }

    /**
     * PUT /api/v1/admin/destinations/{id}
     * Admin: Update data destinasi
     */
    public function update(Request $request, string $id)
    {
        $destination = Destination::findOrFail($id);

        $destination->update($request->only([
            'name', 'province', 'city', 'category', 'description', 'address',
            'operating_hours', 'maps_url', 'image_url', 'facilities', 'rules',
            'status', 'type', 'pengelola_id',
        ]));

        return response()->json(['message' => 'Destinasi berhasil diperbarui.', 'data' => $destination]);
    }

    /**
     * DELETE /api/v1/admin/destinations/{id}
     * Admin: Hapus destinasi
     */
    public function destroy(string $id)
    {
        $destination = Destination::findOrFail($id);
        $destination->delete();
        return response()->json(['message' => 'Destinasi berhasil dihapus.']);
    }

    // ==========================================
    // PENGELOLA ENDPOINTS
    // ==========================================

    /**
     * GET /api/v1/pengelola/destinations
     * Pengelola: Lihat destinasi miliknya
     */
    public function pengelolaIndex(Request $request)
    {
        $destinations = Destination::with(['ticketPackages'])
            ->where('pengelola_id', $request->user()->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($destinations);
    }
}
