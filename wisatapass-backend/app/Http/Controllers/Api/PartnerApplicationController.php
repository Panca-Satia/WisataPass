<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use App\Models\PartnerApplication;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class PartnerApplicationController extends Controller
{
    /**
     * POST /api/v1/partner/register
     * Siapa saja bisa mendaftar (termasuk CUSTOMER baru)
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name'                    => 'required_without:user_id|string|max:100',
            'email'                   => 'required_without:user_id|email',
            'password'                => 'required_without:user_id|string|min:8',
            'phone'                   => 'required|string|max:20',
            'business_name'           => 'required|string|max:150',
            'business_address'        => 'required|string|max:255',
            'existing_destination_id' => 'nullable|uuid|exists:destinations,id',
            'destination_name'        => 'required|string|max:150',
            'destination_province'    => 'required|string|max:80',
            'destination_city'        => 'required|string|max:80',
            'destination_category'    => 'required|string|max:60',
            'destination_description' => 'nullable|string',
            'website_url'             => 'nullable|url|max:255',
            'social_media'            => 'nullable|string|max:255',
            'contact_name'            => 'required|string|max:100',
            'contact_email'           => 'required|email|max:100',
            'contact_phone'           => 'required|string|max:20',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        DB::beginTransaction();
        try {
            // Jika request dikirim oleh user authenticated
            $userId = null;
            if ($request->user()) {
                $userId = $request->user()->id;
            } else {
                // Buat user pengelola baru
                $existingUser = User::where('email', $request->email)->first();
                if ($existingUser) {
                    $userId = $existingUser->id;
                } else {
                    $user = User::create([
                        'name'     => $request->name,
                        'email'    => $request->email,
                        'password' => Hash::make($request->password),
                        'role'     => 'PENGELOLA',
                        'phone'    => $request->phone,
                    ]);
                    $userId = $user->id;
                }
            }

            $application = PartnerApplication::create([
                'user_id'                  => $userId,
                'business_name'            => $request->business_name,
                'business_address'         => $request->business_address,
                'destination_id'           => $request->existing_destination_id,
                'destination_name'         => $request->destination_name,
                'destination_province'     => $request->destination_province,
                'destination_city'         => $request->destination_city,
                'destination_category'     => $request->destination_category,
                'destination_description'  => $request->destination_description,
                'website_url'              => $request->website_url,
                'social_media'             => $request->social_media,
                'contact_name'             => $request->contact_name,
                'contact_email'            => $request->contact_email,
                'contact_phone'            => $request->contact_phone,
                'status'                   => 'pending',
            ]);

            DB::commit();

            return response()->json([
                'message'        => 'Pendaftaran partner berhasil dikirim. Tim WisataPass akan melakukan verifikasi.',
                'application_id' => $application->id,
                'status'         => 'pending',
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Pendaftaran gagal. Silakan coba lagi.', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * GET /api/v1/admin/partner-applications
     * Admin: Lihat semua pengajuan
     */
    public function index(Request $request)
    {
        $applications = PartnerApplication::with(['applicant', 'destination'])
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->orderByRaw("FIELD(status, 'pending', 'approved', 'rejected')")
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return response()->json($applications);
    }

    /**
     * GET /api/v1/admin/partner-applications/{id}
     */
    public function show(string $id)
    {
        $application = PartnerApplication::with(['applicant', 'reviewer', 'destination'])->findOrFail($id);
        return response()->json($application);
    }

    /**
     * POST /api/v1/admin/partner-applications/{id}/approve
     * Admin: Setujui pengajuan → ubah destination existing atau buat destination baru (type=partner)
     */
    public function approve(Request $request, string $id)
    {
        $application = PartnerApplication::findOrFail($id);

        if ($application->status !== 'pending') {
            return response()->json(['message' => 'Pengajuan ini sudah diproses sebelumnya.'], 409);
        }

        DB::beginTransaction();
        try {
            $user = User::findOrFail($application->user_id);
            if ($user->role !== 'PENGELOLA') {
                $user->update(['role' => 'PENGELOLA']);
            }

            if ($application->destination_id) {
                // Klaim wisatabaru/existing yang sudah ada sebagai informasi
                $destination = Destination::findOrFail($application->destination_id);
                $destination->update([
                    'type'         => 'partner',
                    'status'       => 'aktif',
                    'pengelola_id' => $user->id,
                ]);
            } else {
                // Buat destinasi baru
                $destination = Destination::create([
                    'name'        => $application->destination_name,
                    'province'    => $application->destination_province,
                    'city'        => $application->destination_city,
                    'category'    => $application->destination_category,
                    'description' => $application->destination_description,
                    'status'      => 'aktif',
                    'type'        => 'partner',
                    'pengelola_id'=> $user->id,
                ]);
            }

            // Update status aplikasi
            $application->update([
                'status'         => 'approved',
                'admin_notes'    => $request->admin_notes,
                'reviewed_by'    => $request->user()->id,
                'reviewed_at'    => now(),
                'destination_id' => $destination->id,
            ]);

            DB::commit();

            return response()->json([
                'message'     => 'Pengajuan partner disetujui. Destinasi telah diaktifkan sebagai Partner.',
                'destination' => $destination,
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Gagal menyetujui pengajuan.', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * POST /api/v1/admin/partner-applications/{id}/reject
     * Admin: Tolak pengajuan
     */
    public function reject(Request $request, string $id)
    {
        $application = PartnerApplication::findOrFail($id);

        if ($application->status !== 'pending') {
            return response()->json(['message' => 'Pengajuan ini sudah diproses sebelumnya.'], 409);
        }

        $application->update([
            'status'      => 'rejected',
            'admin_notes' => $request->admin_notes ?? 'Tidak memenuhi persyaratan.',
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        return response()->json(['message' => 'Pengajuan partner ditolak.']);
    }

    /**
     * GET /api/v1/pengelola/my-application
     * Pengelola: Lihat status pengajuan sendiri
     */
    public function myApplication(Request $request)
    {
        $application = PartnerApplication::with('destination')
            ->where('user_id', $request->user()->id)
            ->latest()
            ->first();

        if (!$application) {
            return response()->json(['message' => 'Belum ada pengajuan.'], 404);
        }

        return response()->json($application);
    }
}
