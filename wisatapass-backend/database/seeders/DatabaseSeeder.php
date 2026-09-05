<?php

namespace Database\Seeders;

use App\Models\Destination;
use App\Models\GateLog;
use App\Models\Order;
use App\Models\PartnerApplication;
use App\Models\Ticket;
use App\Models\TicketPackage;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // ==========================================
        // 1. USERS
        // ==========================================
        $admin = User::create([
            'name'     => 'Admin WisataPass',
            'email'    => 'admin@wisatapass.id',
            'password' => Hash::make('password'),
            'role'     => 'SUPERADMIN',
            'phone'    => '081200000001',
        ]);

        $pengelola1 = User::create([
            'name'     => 'Pengelola Taman Safari',
            'email'    => 'pengelola@tamansafari.id',
            'password' => Hash::make('password'),
            'role'     => 'PENGELOLA',
            'phone'    => '081200000002',
        ]);

        $pengelola2 = User::create([
            'name'     => 'Pengelola Ancol',
            'email'    => 'pengelola@ancol.id',
            'password' => Hash::make('password'),
            'role'     => 'PENGELOLA',
            'phone'    => '081200000003',
        ]);

        $pengelola3 = User::create([
            'name'     => 'Pengelola Borobudur',
            'email'    => 'pengelola@borobudur.id',
            'password' => Hash::make('password'),
            'role'     => 'PENGELOLA',
            'phone'    => '081200000004',
        ]);

        $customer1 = User::create([
            'name'     => 'Budi Santoso',
            'email'    => 'budi@gmail.com',
            'password' => Hash::make('password'),
            'role'     => 'CUSTOMER',
            'phone'    => '081234567890',
        ]);

        $customer2 = User::create([
            'name'     => 'Siti Rahayu',
            'email'    => 'siti@gmail.com',
            'password' => Hash::make('password'),
            'role'     => 'CUSTOMER',
            'phone'    => '089876543210',
        ]);

        // ==========================================
        // 2. DESTINATIONS — PARTNER (bisa beli tiket)
        // ==========================================
        $tamansafari = Destination::create([
            'name'            => 'Taman Safari Indonesia',
            'province'        => 'Jawa Barat',
            'city'            => 'Bogor',
            'category'        => 'Keluarga',
            'description'     => 'Taman Safari Indonesia adalah kebun binatang terbesar di Indonesia dengan konsep safari drive-through dan berbagai pertunjukan satwa liar yang menakjubkan. Anda bisa melihat singa, harimau, jerapah, gajah, dan ratusan satwa eksotis lainnya dari dalam kendaraan.',
            'address'         => 'Jl. Raya Puncak No.601, Cisarua, Bogor, Jawa Barat 16750',
            'operating_hours' => '09.00 - 17.00 WIB (Senin-Minggu)',
            'maps_url'        => 'https://maps.google.com/?q=Taman+Safari+Indonesia+Bogor',
            'image_url'       => 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800',
            'facilities'      => ['Parkir Luas', 'Toilet', 'Mushola', 'Restoran', 'Toko Souvenir', 'ATM', 'Wahana Bermain'],
            'rules'           => ['Dilarang memberi makan satwa sembarangan', 'Ikuti panduan petugas', 'Jaga kebersihan lingkungan'],
            'status'          => 'aktif',
            'type'            => 'partner',
            'rating'          => 4.8,
            'reviews_count'   => 12450,
            'pengelola_id'    => $pengelola1->id,
        ]);

        $ancol = Destination::create([
            'name'            => 'Taman Impian Jaya Ancol',
            'province'        => 'DKI Jakarta',
            'city'            => 'Jakarta Utara',
            'category'        => 'Keluarga',
            'description'     => 'Ancol Dreamland adalah kawasan wisata terpadu di tepi pantai Jakarta Utara dengan berbagai wahana hiburan, pantai, hotel, dan fasilitas rekreasi. Menjadi destinasi favorit keluarga sejak 1966.',
            'address'         => 'Jl. Lodan Timur No.7, Pademangan, Jakarta Utara, DKI Jakarta 14430',
            'operating_hours' => '24 Jam (Kawasan), Wahana: 10.00 - 21.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Taman+Impian+Jaya+Ancol',
            'image_url'       => 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800',
            'facilities'      => ['Parkir Luas', 'Toilet', 'Mushola', 'Restoran', 'Hotel', 'Pantai', 'Kolam Renang', 'ATM'],
            'rules'           => ['Tiket kawasan wajib dibeli terpisah dari wahana', 'Anak di bawah 3 tahun gratis'],
            'status'          => 'aktif',
            'type'            => 'partner',
            'rating'          => 4.6,
            'reviews_count'   => 34200,
            'pengelola_id'    => $pengelola2->id,
        ]);

        $borobudur = Destination::create([
            'name'            => 'Candi Borobudur',
            'province'        => 'Jawa Tengah',
            'city'            => 'Magelang',
            'category'        => 'Budaya & Sejarah',
            'description'     => 'Borobudur adalah candi Buddha terbesar di dunia yang dibangun pada abad ke-8 oleh Dinasti Syailendra. Ditetapkan sebagai Situs Warisan Dunia UNESCO, candi ini memiliki 2.672 panel relief dan 504 arca Buddha.',
            'address'         => 'Jl. Badrawati, Kw. Candi Borobudur, Borobudur, Magelang, Jawa Tengah 56553',
            'operating_hours' => '06.00 - 17.00 WIB (Senin-Minggu)',
            'maps_url'        => 'https://maps.google.com/?q=Candi+Borobudur+Magelang',
            'image_url'       => 'https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?w=800',
            'facilities'      => ['Parkir Luas', 'Toilet', 'Mushola', 'Museum', 'Toko Souvenir', 'Pemandu Wisata', 'Restoran'],
            'rules'           => ['Wajib mengenakan kain batik saat naik candi', 'Dilarang menyentuh arca', 'Jaga ketenangan'],
            'status'          => 'aktif',
            'type'            => 'partner',
            'rating'          => 4.9,
            'reviews_count'   => 89300,
            'pengelola_id'    => $pengelola3->id,
        ]);

        // ==========================================
        // 3. DESTINATIONS — INFORMASI (hanya lihat)
        // ==========================================
        Destination::create([
            'name'            => 'Curug Nangka',
            'province'        => 'Jawa Barat',
            'city'            => 'Bogor',
            'category'        => 'Alam & Petualangan',
            'description'     => 'Curug Nangka adalah air terjun yang terletak di kaki Gunung Salak, dikelilingi hutan tropis yang rindang dan segar. Tempat ini menjadi favorit para pecinta alam karena udara sejuk dan pemandangan alam yang masih asri.',
            'address'         => 'Desa Tamansari, Kec. Tamansari, Bogor, Jawa Barat',
            'operating_hours' => '07.00 - 17.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Curug+Nangka+Bogor',
            'image_url'       => 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800',
            'facilities'      => ['Parkir', 'Toilet', 'Warung Makan'],
            'rules'           => ['Jaga kebersihan', 'Tidak boleh berenang di area terlarang'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.5,
            'reviews_count'   => 3200,
        ]);

        Destination::create([
            'name'            => 'Pantai Jayanti',
            'province'        => 'Jawa Barat',
            'city'            => 'Cianjur',
            'category'        => 'Pantai & Bahari',
            'description'     => 'Pantai Jayanti adalah pantai yang tenang dan indah di selatan Cianjur. Dikenal dengan panorama sunset yang spektakuler dan tradisi nelayan setempat yang masih terjaga.',
            'address'         => 'Cidaun, Cianjur, Jawa Barat',
            'operating_hours' => 'Terbuka 24 jam',
            'maps_url'        => 'https://maps.google.com/?q=Pantai+Jayanti+Cianjur',
            'image_url'       => 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
            'facilities'      => ['Parkir', 'Toilet Umum', 'Warung'],
            'rules'           => ['Hati-hati ombak besar', 'Dilarang membuang sampah ke laut'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.4,
            'reviews_count'   => 1800,
        ]);

        Destination::create([
            'name'            => 'Gunung Papandayan',
            'province'        => 'Jawa Barat',
            'city'            => 'Garut',
            'category'        => 'Alam & Petualangan',
            'description'     => 'Gunung Papandayan adalah gunung berapi aktif di Garut yang terkenal dengan kawah aktifnya, hutan mati yang fotogenik, dan padang edelweis yang memukau. Cocok untuk pendaki pemula hingga menengah.',
            'address'         => 'Cisurupan, Garut, Jawa Barat',
            'operating_hours' => '05.00 - 18.00 WIB (pendakian)',
            'maps_url'        => 'https://maps.google.com/?q=Gunung+Papandayan+Garut',
            'image_url'       => 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800',
            'facilities'      => ['Area Parkir', 'Toilet', 'Pos Pendaftaran'],
            'rules'           => ['Wajib registrasi simaksi', 'Dilarang merusak tanaman', 'Bawa turun sampah sendiri'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.7,
            'reviews_count'   => 5600,
        ]);

        Destination::create([
            'name'            => 'Situ Gede',
            'province'        => 'Jawa Barat',
            'city'            => 'Bogor',
            'category'        => 'Alam & Petualangan',
            'description'     => 'Situ Gede adalah danau alami yang terletak di pinggiran kota Bogor. Dikelilingi pepohonan rindang dan menjadi tempat favorit warga Bogor untuk bersantai dan memancing.',
            'address'         => 'Margajaya, Bogor Barat, Kota Bogor, Jawa Barat',
            'operating_hours' => '06.00 - 18.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Situ+Gede+Bogor',
            'image_url'       => 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800',
            'facilities'      => ['Parkir', 'Gazebo', 'Warung'],
            'rules'           => ['Dilarang berenang', 'Jaga kebersihan'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.2,
            'reviews_count'   => 890,
        ]);

        Destination::create([
            'name'            => 'Desa Wisata Pentingsari',
            'province'        => 'DI Yogyakarta',
            'city'            => 'Sleman',
            'category'        => 'Budaya & Sejarah',
            'description'     => 'Desa Pentingsari adalah desa wisata yang meraih penghargaan terbaik nasional. Pengunjung bisa merasakan kehidupan pertanian tradisional, belajar membatik, membuat tempe, dan menikmati suasana desa di lereng Gunung Merapi.',
            'address'         => 'Umbulharjo, Cangkringan, Sleman, DI Yogyakarta',
            'operating_hours' => '08.00 - 16.00 WIB (dengan reservasi)',
            'maps_url'        => 'https://maps.google.com/?q=Desa+Wisata+Pentingsari+Sleman',
            'image_url'       => 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=800',
            'facilities'      => ['Homestay', 'Toilet', 'Saung', 'Area Outbound'],
            'rules'           => ['Kunjungan dengan reservasi terlebih dahulu', 'Hormati adat setempat'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.6,
            'reviews_count'   => 2100,
        ]);

        // ==========================================
        // 4. TICKET PACKAGES — untuk destinasi Partner
        // ==========================================
        // Taman Safari
        $pkg1 = TicketPackage::create([
            'destination_id'  => $tamansafari->id,
            'title'           => 'Tiket Dewasa (WNI)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 150000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk untuk pengunjung dewasa WNI, termasuk akses safari drive-through.',
        ]);

        TicketPackage::create([
            'destination_id'  => $tamansafari->id,
            'title'           => 'Tiket Anak (WNI, 3-12 tahun)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 100000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk untuk pengunjung anak usia 3-12 tahun WNI.',
        ]);

        TicketPackage::create([
            'destination_id'  => $tamansafari->id,
            'title'           => 'Tiket Dewasa (WNA)',
            'nationality_type'=> 'WNA',
            'day_type'        => 'ALL',
            'price'           => 350000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk untuk pengunjung dewasa mancanegara.',
        ]);

        // Ancol
        $pkg4 = TicketPackage::create([
            'destination_id'  => $ancol->id,
            'title'           => 'Tiket Kawasan Weekday',
            'nationality_type'=> 'WNI',
            'day_type'        => 'WEEKDAY',
            'price'           => 30000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk kawasan Ancol pada hari Senin-Jumat.',
        ]);

        TicketPackage::create([
            'destination_id'  => $ancol->id,
            'title'           => 'Tiket Kawasan Weekend',
            'nationality_type'=> 'WNI',
            'day_type'        => 'WEEKEND',
            'price'           => 50000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk kawasan Ancol pada hari Sabtu, Minggu, dan hari libur nasional.',
        ]);

        // Borobudur
        $pkg6 = TicketPackage::create([
            'destination_id'  => $borobudur->id,
            'title'           => 'Tiket WNI Dewasa',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 50000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk Candi Borobudur untuk pengunjung dewasa WNI.',
        ]);

        TicketPackage::create([
            'destination_id'  => $borobudur->id,
            'title'           => 'Tiket WNA Dewasa',
            'nationality_type'=> 'WNA',
            'day_type'        => 'ALL',
            'price'           => 350000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk Candi Borobudur untuk pengunjung mancanegara (dewasa).',
        ]);

        // ==========================================
        // 5. PARTNER APPLICATIONS (demo pending)
        // ==========================================
        PartnerApplication::create([
            'user_id'                  => $customer1->id,
            'business_name'            => 'CV. Wisata Jaya',
            'business_address'         => 'Jl. Merdeka No. 45, Bandung, Jawa Barat',
            'destination_name'         => 'Kebun Teh Ciwidey',
            'destination_province'     => 'Jawa Barat',
            'destination_city'         => 'Bandung',
            'destination_category'     => 'Alam & Petualangan',
            'destination_description'  => 'Kebun teh yang indah di dataran tinggi Ciwidey dengan pemandangan yang menakjubkan.',
            'website_url'              => 'https://kebunteaciwidey.com',
            'social_media'             => '@kebunteaciwidey',
            'contact_name'             => 'Budi Santoso',
            'contact_email'            => 'budi@gmail.com',
            'contact_phone'            => '081234567890',
            'status'                   => 'pending',
        ]);

        // ==========================================
        // 6. ORDERS & TICKETS — demo transaksi
        // ==========================================
        $visitDate = now()->addDays(7)->toDateString();
        $qty       = 2;
        $unitPrice = $pkg1->price;
        $subtotal  = $unitPrice * $qty;
        $fees      = Order::calculateFees($subtotal);

        $order = Order::create([
            'user_id'        => $customer1->id,
            'destination_id' => $tamansafari->id,
            'package_id'     => $pkg1->id,
            'visitor_name'   => $customer1->name,
            'visitor_email'  => $customer1->email,
            'visitor_phone'  => $customer1->phone,
            'visit_date'     => $visitDate,
            'quantity'       => $qty,
            'unit_price'     => $unitPrice,
            'subtotal'       => $subtotal,
            'platform_fee'   => $fees['platform_fee'],
            'partner_share'  => $fees['partner_share'],
            'total_amount'   => $fees['total_amount'],
            'payment_status' => 'PAID',
            'payment_type'   => 'qris',
            'paid_at'        => now(),
        ]);

        // Buat tiket per quantity
        for ($i = 0; $i < $qty; $i++) {
            Ticket::create([
                'order_id'       => $order->id,
                'destination_id' => $tamansafari->id,
                'visitor_name'   => $customer1->name . ($qty > 1 ? ' #' . ($i + 1) : ''),
                'valid_date'     => $visitDate,
                'status'         => 'ISSUED',
            ]);
        }

        // Order kedua - sudah digunakan
        $fees2 = Order::calculateFees($pkg6->price);
        $order2 = Order::create([
            'user_id'        => $customer2->id,
            'destination_id' => $borobudur->id,
            'package_id'     => $pkg6->id,
            'visitor_name'   => $customer2->name,
            'visitor_email'  => $customer2->email,
            'visitor_phone'  => $customer2->phone,
            'visit_date'     => now()->subDays(2)->toDateString(),
            'quantity'       => 1,
            'unit_price'     => $pkg6->price,
            'subtotal'       => $pkg6->price,
            'platform_fee'   => $fees2['platform_fee'],
            'partner_share'  => $fees2['partner_share'],
            'total_amount'   => $pkg6->price,
            'payment_status' => 'PAID',
            'payment_type'   => 'bank_transfer',
            'paid_at'        => now()->subDays(3),
        ]);

        $ticket2 = Ticket::create([
            'order_id'       => $order2->id,
            'destination_id' => $borobudur->id,
            'visitor_name'   => $customer2->name,
            'valid_date'     => now()->subDays(2)->toDateString(),
            'status'         => 'USED',
            'used_at'        => now()->subDays(2),
        ]);

        GateLog::create([
            'ticket_code'       => $ticket2->ticket_code,
            'destination_id'    => $borobudur->id,
            'gate_officer_id'   => $pengelola3->id,
            'scan_timestamp'    => now()->subDays(2),
            'validation_status' => 'ACCEPTED',
        ]);

        // ==========================================
        // 7. PAYOUTS — demo settlement
        // ==========================================
        \App\Models\Payout::create([
            'user_id'        => $pengelola1->id,
            'destination_id' => $tamansafari->id,
            'amount'         => $fees['partner_share'],
            'status'         => 'pending',
            'notes'          => 'Settlement mingguan periode September 2026',
        ]);

        \App\Models\Payout::create([
            'user_id'        => $pengelola3->id,
            'destination_id' => $borobudur->id,
            'amount'         => $fees2['partner_share'],
            'status'         => 'paid',
            'notes'          => 'Settlement Agustus 2026',
            'processed_at'   => now()->subDays(1),
            'paid_at'        => now()->subDays(1),
        ]);

        $this->command->info('✅ WisataPass Database seeded successfully!');
        $this->command->info('');
        $this->command->info('🔑 Login Credentials:');
        $this->command->info('   Admin:       admin@wisatapass.id / password');
        $this->command->info('   Pengelola 1: pengelola@tamansafari.id / password');
        $this->command->info('   Pengelola 2: pengelola@ancol.id / password');
        $this->command->info('   Pengelola 3: pengelola@borobudur.id / password');
        $this->command->info('   Customer 1:  budi@gmail.com / password');
        $this->command->info('   Customer 2:  siti@gmail.com / password');
        $this->command->info('');
        $this->command->info('🏖️  3 Wisata Partner + 5 Wisata Informasi + Payouts berhasil dibuat.');
    }
}
