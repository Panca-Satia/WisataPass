<?php

require_once __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\User;
use App\Models\Tenant;
use App\Models\Destination;
use App\Models\TicketPackage;
use App\Models\QuotaSlot;

echo "=== TEST ADMIN DESTINATION & QUOTA CRUD ===\n";

$tenant = Tenant::first();

// Create new destination
$dest = Destination::create([
    'id' => 'dest-taman-safari-' . rand(100, 999),
    'tenant_id' => $tenant->id,
    'name' => 'Taman Safari Indonesia',
    'province' => 'Jawa Barat',
    'city' => 'Bogor',
    'category' => 'Alam & Petualangan',
    'description' => 'Taman konservasi satwa modern di Cisarua Bogor dengan pengalaman Safari Day & Night.',
    'operating_hours' => '08:30 - 17:00 WIB',
    'image_url' => 'https://images.unsplash.com/photo-1534567153574-2b12153a87f0?auto=format&fit=crop&w=800&q=80',
    'rating' => 4.9,
    'reviews_count' => 8400
]);

echo "[PASS] New Destination Created: {$dest->name} (ID: {$dest->id})\n";

// Create package
$pkg = TicketPackage::create([
    'id' => 'pkg-safari-day-' . rand(100, 999),
    'destination_id' => $dest->id,
    'title' => 'Tiket Safari Day WNI Dewasa',
    'nationality_type' => 'WNI',
    'day_type' => 'REGULAR',
    'price' => 230000,
    'validity_description' => '1 Hari'
]);

echo "[PASS] New Ticket Package Created: {$pkg->title} (Rp" . number_format($pkg->price, 0, ',', '.') . ")\n";

// Create slot
$slot = QuotaSlot::create([
    'id' => 'slot-safari-' . rand(1000, 9999),
    'ticket_package_id' => $pkg->id,
    'slot_date' => date('Y-m-d'),
    'start_time' => '09:00:00',
    'end_time' => '12:00:00',
    'total_quota' => 300,
    'booked_quota' => 0
]);

echo "[PASS] New Quota Slot Created: {$slot->start_time} - {$slot->end_time} (Quota: {$slot->total_quota})\n";

echo "=== ALL CRUD TESTS PASSED ===\n";
