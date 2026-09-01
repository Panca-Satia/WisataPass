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

        // Generate Sanctum Token with Abilities based on Role
        $deviceName = $request->input('device_name', 'WisataPass-App');
        $abilities = [$user->role];
        
        // Revoke previous tokens for clean session (optional per device)
        $token = $user->createToken($deviceName, $abilities)->plainTextToken;

        // Eager load tenant relationship if available
        $tenant = $user->tenant_id ? \App\Models\Tenant::find($user->tenant_id) : null;

        return response()->json([
            'status' => 'success',
            'message' => 'Login berhasil',
            'data' => [
                'token' => $token,
                'token_type' => 'Bearer',
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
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
}
