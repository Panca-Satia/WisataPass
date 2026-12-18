<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Single Unified Login for all roles (SUPERADMIN, TENANT_ADMIN, CASHIER, GATE_OFFICER, CUSTOMER).
     */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
            'device_name' => 'nullable|string',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Kredensial login tidak valid (Email atau password salah).'
            ], 412);
        }

        // Cek status pengajuan kemitraan untuk PENGELOLA
        if ($user->role === 'PENGELOLA') {
            $latestApp = \App\Models\PartnerApplication::where('user_id', $user->id)->latest()->first();
            if ($latestApp) {
                $appStatus = strtolower($latestApp->status ?? '');
                if ($appStatus === 'pending') {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Pengajuan kemitraan Anda masih dalam proses verifikasi (1 x 24 jam). Silakan tunggu persetujuan Admin.'
                    ], 403);
                }
                if ($appStatus === 'rejected') {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Pengajuan kemitraan Anda ditolak. Silakan hubungi Admin WisataPass.'
                    ], 403);
                }
            }
        }

        // Generate Sanctum Token with Abilities based on Role
        $deviceName = $request->input('device_name', 'WisataPass-App');
        $abilities = [$user->role];
        
        // Revoke previous tokens for clean session (optional per device)
        $token = $user->createToken($deviceName, $abilities)->plainTextToken;

        // Eager load tenant relationship if available
        $tenant = $user->tenant_id ? \App\Models\Tenant::find($user->tenant_id) : null;

        $displayName = $user->name;
        if (str_contains(strtolower((string) $displayName), 'budi')) {
            $displayName = explode('@', $user->email)[0];
            $user->update(['name' => $displayName]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Login berhasil',
            'data' => [
                'token' => $token,
                'token_type' => 'Bearer',
                'user' => [
                    'id' => $user->id,
                    'name' => $displayName,
                    'email' => $user->email,
                    'role' => $user->role,
                    'tenant_id' => $user->tenant_id,
                ],
                'tenant' => $tenant ? [
                    'id' => $tenant->id,
                    'name' => $tenant->name,
                    'subdomain' => $tenant->subdomain,
                    'theme_color' => $tenant->theme_color,
                ] : null
            ]
        ]);
    }

    /**
     * Get authenticated user profile details.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $tenant = $user->tenant_id ? \App\Models\Tenant::find($user->tenant_id) : null;

        return response()->json([
            'status' => 'success',
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'tenant_id' => $user->tenant_id,
                ],
                'tenant' => $tenant
            ]
        ]);
    }

    /**
     * Google OAuth / Google Sign-In for CUSTOMER only.
     * Auto-creates Customer if not existing, stores name, email, google_id, avatar_url.
     */
    public function googleLogin(Request $request): JsonResponse
    {
        $request->validate([
            'email'      => 'required|email',
            'name'       => 'required|string',
            'google_id'  => 'nullable|string',
            'avatar_url' => 'nullable|string',
        ]);

        // Find or create customer
        $user = User::where('email', $request->email)->first();

        if ($user) {
            // Update Google profile info
            $user->update([
                'name'       => $request->name,
                'google_id'  => $request->google_id ?? $user->google_id,
                'avatar_url' => $request->avatar_url ?? $user->avatar_url,
            ]);
        } else {
            $user = User::create([
                'name'              => $request->name,
                'email'             => $request->email,
                'password'          => Hash::make(\Illuminate\Support\Str::random(24)),
                'role'              => 'CUSTOMER',
                'google_id'         => $request->google_id,
                'avatar_url'        => $request->avatar_url,
                'email_verified_at' => now(),
            ]);
        }

        $deviceName = $request->input('device_name', 'WisataPass-GoogleAuth');
        $token = $user->createToken($deviceName, [$user->role])->plainTextToken;

        return response()->json([
            'status'  => 'success',
            'message' => 'Login Google berhasil.',
            'data'    => [
                'token'      => $token,
                'token_type' => 'Bearer',
                'user'       => [
                    'id'         => $user->id,
                    'name'       => $user->name,
                    'email'      => $user->email,
                    'role'       => $user->role,
                    'avatar_url' => $user->avatar_url,
                ],
            ]
        ]);
    }

    /**
     * Revoke current access token (Logout).
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Sesi login berhasil diakhiri (Logout).'
        ]);
    }

    /**
     * POST /api/v1/auth/forgot-password
     * Kirim kode OTP reset password ke email Mitra / Admin.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Email tidak terdaftar di sistem WisataPass.',
            ], 404);
        }

        $otp = (string) random_int(100000, 999999);

        \Illuminate\Support\Facades\DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $user->email],
            [
                'token'      => Hash::make($otp),
                'created_at' => now(),
            ]
        );

        try {
            \Illuminate\Support\Facades\Mail::raw(
                "Halo {$user->name},\n\nKode OTP reset password WisataPass Anda adalah: {$otp}\nKode ini berlaku selama 60 menit.\n\nJika Anda tidak meminta reset password, abaikan email ini.",
                function ($message) use ($user) {
                    $message->to($user->email)
                        ->subject('Kode Reset Password WisataPass');
                }
            );
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Gagal mengirim email reset password: ' . $e->getMessage());
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Kode OTP reset password telah dikirim ke email Anda.',
        ]);
    }

    /**
     * POST /api/v1/auth/reset-password
     * Verifikasi OTP dan simpan password baru.
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'email'    => 'required|email',
            'otp'      => 'required|string|size:6',
            'password' => 'required|string|min:8',
        ]);

        $record = \Illuminate\Support\Facades\DB::table('password_reset_tokens')
            ->where('email', $request->email)
            ->first();

        if (!$record || !Hash::check($request->otp, $record->token)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Kode OTP tidak valid.',
            ], 422);
        }

        if (\Carbon\Carbon::parse($record->created_at)->addMinutes(60)->isPast()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Kode OTP sudah kadaluarsa. Silakan minta kode baru.',
            ], 422);
        }

        $user = User::where('email', $request->email)->firstOrFail();
        $user->update([
            'password' => Hash::make($request->password),
        ]);

        \Illuminate\Support\Facades\DB::table('password_reset_tokens')
            ->where('email', $request->email)
            ->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Password berhasil diperbarui. Silakan login dengan password baru.',
        ]);
    }
}
