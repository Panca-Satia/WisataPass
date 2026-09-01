<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DestinationController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Controllers\Api\GateController;
use App\Http\Controllers\Api\PosController;
use App\Http\Controllers\Api\PaymentWebhookController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\AdminDestinationController;

/*
|--------------------------------------------------------------------------
| WisataPass REST API Routes (Role-Based Authorization Architecture)
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {
    // --- PUBLIC ROUTES (Catalog, Search, Details & Webhook) ---
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::post('/customer/register', [CustomerController::class, 'register']);
    Route::post('/customer/login', [AuthController::class, 'login']);

    Route::get('/destinations', [DestinationController::class, 'index']);
    Route::get('/destinations/{id}', [DestinationController::class, 'show']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/tickets/{code}', [TicketController::class, 'show']);

    Route::post('/payments/midtrans-notification', [PaymentWebhookController::class, 'handleNotification']);

    // --- AUTHENTICATED ROUTES ---
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // --- 1. CUSTOMER ROUTES (/api/v1/customer/*) ---
        Route::middleware('role:CUSTOMER')->prefix('customer')->group(function () {
            Route::get('/orders', [CustomerController::class, 'myOrders']);
            Route::get('/tickets/{code}', [CustomerController::class, 'showTicket']);
            Route::post('/tickets/{code}/cancel', [CustomerController::class, 'cancelTicket']);
        });

        // --- 2. PENGELOLA WISATA / TENANT ADMIN ROUTES (/api/v1/pengelola/*) ---
        Route::middleware('role:TENANT_ADMIN,SUPERADMIN')->prefix('pengelola')->group(function () {
            Route::get('/dashboard', [ReportController::class, 'dashboard']);
            Route::post('/destinations', [AdminDestinationController::class, 'storeDestination']);
            Route::put('/destinations/{id}', [AdminDestinationController::class, 'updateDestination']);
            Route::delete('/destinations/{id}', [AdminDestinationController::class, 'destroyDestination']);
            Route::post('/packages/{destinationId}', [AdminDestinationController::class, 'storePackage']);
            Route::post('/slots/{packageId}', [AdminDestinationController::class, 'storeSlot']);

            // Gate Scanner & Attendance History
            Route::get('/gate/sync', [GateController::class, 'sync']);
            Route::post('/gate/validate', [GateController::class, 'validateQR']);
            Route::get('/gate/history', [GateController::class, 'history']);

            // POS Cashier Checkout
            Route::post('/pos/checkout', [PosController::class, 'checkout']);
        });

        // --- 3. ADMIN WISATAPASS / SUPERADMIN ROUTES (/api/v1/admin/*) ---
        Route::middleware('role:SUPERADMIN')->prefix('admin')->group(function () {
            Route::get('/dashboard', [ReportController::class, 'dashboard']);
            Route::get('/destinations', [DestinationController::class, 'index']);
            Route::post('/destinations', [AdminDestinationController::class, 'storeDestination']);
            Route::put('/destinations/{id}', [AdminDestinationController::class, 'updateDestination']);
            Route::delete('/destinations/{id}', [AdminDestinationController::class, 'destroyDestination']);
        });

        // Backward compatibility gate & pos routes for app
        Route::get('/gate/sync', [GateController::class, 'sync']);
        Route::post('/gate/validate', [GateController::class, 'validateQR']);
        Route::post('/pos/checkout', [PosController::class, 'checkout']);
        Route::get('/reports/dashboard', [ReportController::class, 'dashboard']);
    });
});
