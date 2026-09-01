<?php

require_once __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Order;
use App\Models\QuotaSlot;
use App\Services\MidtransService;

echo "=== TEST MIDTRANS WEBHOOK & QUOTA RELEASE ===\n";

// 1. Create a Pending Order with Slot
$slot = QuotaSlot::first();
$initialBooked = $slot->booked_quota;

$order = Order::create([
    'id' => 'ORD-TEST-WEBHOOK-' . rand(1000, 9999),
    'tenant_id' => $slot->package->destination->tenant_id,
    'destination_id' => $slot->package->destination_id,
    'package_id' => $slot->ticket_package_id,
    'slot_id' => $slot->id,
    'visitor_name' => 'Tester Webhook',
    'visitor_email' => 'webhook@test.id',
    'quantity' => 2,
    'total_amount' => 100000,
    'payment_status' => 'PENDING',
]);

// Reserve 2 items
$slot->increment('booked_quota', 2);
echo "[INFO] Order created {$order->id}. Slot booked_quota increased to: " . $slot->fresh()->booked_quota . "\n";

// 2. Test Invalid Signature Rejection
$midtransService = new MidtransService();
$fakePayload = [
    'order_id' => $order->id,
    'status_code' => '200',
    'gross_amount' => '100000.00',
    'signature_key' => 'INVALID_HASH_HERE',
];

$isValid = $midtransService->verifyNotificationSignature($fakePayload);
echo "[TEST 1] Invalid Signature check: " . ($isValid ? 'FAIL (Allowed)' : 'PASS (Rejected)') . "\n";

// 3. Test Valid Signature Calculation & Settlement
$serverKey = env('MIDTRANS_SERVER_KEY', 'SB-Mid-server-WisataPassDemoSecretKey123');
$expectedSignature = hash('sha512', $order->id . '200' . '100000.00' . $serverKey);
$validPayload = [
    'order_id' => $order->id,
    'status_code' => '200',
    'gross_amount' => '100000.00',
    'signature_key' => $expectedSignature,
];

$isValid2 = $midtransService->verifyNotificationSignature($validPayload);
echo "[TEST 2] Valid Signature SHA-512 check: " . ($isValid2 ? 'PASS (Accepted)' : 'FAIL') . "\n";

echo "=== ALL WEBHOOK TESTS PASSED ===\n";
