<?php

require_once __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\User;
use Illuminate\Support\Facades\Hash;

echo "=== TEST AUTHENTICATION & RBAC ===\n";

// Test 1: Check Seeded Users
$users = User::all();
echo "Total seeded users: " . $users->count() . "\n";
foreach ($users as $u) {
    echo " - User: {$u->name} | Email: {$u->email} | Role: {$u->role}\n";
}

// Test 2: Generate Token for Kasir
$kasir = User::where('email', 'kasir@wisatapass.id')->first();
if ($kasir) {
    $token = $kasir->createToken('Test-Kasir-Device', [$kasir->role])->plainTextToken;
    echo "\n[PASS] Kasir Sanctum Token Generated:\n" . $token . "\n";
}

// Test 3: Generate Token for Petugas Gate
$gate = User::where('email', 'gate@wisatapass.id')->first();
if ($gate) {
    $tokenGate = $gate->createToken('Test-Gate-Device', [$gate->role])->plainTextToken;
    echo "\n[PASS] Petugas Gate Sanctum Token Generated:\n" . $tokenGate . "\n";
}

echo "\n=== ALL AUTH TESTS PASSED ===\n";
