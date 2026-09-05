<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DestinationController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Controllers\Api\GateController;
use App\Http\Controllers\Api\PartnerApplicationController;
use App\Http\Controllers\Api\ChangeRequestController;
use App\Http\Controllers\Api\PayoutController;
use App\Http\Controllers\Api\PaymentWebhookController;
use App\Http\Controllers\Api\ReportController;

/*
|--------------------------------------------------------------------------
| WisataPass REST API Routes
| Roles: SUPERADMIN, PENGELOLA, CUSTOMER
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    // ==========================================
    // PUBLIC ROUTES
    // ==========================================
    Route::post('/auth/register', [CustomerController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);

    // Public catalog & detail
    Route::get('/destinations', [DestinationController::class, 'index']);
    Route::get('/destinations/{id}', [DestinationController::class, 'show']);

    // Public partner registration (/daftar-partner)
    Route::post('/partner/register', [PartnerApplicationController::class, 'store']);

    // Payment webhook (Midtrans/Simulated)
    Route::post('/payments/midtrans-notification', [PaymentWebhookController::class, 'handleNotification']);

    // Ticket lookup by code
    Route::get('/tickets/{code}', [TicketController::class, 'show']);


    // ==========================================
    // AUTHENTICATED ROUTES
    // ==========================================
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // ------------------------------------------
        // 1. CUSTOMER ROUTES
        // ------------------------------------------
        Route::middleware('role:CUSTOMER,SUPERADMIN')->prefix('customer')->group(function () {
            Route::post('/orders', [OrderController::class, 'store']);
            Route::get('/orders', [OrderController::class, 'index']);
            Route::get('/orders/{id}', [OrderController::class, 'show']);
            Route::post('/orders/{id}/cancel', [OrderController::class, 'cancel']);
        });

        // ------------------------------------------
        // 2. PENGELOLA WISATA ROUTES
        // ------------------------------------------
        Route::middleware('role:PENGELOLA,SUPERADMIN')->prefix('pengelola')->group(function () {
            Route::get('/dashboard', [ReportController::class, 'dashboard']);
            Route::get('/orders', [OrderController::class, 'pengelolaOrders']);
            Route::get('/revenue-summary', [OrderController::class, 'revenueSummary']);
            Route::get('/my-application', [PartnerApplicationController::class, 'myApplication']);

            // Change Requests (Pengajuan Perubahan Data/Harga)
            Route::post('/change-requests', [ChangeRequestController::class, 'store']);
            Route::get('/change-requests', [ChangeRequestController::class, 'pengelolaIndex']);

            // Payouts / Settlement
            Route::get('/payouts', [PayoutController::class, 'pengelolaIndex']);

            // QR Gate Scanner
            Route::post('/gate/validate', [GateController::class, 'validateQR']);
            Route::get('/gate/history', [GateController::class, 'history']);
            Route::get('/gate/sync', [GateController::class, 'sync']);
        });

        // ------------------------------------------
        // 3. ADMIN WISATAPASS (SUPERADMIN) ROUTES
        // ------------------------------------------
        Route::middleware('role:SUPERADMIN')->prefix('admin')->group(function () {
            Route::get('/dashboard', [ReportController::class, 'dashboard']);
            Route::get('/platform-summary', [OrderController::class, 'platformSummary']);
            Route::get('/orders', [OrderController::class, 'adminOrders']);

            // Destination Management (CRUD Informasi & Partner)
            Route::get('/destinations', [DestinationController::class, 'adminIndex']);
            Route::post('/destinations', [DestinationController::class, 'store']);
            Route::put('/destinations/{id}', [DestinationController::class, 'update']);
            Route::delete('/destinations/{id}', [DestinationController::class, 'destroy']);

            // Ticket Package Management per Destination
            Route::post('/destinations/{destinationId}/packages', [DestinationController::class, 'storePackage']);
            Route::put('/packages/{packageId}', [DestinationController::class, 'updatePackage']);
            Route::delete('/packages/{packageId}', [DestinationController::class, 'destroyPackage']);

            // Partner Applications Approval
            Route::get('/partner-applications', [PartnerApplicationController::class, 'index']);
            Route::get('/partner-applications/{id}', [PartnerApplicationController::class, 'show']);
            Route::post('/partner-applications/{id}/approve', [PartnerApplicationController::class, 'approve']);
            Route::post('/partner-applications/{id}/reject', [PartnerApplicationController::class, 'reject']);

            // Change Requests Approval
            Route::get('/change-requests', [ChangeRequestController::class, 'adminIndex']);
            Route::post('/change-requests/{id}/approve', [ChangeRequestController::class, 'approve']);
            Route::post('/change-requests/{id}/reject', [ChangeRequestController::class, 'reject']);

            // Settlement / Payout Management
            Route::get('/payouts', [PayoutController::class, 'adminIndex']);
            Route::post('/payouts', [PayoutController::class, 'store']);
            Route::put('/payouts/{id}/status', [PayoutController::class, 'updateStatus']);
        });
    });
});
