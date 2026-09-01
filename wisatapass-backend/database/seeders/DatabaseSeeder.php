<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Tenant;
use App\Models\Destination;
use App\Models\Attraction;
use App\Models\TicketPackage;
use App\Models\QuotaSlot;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Seed Tenant
        $tenant = Tenant::create([
            'id' => (string) Str::uuid(),
            'name' => 'WisataPass Operator Utama',
            'subdomain' => 'utama',
            'theme_color' => '#10B981'
        ]);

        // 2. Seed Users for roles
        User::create([
            'tenant_id' => $tenant->id,
            'name' => 'Superadmin WisataPass',
            'email' => 'admin@wisatapass.id',
            'password' => Hash::make('password123'),
            'role' => 'SUPERADMIN'
        ]);

        $cashier = User::create([
            'tenant_id' => $tenant->id,
            'name' => 'Kasir Loket 1 Ancol',
            'email' => 'kasir@wisatapass.id',
            'password' => Hash::make('password123'),
            'role' => 'CASHIER'
        ]);

        User::create([
            'tenant_id' => $tenant->id,
            'name' => 'Petugas Gate Candi Borobudur',
            'email' => 'gate@wisatapass.id',
            'password' => Hash::make('password123'),
            'role' => 'GATE_OFFICER'
        ]);

        // 3. Seed Destinations, Attractions, Packages, Slots
        // --- ANCOL ---
        $ancol = Destination::create([
            'id' => 'dest-ancol',
            'tenant_id' => $tenant->id,
            'name' => 'Taman Impian Jaya Ancol',
            'province' => 'DKI Jakarta',
            'city' => 'Jakarta Utara',
            'category' => 'Taman Hiburan & Pantai',
            'description' => 'Kawasan wisata terpadu terbesar di Indonesia dengan Pantai Ancol, Dunia Fantasi (Dufan), SeaWorld, dan Ocean Dream Samudra.',
            'operating_hours' => '06:00 - 20:00 WIB',
            'image_url' => 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80',
            'rating' => 4.8,
            'reviews_count' => 12450
        ]);

        Attraction::create(['id' => 'att-ancol-main', 'destination_id' => $ancol->id, 'name' => 'Gerbang Utama Ancol', 'gate_code' => 'GATE_ANCOL_MAIN']);
        Attraction::create(['id' => 'att-dufan', 'destination_id' => $ancol->id, 'name' => 'Dunia Fantasi (Dufan)', 'gate_code' => 'GATE_DUFAN']);
        Attraction::create(['id' => 'att-seaworld', 'destination_id' => $ancol->id, 'name' => 'SeaWorld Ancol', 'gate_code' => 'GATE_SEAWORLD']);

        $pkgAncolReg = TicketPackage::create([
            'id' => 'pkg-ancol-reg',
            'destination_id' => $ancol->id,
            'title' => 'Tiket Masuk Pintu Utama Ancol (WNI)',
            'nationality_type' => 'WNI',
            'day_type' => 'REGULAR',
            'price' => 30000.00,
            'validity_description' => '1 Hari (Tanggal Dipilih)'
        ]);

        $pkgDufan = TicketPackage::create([
            'id' => 'pkg-dufan-terusan',
            'destination_id' => $ancol->id,
            'title' => 'Tiket Terusan Dufan + Pintu Utama Ancol',
            'nationality_type' => 'WNI',
            'day_type' => 'REGULAR',
            'price' => 275000.00,
            'validity_description' => '1 Hari'
        ]);

        QuotaSlot::create([
            'id' => 'slot-1',
            'ticket_package_id' => $pkgAncolReg->id,
            'slot_date' => date('Y-m-d'),
            'start_time' => '08:00:00',
            'end_time' => '11:00:00',
            'total_quota' => 500,
            'booked_quota' => 120
        ]);

        QuotaSlot::create([
            'id' => 'slot-2',
            'ticket_package_id' => $pkgDufan->id,
            'slot_date' => date('Y-m-d'),
            'start_time' => '11:00:00',
            'end_time' => '14:00:00',
            'total_quota' => 500,
            'booked_quota' => 340
        ]);

        // --- BOROBUDUR ---
        $borobudur = Destination::create([
            'id' => 'dest-borobudur',
            'tenant_id' => $tenant->id,
            'name' => 'Candi Borobudur',
            'province' => 'Jawa Tengah',
            'city' => 'Magelang',
            'category' => 'Budaya & Sejarah',
            'description' => 'Candi Buddha terbesar di dunia abad ke-9, Situs Warisan Dunia UNESCO dengan arsitektur megah dan panorama sunrise spektakuler.',
            'operating_hours' => '06:30 - 16:30 WIB',
            'image_url' => 'https://images.unsplash.com/photo-1609949279531-cf48d64bed89?auto=format&fit=crop&w=800&q=80',
            'rating' => 4.9,
            'reviews_count' => 18900
        ]);

        Attraction::create(['id' => 'att-borobudur-gate', 'destination_id' => $borobudur->id, 'name' => 'Gerbang Pelataran Candi', 'gate_code' => 'GATE_BOROBUDUR_MAIN']);
        Attraction::create(['id' => 'att-borobudur-stupa', 'destination_id' => $borobudur->id, 'name' => 'Akses Monumen Candi (Stupa Top)', 'gate_code' => 'GATE_BOROBUDUR_TOP']);

        $pkgBoroPelataran = TicketPackage::create([
            'id' => 'pkg-boro-pelataran',
            'destination_id' => $borobudur->id,
            'title' => 'Tiket Pelataran Candi (WNI Dewasa)',
            'nationality_type' => 'WNI',
            'day_type' => 'REGULAR',
            'price' => 50000.00,
            'validity_description' => '1 Hari'
        ]);

        QuotaSlot::create([
            'id' => 'slot-boro-1',
            'ticket_package_id' => $pkgBoroPelataran->id,
            'slot_date' => date('Y-m-d'),
            'start_time' => '08:30:00',
            'end_time' => '09:30:00',
            'total_quota' => 150,
            'booked_quota' => 142
        ]);
    }
}
