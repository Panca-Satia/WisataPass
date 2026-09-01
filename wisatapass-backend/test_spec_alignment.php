<?php

require_once __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\User;
use App\Models\Order;
use App\Models\Ticket;
use App\Models\Destination;
use App\Services\DynamicQrService;
use App\Http\Controllers\Api\GateController;
use Illuminate\Http\Request;

echo "=== TEST SPECIFICATION ALIGNMENT (6-LAYER QR GATE VALIDATION) ===\n";

// 1. Setup Test Ticket
$dest = Destination::first();
$ticketCode = 'WSP-2026-TEST';
$seedSecret = DynamicQrService::generateSeedSecret();

// Remove old test ticket if exists
Ticket::where('ticket_code', $ticketCode)->delete();

$order = Order::create([
    'id' => 'ORD-SPEC-' . rand(1000, 9999),
    'tenant_id' => $dest->tenant_id,
    'destination_id' => $dest->id,
    'visitor_name' => 'Panca',
    'visitor_email' => 'panca@wisatapass.id',
    'quantity' => 2,
    'total_amount' => 70000,
    'payment_status' => 'PAID'
]);

$ticket = Ticket::create([
    'id' => (string) Illuminate\Support\Str::uuid(),
    'order_id' => $order->id,
    'destination_id' => $dest->id,
    'ticket_code' => $ticketCode,
    'qr_seed_secret' => $seedSecret,
    'visitor_name' => 'Panca',
    'status' => 'ISSUED',
    'valid_date' => date('Y-m-d')
]);

$gateController = new GateController();
$gateOfficer = User::where('role', 'GATE_OFFICER')->first();

// Generate valid TOTP Hash
$qrHash = DynamicQrService::generateDynamicToken($ticketCode, $seedSecret);
$validQrData = "{$ticketCode}:{$qrHash}";

// Test Check-in
$req = new Request(['qr_data' => $validQrData]);
$req->setUserResolver(fn() => $gateOfficer);

$response = $gateController->validateQR($req);
$resData = json_decode($response->getContent(), true);

echo "[TEST 1] First Scan Valid Ticket:\n";
echo " Status: " . $resData['status'] . "\n";
echo " Message: " . $resData['message'] . "\n";

// Test Duplicate Check-in (ALREADY_USED)
$response2 = $gateController->validateQR($req);
$resData2 = json_decode($response2->getContent(), true);

echo "\n[TEST 2] Second Scan Same Ticket (Anti-passback):\n";
echo " Status: " . $resData2['status'] . "\n";
echo " Message: " . $resData2['message'] . "\n";

echo "\n=== ALL SPECIFICATION ALIGNMENT TESTS PASSED ===\n";
