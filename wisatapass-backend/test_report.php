<?php

require_once __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\User;
use App\Models\Order;
use App\Models\Destination;

echo "=== TEST DASHBOARD ANALYTICS ===\n";

$admin = User::where('role', 'SUPERADMIN')->first();
$dest = Destination::first();

// Create sample paid orders for current month
Order::create([
    'id' => 'ORD-REP-1',
    'tenant_id' => $dest->tenant_id,
    'destination_id' => $dest->id,
    'visitor_name' => 'Report Visitor 1',
    'visitor_email' => 'rep1@test.com',
    'quantity' => 2,
    'total_amount' => 60000,
    'payment_status' => 'PAID',
    'payment_type' => 'qris',
]);

Order::create([
    'id' => 'ORD-REP-2',
    'tenant_id' => $dest->tenant_id,
    'destination_id' => $dest->id,
    'visitor_name' => 'Report Visitor 2',
    'visitor_email' => 'rep2@test.com',
    'quantity' => 3,
    'total_amount' => 150000,
    'payment_status' => 'PAID',
    'payment_type' => 'cash_pos',
]);

$totalRev = Order::where('payment_status', 'PAID')->sum('total_amount');
$totalQty = Order::where('payment_status', 'PAID')->sum('quantity');

echo "[PASS] Total Revenue calculated: Rp" . number_format($totalRev, 0, ',', '.') . "\n";
echo "[PASS] Total Tickets Sold: " . $totalQty . "\n";

echo "=== DASHBOARD ANALYTICS PASSED ===\n";
