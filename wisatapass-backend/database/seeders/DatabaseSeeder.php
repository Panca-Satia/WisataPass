<?php

namespace Database\Seeders;

use App\Models\Destination;
use App\Models\GateLog;
use App\Models\Order;
use App\Models\OrderItem;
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
            'name'       => 'Admin WisataPass',
            'email'      => 'admin@wisatapass.id',
            'password'   => Hash::make('password'),
            'role'       => 'SUPERADMIN',
            'phone'      => '081200000001',
            'avatar_url' => 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        ]);

        $pengelola1 = User::create([
            'name'       => 'Pengelola Taman Safari',
            'email'      => 'pengelola@tamansafari.id',
            'password'   => Hash::make('password'),
            'role'       => 'PENGELOLA',
            'phone'      => '081200000002',
            'avatar_url' => 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        ]);

        $pengelola2 = User::create([
            'name'       => 'Pengelola Ancol',
            'email'      => 'pengelola@ancol.id',
            'password'   => Hash::make('password'),
            'role'       => 'PENGELOLA',
            'phone'      => '081200000003',
            'avatar_url' => 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        ]);

        $pengelola3 = User::create([
            'name'       => 'Pengelola Borobudur',
            'email'      => 'pengelola@borobudur.id',
            'password'   => Hash::make('password'),
            'role'       => 'PENGELOLA',
            'phone'      => '081200000004',
            'avatar_url' => 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
        ]);

        $pengelola4 = User::create([
            'name'       => 'Pengelola Bali Parks',
            'email'      => 'pengelola@baliparks.id',
            'password'   => Hash::make('password'),
            'role'       => 'PENGELOLA',
            'phone'      => '081200000005',
            'avatar_url' => 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
        ]);

        $customer1 = User::create([
            'name'       => 'Budi Santoso',
            'email'      => 'budi@gmail.com',
            'password'   => Hash::make('password'),
            'role'       => 'CUSTOMER',
            'phone'      => '081234567890',
            'google_id'  => 'google_budi_123456',
            'avatar_url' => 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        ]);

        $customer2 = User::create([
            'name'       => 'Siti Rahayu',
            'email'      => 'siti@gmail.com',
            'password'   => Hash::make('password'),
            'role'       => 'CUSTOMER',
            'phone'      => '089876543210',
            'google_id'  => 'google_siti_654321',
            'avatar_url' => 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
        ]);

        // ==========================================
        // 2. DESTINATIONS — PARTNER (8 Destinasi)
        // ==========================================

        // 1. Taman Safari
        $tamansafari = Destination::create([
            'name'            => 'Taman Safari Indonesia',
            'province'        => 'Jawa Barat',
            'city'            => 'Bogor',
            'category'        => 'Zoo',
            'description'     => 'Taman Safari Indonesia adalah konservasi satwa kelas dunia dengan konsep safari drive-through. Pengunjung dapat melihat satwa dari habitat aslinya langsung dari kendaraan pribadi atau bus safari.',
            'address'         => 'Jl. Raya Puncak No.601, Cisarua, Bogor, Jawa Barat 16750',
            'operating_hours' => '08.30 - 17.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Taman+Safari+Indonesia+Bogor',
            'image_url'       => 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800',
            'facilities'      => ['Safari Journey', 'Pertunjukan Satwa', 'Baby Zoo', 'Waterpark', 'Restoran', 'Mushola', 'Parkir Luas'],
            'rules'           => ['Dilarang keluar dari mobil di area karnivora', 'Jangan membuka kaca jendela sembarangan', 'Dilarang memberi makan hewan tanpa izin'],
            'status'          => 'aktif',
            'type'            => 'partner',
            'rating'          => 4.8,
            'reviews_count'   => 12450,
            'pengelola_id'    => $pengelola1->id,
        ]);

        // 2. Ancol
        $ancol = Destination::create([
            'name'            => 'Taman Impian Jaya Ancol',
            'province'        => 'DKI Jakarta',
            'city'            => 'Jakarta Utara',
            'category'        => 'Taman Hiburan',
            'description'     => 'Ancol adalah taman rekreasi terpadu tepi laut kebanggaan Jakarta yang menawarkan pantai berpasir putih, Dunia Fantasi (Dufan), Sea World, Ocean Dream Samudra, dan Atlantis Water Adventures.',
            'address'         => 'Jl. Lodan Timur No.7, Pademangan, Jakarta Utara, DKI Jakarta 14430',
            'operating_hours' => '06.00 - 22.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Taman+Impian+Jaya+Ancol',
            'image_url'       => 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800',
            'facilities'      => ['Pantai Pasir Putih', 'Dufan', 'Sea World', 'Pasar Seni', 'Restoran Tepi Laut', 'Kereta Gantung'],
            'rules'           => ['Tiket berlaku per orang', 'Anak di bawah 3 tahun gratis tiket gerbang Ancol', 'Jaga kebersihan area pantai'],
            'status'          => 'aktif',
            'type'            => 'partner',
            'rating'          => 4.6,
            'reviews_count'   => 34200,
            'pengelola_id'    => $pengelola2->id,
        ]);

        // 3. Borobudur
        $borobudur = Destination::create([
            'name'            => 'Candi Borobudur',
            'province'        => 'Jawa Tengah',
            'city'            => 'Magelang',
            'category'        => 'Budaya & Sejarah',
            'description'     => 'Candi Borobudur adalah mahakarya arsitektur Buddha abad ke-8 dan salah satu keajaiban dunia UNESCO. Memiliki 504 arca Buddha dan 2.672 panel relief batu berukir indah.',
            'address'         => 'Jl. Badrawati, Borobudur, Magelang, Jawa Tengah 56553',
            'operating_hours' => '06.30 - 17.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Candi+Borobudur+Magelang',
            'image_url'       => 'https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?w=800',
            'facilities'      => ['Museum Samudra Raksa', 'Taman Candi', 'Pemandu Wisata', 'Pusat Informasi', 'Toko Cinderamata'],
            'rules'           => ['Wajib mengenakan kain penutup batik saat menaiki struktur candi', 'Dilarang memanjat stupa', 'Jaga ketenangan'],
            'status'          => 'aktif',
            'type'            => 'partner',
            'rating'          => 4.9,
            'reviews_count'   => 89300,
            'pengelola_id'    => $pengelola3->id,
        ]);

        // 4. GWK Bali
        $gwk = Destination::create([
            'name'            => 'Garuda Wisnu Kencana (GWK)',
            'province'        => 'Bali',
            'city'            => 'Badung',
            'category'        => 'Budaya & Sejarah',
            'description'     => 'Taman Budaya Garuda Wisnu Kencana menampilkan mahakarya patung Dewa Wisnu menunggangi Garuda setinggi 121 meter, pementasan tari Kecak spektakuler setiap sore, dan panorama pulau Bali yang memukau.',
            'address'         => 'Jl. Raya Uluwatu, Ungasan, Kuta Selatan, Badung, Bali 80364',
            'operating_hours' => '09.00 - 20.00 WITA',
            'maps_url'        => 'https://maps.google.com/?q=Garuda+Wisnu+Kencana+Bali',
            'image_url'       => 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800',
            'facilities'      => ['Plaza Wisnu', 'Lotus Pond', 'Pertunjukan Tari Kecak', 'Shuttle Bus', 'Restoran Jendela Bali', 'Museum Seni'],
            'rules'           => ['Dilarang menerbangkan drone tanpa izin', 'Jaga kesopanan busana di area suci patung'],
            'status'          => 'aktif',
            'type'            => 'partner',
            'rating'          => 4.7,
            'reviews_count'   => 41800,
            'pengelola_id'    => $pengelola4->id,
        ]);

        // 5. Jatim Park 3
        $jatimpark = Destination::create([
            'name'            => 'Jatim Park 3 (Dino Park)',
            'province'        => 'Jawa Timur',
            'city'            => 'Batu',
            'category'        => 'Taman Hiburan',
            'description'     => 'Taman hiburan edukatif keluarga modern dengan Dino Park animatronik raksasa yang nyata, The Legend Stars museum lilin tokoh dunia, Fun Tech Plaza, dan wahana futuristik ramah anak.',
            'address'         => 'Jl. Ir. Soekarno No.144, Beji, Junrejo, Kota Batu, Jawa Timur 65326',
            'operating_hours' => '11.00 - 20.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Jatim+Park+3+Batu',
            'image_url'       => 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=800',
            'facilities'      => ['Dino Park', 'The Legend Stars', 'Food Court Modern', 'Baby Stroller Rental', 'Loker Penyimpanan', 'Mushola'],
            'rules'           => ['Dilarang merokok di area wahana', 'Ikuti batas tinggi badan di wahana tertentu'],
            'status'          => 'aktif',
            'type'            => 'partner',
            'rating'          => 4.7,
            'reviews_count'   => 23100,
            'pengelola_id'    => $pengelola1->id,
        ]);

        // 6. Waterbom Bali
        $waterbom = Destination::create([
            'name'            => 'Waterbom Bali',
            'province'        => 'Bali',
            'city'            => 'Badung',
            'category'        => 'Waterpark',
            'description'     => 'Waterpark nomor 1 di Asia yang berdiri di tengah taman tropis seluas 3,8 hektar di Kuta. Menyajikan berbagai seluncuran air berstandar internasional dari yang santai hingga pemacu adrenalin.',
            'address'         => 'Jl. Kartika Plaza, Tuban, Kuta, Badung, Bali 80361',
            'operating_hours' => '09.00 - 18.00 WITA',
            'maps_url'        => 'https://maps.google.com/?q=Waterbom+Bali',
            'image_url'       => 'https://images.unsplash.com/photo-1582650625119-3a31f8418b7d?w=800',
            'facilities'      => ['22 Seluncuran Berstandar Dunia', 'Lazy River', 'Gazebo Eksklusif', 'Restoran & Bar Tropis', 'Loker Digital & Gelang RFID'],
            'rules'           => ['Wajib memakai pakaian renang tanpa ritsleting logam tajam', 'Anak-anak wajib didampingi orang dewasa'],
            'status'          => 'aktif',
            'type'            => 'partner',
            'rating'          => 4.9,
            'reviews_count'   => 54100,
            'pengelola_id'    => $pengelola4->id,
        ]);

        // 7. Candi Prambanan
        $prambanan = Destination::create([
            'name'            => 'Candi Prambanan',
            'province'        => 'DI Yogyakarta',
            'city'            => 'Sleman',
            'category'        => 'Budaya & Sejarah',
            'description'     => 'Kompleks candi Hindu terindah dan terbesar di Indonesia yang dipersembahkan untuk Trimurti. Candi utamanya menjulang setinggi 47 meter dengan panggung megah Sendratari Ramayana.',
            'address'         => 'Jl. Raya Solo - Yogyakarta No.16, Kranggan, Bokoharjo, Sleman, DI Yogyakarta 55571',
            'operating_hours' => '06.30 - 17.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Candi+Prambanan+Yogyakarta',
            'image_url'       => 'https://images.unsplash.com/photo-1609743522653-52354461eb27?w=800',
            'facilities'      => ['Taman Arkeologi', 'Museum Prambanan', 'Sendratari Ramayana Outdoor', 'Golf Cart Rental', 'Food Court'],
            'rules'           => ['Dilarang membawa makanan ke pelataran utama candi', 'Gunakan sandal berpasir di area pelataran jika disediakan'],
            'status'          => 'aktif',
            'type'            => 'partner',
            'rating'          => 4.8,
            'reviews_count'   => 67400,
            'pengelola_id'    => $pengelola3->id,
        ]);

        // 8. Taman Margasatwa Ragunan
        $ragunan = Destination::create([
            'name'            => 'Taman Margasatwa Ragunan',
            'province'        => 'DKI Jakarta',
            'city'            => 'Jakarta Selatan',
            'category'        => 'Zoo',
            'description'     => 'Kebun binatang seluas 147 hektar dengan koleksi lebih dari 2.000 satwa yang rindang dan sejuk di jantung Jakarta Selatan. Pusat Primata Schmutzer di dalamnya menjadi salah satu yang terbaik di dunia.',
            'address'         => 'Jl. Harsono RM No.1, Ragunan, Pasar Minggu, Jakarta Selatan, DKI Jakarta 12550',
            'operating_hours' => '07.00 - 16.00 WIB (Selasa - Minggu)',
            'maps_url'        => 'https://maps.google.com/?q=Taman+Margasatwa+Ragunan',
            'image_url'       => 'https://images.unsplash.com/photo-1534188753412-3e26d0d618d6?w=800',
            'facilities'      => ['Pusat Primata Schmutzer', 'Sewa Sepeda', 'Danau Perahu Angsa', 'Kereta Keliling', 'Taman Refleksi'],
            'rules'           => ['Dilarang memberi makan satwa', 'Dilarang membuang sampah plastik sembarangan', 'Hari Senin libur satwa'],
            'status'          => 'aktif',
            'type'            => 'partner',
            'rating'          => 4.6,
            'reviews_count'   => 78200,
            'pengelola_id'    => $pengelola2->id,
        ]);

        // ==========================================
        // 3. TICKET PACKAGES (Jenis Tiket Per Orang / Satuan)
        // ==========================================

        // --- Taman Safari ---
        $pkgSafariAnak = TicketPackage::create([
            'destination_id'  => $tamansafari->id,
            'title'           => 'Tiket Anak (WNI, 3-12 tahun)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 100000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk satu anak (WNI usia 3-12 tahun) termasuk safari drive-thru dan nonton pertunjukan satwa.',
        ]);

        $pkgSafariDewasa = TicketPackage::create([
            'destination_id'  => $tamansafari->id,
            'title'           => 'Tiket Dewasa (WNI)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 150000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk pengunjung dewasa WNI termasuk safari journey dan pertunjukan edukasi.',
        ]);

        $pkgSafariWna = TicketPackage::create([
            'destination_id'  => $tamansafari->id,
            'title'           => 'Tiket Dewasa (WNA)',
            'nationality_type'=> 'WNA',
            'day_type'        => 'ALL',
            'price'           => 350000,
            'max_per_order'   => 10,
            'description'     => 'All-access ticket for international adult visitors (Foreign tourist).',
        ]);

        // --- Ancol ---
        TicketPackage::create([
            'destination_id'  => $ancol->id,
            'title'           => 'Tiket Gerbang Ancol Individu',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 35000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk perorangan kawasan pantai Ancol Dreamland.',
        ]);
        TicketPackage::create([
            'destination_id'  => $ancol->id,
            'title'           => 'Tiket Terusan Dufan Reguler',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 225000,
            'max_per_order'   => 10,
            'description'     => 'Tiket terusan satu orang bebas main semua wahana Dunia Fantasi (Dufan).',
        ]);

        // --- Borobudur ---
        $pkgBoroAnak = TicketPackage::create([
            'destination_id'  => $borobudur->id,
            'title'           => 'Tiket Anak (WNI, 3-10 tahun)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 25000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk pelataran Candi Borobudur untuk anak usia 3-10 tahun WNI.',
        ]);
        $pkgBoroDewasa = TicketPackage::create([
            'destination_id'  => $borobudur->id,
            'title'           => 'Tiket Dewasa (WNI)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 50000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk pelataran Candi Borobudur untuk pengunjung dewasa WNI.',
        ]);
        TicketPackage::create([
            'destination_id'  => $borobudur->id,
            'title'           => 'Tiket Dewasa (WNA)',
            'nationality_type'=> 'WNA',
            'day_type'        => 'ALL',
            'price'           => 375000,
            'max_per_order'   => 10,
            'description'     => 'Entrance ticket for foreign adult visitor to temple grounds.',
        ]);

        // --- GWK Bali ---
        TicketPackage::create([
            'destination_id'  => $gwk->id,
            'title'           => 'Tiket Reguler Anak (WNI)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 65000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk taman budaya GWK dan nonton Tari Kecak per anak.',
        ]);
        TicketPackage::create([
            'destination_id'  => $gwk->id,
            'title'           => 'Tiket Reguler Dewasa (WNI)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 125000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk taman budaya GWK dan pertunjukan budaya per orang dewasa.',
        ]);

        // --- Jatim Park 3 ---
        TicketPackage::create([
            'destination_id'  => $jatimpark->id,
            'title'           => 'Tiket Masuk Dino Park',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 110000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk zona Dinosaurus interaktif per orang.',
        ]);
        TicketPackage::create([
            'destination_id'  => $jatimpark->id,
            'title'           => 'Tiket The Legend Stars',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 90000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk museum patung lilin dan replika kota dunia per orang.',
        ]);

        // --- Waterbom Bali ---
        TicketPackage::create([
            'destination_id'  => $waterbom->id,
            'title'           => 'Single Day Pass Anak (2-11 th)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 285000,
            'max_per_order'   => 10,
            'description'     => 'Akses seharian penuh untuk anak usia 2-11 tahun.',
        ]);
        TicketPackage::create([
            'destination_id'  => $waterbom->id,
            'title'           => 'Single Day Pass Dewasa (Domestik)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 345000,
            'max_per_order'   => 10,
            'description'     => 'Akses seharian penuh untuk dewasa WNI / Kitas.',
        ]);

        // --- Prambanan ---
        TicketPackage::create([
            'destination_id'  => $prambanan->id,
            'title'           => 'Tiket Dewasa (WNI)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 50000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk Candi Prambanan per pengunjung dewasa WNI.',
        ]);
        TicketPackage::create([
            'destination_id'  => $prambanan->id,
            'title'           => 'Tiket Anak (WNI)',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 25000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk Candi Prambanan per anak WNI.',
        ]);

        // --- Ragunan ---
        TicketPackage::create([
            'destination_id'  => $ragunan->id,
            'title'           => 'Tiket Masuk Dewasa',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 4000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk gerbang Ragunan per orang dewasa.',
        ]);
        TicketPackage::create([
            'destination_id'  => $ragunan->id,
            'title'           => 'Tiket Masuk Anak',
            'nationality_type'=> 'WNI',
            'day_type'        => 'ALL',
            'price'           => 3000,
            'max_per_order'   => 10,
            'description'     => 'Tiket masuk gerbang Ragunan per anak-anak.',
        ]);

        // ==========================================
        // 4. DESTINATIONS — INFORMASI (12 Destinasi Katalog)
        // ==========================================

        Destination::create([
            'name'            => 'Curug Nangka',
            'province'        => 'Jawa Barat',
            'city'            => 'Bogor',
            'category'        => 'Alam',
            'description'     => 'Air terjun alami di kaki Gunung Salak dengan tiga tingkatan curug yang indah dikelilingi hutan pinus yang asri dan sejuk.',
            'address'         => 'Desa Sukajadi, Kec. Tamansari, Bogor, Jawa Barat',
            'operating_hours' => '07.00 - 17.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Curug+Nangka+Bogor',
            'image_url'       => 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800',
            'facilities'      => ['Parkir Alami', 'Warung Makan Tradisional', 'Toilet', 'Jalur Trekking'],
            'rules'           => ['Hati-hati jalan licin saat hujan', 'Bawa pulang sampah Anda'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.5,
            'reviews_count'   => 3200,
        ]);

        Destination::create([
            'name'            => 'Pantai Jayanti',
            'province'        => 'Jawa Barat',
            'city'            => 'Cianjur',
            'category'        => 'Pantai',
            'description'     => 'Pantai pesisir selatan Jawa Barat dengan pemandangan karang pemecah ombak, pelabuhan perahu nelayan tradisional, dan tempat pelelangan ikan segar.',
            'address'         => 'Jl. Pantai Jayanti, Cidamar, Cidaun, Cianjur, Jawa Barat 43275',
            'operating_hours' => 'Buka 24 Jam',
            'maps_url'        => 'https://maps.google.com/?q=Pantai+Jayanti+Cianjur',
            'image_url'       => 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
            'facilities'      => ['TPI Ikan Segar', 'Warung Bakar Ikan', 'Gazebo Pantai', 'Spot Sunset'],
            'rules'           => ['Dilarang berenang ke tengah laut karena ombak Samudra Hindia besar'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.4,
            'reviews_count'   => 1800,
        ]);

        Destination::create([
            'name'            => 'Gunung Papandayan',
            'province'        => 'Jawa Barat',
            'city'            => 'Garut',
            'category'        => 'Alam',
            'description'     => 'Gunung api strato aktif ramah pendaki pemula dengan kawah belerang mengepul, pemandangan dramatis Hutan Mati, dan hamparan padang bunga edelweis Tegal Alun.',
            'address'         => 'Kecamatan Cisurupan, Garut, Jawa Barat',
            'operating_hours' => '24 Jam (Basecamp Pendaftaran)',
            'maps_url'        => 'https://maps.google.com/?q=Gunung+Papandayan+Garut',
            'image_url'       => 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800',
            'facilities'      => ['Camping Ground Pondok Saladah', 'Toilet Alami', 'Warung Ketinggian', 'Pos Pengamatan'],
            'rules'           => ['Dilarang memetik bunga edelweis', 'Wajib membawa kembali kantong sampah'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.7,
            'reviews_count'   => 5600,
        ]);

        Destination::create([
            'name'            => 'Situ Gede',
            'province'        => 'Jawa Barat',
            'city'            => 'Bogor',
            'category'        => 'Alam',
            'description'     => 'Danau alami seluas 6 hektar di barat kota Bogor berbatasan langsung dengan Pusat Litbang Kehutanan CIFOR yang rindang dan tenang untuk melepas penat.',
            'address'         => 'Kel. Situgede, Bogor Barat, Kota Bogor, Jawa Barat',
            'operating_hours' => '06.00 - 18.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Situ+Gede+Bogor',
            'image_url'       => 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800',
            'facilities'      => ['Perahu Kano', 'Spot Mancing', 'Saung Santai', 'Taman Rindang'],
            'rules'           => ['Jaga kebersihan dan ketenangan danau'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.3,
            'reviews_count'   => 920,
        ]);

        Destination::create([
            'name'            => 'Desa Wisata Pentingsari',
            'province'        => 'DI Yogyakarta',
            'city'            => 'Sleman',
            'category'        => 'Edukasi',
            'description'     => 'Desa wisata peraih penghargaan internasional UNWTO yang menawarkan kearifan lokal pertanian, budaya membatik, gamelan, dan homestay tradisional di lereng Gunung Merapi.',
            'address'         => 'Pentingsari, Umbulharjo, Cangkringan, Sleman, DI Yogyakarta 55583',
            'operating_hours' => '08.00 - 17.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Desa+Wisata+Pentingsari',
            'image_url'       => 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=800',
            'facilities'      => ['Homestay Warga', 'Pendopo Pertemuan', 'Jalur Outbound', 'Kuliner Ndok Kampong'],
            'rules'           => ['Hormati adat istiadat dan warga setempat'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.7,
            'reviews_count'   => 2100,
        ]);

        Destination::create([
            'name'            => 'Pantai Kuta Bali',
            'province'        => 'Bali',
            'city'            => 'Badung',
            'category'        => 'Pantai',
            'description'     => 'Ikon wisata pantai terpopuler di Bali dengan garis pantai melengkung panjang, deburan ombak bersahabat untuk belajar surfing, dan panorama matahari terbenam spektakuler.',
            'address'         => 'Kuta, Badung, Bali 80361',
            'operating_hours' => 'Buka 24 Jam',
            'maps_url'        => 'https://maps.google.com/?q=Kuta+Beach+Bali',
            'image_url'       => 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=800',
            'facilities'      => ['Sewa Papan Surfing', 'Kafe & Bar Tepi Pantai', 'Jogging Track', 'Pusat Belanja Beachwalk'],
            'rules'           => ['Berenang hanya di area yang ditandai bendera merah-kuning penyelamat'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.6,
            'reviews_count'   => 120500,
        ]);

        Destination::create([
            'name'            => 'Kawah Ijen (Blue Fire)',
            'province'        => 'Jawa Timur',
            'city'            => 'Banyuwangi',
            'category'        => 'Alam',
            'description'     => 'Danau kawah asam terbesar di dunia dengan fenomena alam langka api biru (Blue Fire) yang hanya ada dua di bumi, serta lanskap matahari terbit berkabut toska magis.',
            'address'         => 'Perbatasan Banyuwangi - Bondowoso, Jawa Timur',
            'operating_hours' => '02.00 - 12.00 WIB (Pendakian Dini Hari)',
            'maps_url'        => 'https://maps.google.com/?q=Kawah+Ijen+Banyuwangi',
            'image_url'       => 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800',
            'facilities'      => ['Sewa Masker Gas', 'Troli Ojek Kawah', 'Pos Pemandu', 'Warung Hangat Paltuding'],
            'rules'           => ['Wajib menggunakan masker gas saat mendekati kawah belerang'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.8,
            'reviews_count'   => 38700,
        ]);

        Destination::create([
            'name'            => 'Danau Toba & Pulau Samosir',
            'province'        => 'Sumatera Utara',
            'city'            => 'Samosir',
            'category'        => 'Alam',
            'description'     => 'Danau vulkanik kaldera terbesar di dunia yang terbentuk akibat letusan supervolcano purba, memiliki Pulau Samosir di tengahnya yang kaya budaya Batak Toba.',
            'address'         => 'Kabupaten Samosir, Sumatera Utara',
            'operating_hours' => 'Buka 24 Jam',
            'maps_url'        => 'https://maps.google.com/?q=Danau+Toba+Samosir',
            'image_url'       => 'https://images.unsplash.com/photo-1596401057633-54a8fe8ef647?w=800',
            'facilities'      => ['Kapal Ferry Penyeberangan', 'Desa Wisata Tomok & Tuk-Tuk', 'Batu Kursi Parsidangan Raja Siallagan', 'Resort Danau'],
            'rules'           => ['Patuhi norma adat masyarakat Batak setempat'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.9,
            'reviews_count'   => 45300,
        ]);

        Destination::create([
            'name'            => 'Gunung Bromo & Lautan Pasir',
            'province'        => 'Jawa Timur',
            'city'            => 'Probolinggo',
            'category'        => 'Alam',
            'description'     => 'Taman Nasional Bromo Tengger Semeru dengan pemandangan kaldera lautan pasir luas, kawah aktif yang bergemuruh, Bukit Teletubbies, dan sunrise Pananjakan yang legendaris.',
            'address'         => 'Area Gunung Bromo, Sukapura, Probolinggo, Jawa Timur',
            'operating_hours' => '24 Jam',
            'maps_url'        => 'https://maps.google.com/?q=Gunung+Bromo',
            'image_url'       => 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?w=800',
            'facilities'      => ['Sewa Jeep Hardtop 4x4', 'Sewa Kuda Bromo', 'Spot Sunrise Pananjakan', 'Pura Poten'],
            'rules'           => ['Bawa jaket tebal karena suhu bisa mencapai 5-10 derajat celcius'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.9,
            'reviews_count'   => 98000,
        ]);

        Destination::create([
            'name'            => 'Pantai Pink (Tangsi)',
            'province'        => 'Nusa Tenggara Barat',
            'city'            => 'Lombok Timur',
            'category'        => 'Pantai',
            'description'     => 'Pantai eksotis dengan pasir berwarna merah muda alami yang berasal dari pecahan terumbu karang merah mikro, berpadu laut biru jernih tenang untuk snorkeling.',
            'address'         => 'Desa Sekaroh, Kec. Jerowaru, Lombok Timur, NTB 83672',
            'operating_hours' => '07.00 - 18.00 WITA',
            'maps_url'        => 'https://maps.google.com/?q=Pink+Beach+Lombok',
            'image_url'       => 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
            'facilities'      => ['Perahu Boat Snorkeling', 'Warung Kelapa Muda', 'Gazebo Kayu'],
            'rules'           => ['Dilarang mengambil pasir pink atau karang laut'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.7,
            'reviews_count'   => 8400,
        ]);

        Destination::create([
            'name'            => 'Tebing Breksi',
            'province'        => 'DI Yogyakarta',
            'city'            => 'Sleman',
            'category'        => 'Budaya & Sejarah',
            'description'     => 'Bekas tambang batuan kapur abu vulkanik purba yang disulap seniman lokal menjadi dinding tebing ukir raksasa megah dengan panorama kota Jogja dan Gunung Merapi dari ketinggian.',
            'address'         => 'Jl. Desa Lengkong, RT.02/RW.17, Sambirejo, Prambanan, Sleman, DI Yogyakarta 55572',
            'operating_hours' => '06.00 - 21.00 WIB',
            'maps_url'        => 'https://maps.google.com/?q=Tebing+Breksi+Yogyakarta',
            'image_url'       => 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800',
            'facilities'      => ['Panggung Teater Terbuka', 'Jeep Wisata Shiva Plateau', 'Spot Foto Relief Naga', 'Cafe Tebing'],
            'rules'           => ['Hati-hati saat menaiki tangga batuan di waktu hujan'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.6,
            'reviews_count'   => 31200,
        ]);

        Destination::create([
            'name'            => 'Pantai Parangtritis',
            'province'        => 'DI Yogyakarta',
            'city'            => 'Bantul',
            'category'        => 'Pantai',
            'description'     => 'Pantai legenda di selatan Yogyakarta dengan gumuk pasir, deburan ombak besar, kereta kuda dokar, dan pemandangan matahari terbenam romantis.',
            'address'         => 'Desa Parangtritis, Kretek, Bantul, DI Yogyakarta 55772',
            'operating_hours' => 'Buka 24 Jam',
            'maps_url'        => 'https://maps.google.com/?q=Pantai+Parangtritis',
            'image_url'       => 'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800',
            'facilities'      => ['ATV Rental', 'Kereta Kuda Dokar', 'Bukit Paralayang Watugupit', 'Warung Jagung Bakar'],
            'rules'           => ['Dilarang berenang ke area palung laut yang dalam'],
            'status'          => 'aktif',
            'type'            => 'informasi',
            'rating'          => 4.5,
            'reviews_count'   => 87600,
        ]);

        // ==========================================
        // 5. PARTNER APPLICATIONS (demo)
        // ==========================================
        PartnerApplication::create([
            'user_id'                  => $customer1->id,
            'business_name'            => 'CV. Wisata Ciwidey Abadi',
            'business_address'         => 'Jl. Raya Ciwidey No. 45, Bandung, Jawa Barat',
            'destination_name'         => 'Kawah Putih Ciwidey',
            'destination_province'     => 'Jawa Barat',
            'destination_city'         => 'Bandung',
            'destination_category'     => 'Alam',
            'destination_description'  => 'Danau vulkanik kawah putih kehijauan di puncak gunung Patuha Ciwidey.',
            'website_url'              => 'https://kawahputihciwidey.com',
            'social_media'             => '@kawahputih_official',
            'contact_name'             => 'Budi Santoso',
            'contact_email'            => 'budi@gmail.com',
            'contact_phone'            => '081234567890',
            'status'                   => 'pending',
        ]);

        // ==========================================
        // 6. ORDERS, ORDER ITEMS, & 1-ORANG-1-TIKET-1-QR
        // ==========================================
        // Contoh: Order Multi-Tiket (2 Tiket Anak + 1 Tiket Dewasa) di Taman Safari
        $visitDate = now()->addDays(5)->toDateString();
        $qtyAnak   = 2;
        $qtyDewasa = 1;
        $totalQty  = $qtyAnak + $qtyDewasa;

        $subtotal = ($pkgSafariAnak->price * $qtyAnak) + ($pkgSafariDewasa->price * $qtyDewasa); // 200rb + 150rb = 350rb
        $fees     = Order::calculateFees($subtotal);

        $order1 = Order::create([
            'user_id'        => $customer1->id,
            'destination_id' => $tamansafari->id,
            'package_id'     => $pkgSafariDewasa->id,
            'visitor_name'   => $customer1->name,
            'visitor_email'  => $customer1->email,
            'visitor_phone'  => $customer1->phone,
            'visit_date'     => $visitDate,
            'quantity'       => $totalQty,
            'unit_price'     => null,
            'subtotal'       => $subtotal,
            'platform_fee'   => $fees['platform_fee'],
            'partner_share'  => $fees['partner_share'],
            'total_amount'   => $fees['total_amount'],
            'payment_status' => 'PAID',
            'payment_type'   => 'qris',
            'paid_at'        => now(),
        ]);

        // Catat di order_items
        OrderItem::create([
            'order_id'          => $order1->id,
            'ticket_package_id' => $pkgSafariAnak->id,
            'quantity'          => $qtyAnak,
            'unit_price'        => $pkgSafariAnak->price,
            'subtotal'          => $pkgSafariAnak->price * $qtyAnak,
        ]);

        OrderItem::create([
            'order_id'          => $order1->id,
            'ticket_package_id' => $pkgSafariDewasa->id,
            'quantity'          => $qtyDewasa,
            'unit_price'        => $pkgSafariDewasa->price,
            'subtotal'          => $pkgSafariDewasa->price * $qtyDewasa,
        ]);

        // 1 Orang = 1 Tiket = 1 Dynamic QR Code Unik!
        for ($i = 1; $i <= $qtyAnak; $i++) {
            Ticket::create([
                'order_id'          => $order1->id,
                'destination_id'    => $tamansafari->id,
                'ticket_package_id' => $pkgSafariAnak->id,
                'ticket_type_title' => $pkgSafariAnak->title,
                'visitor_name'      => "{$customer1->name} (Tiket Anak #{$i})",
                'valid_date'        => $visitDate,
                'status'            => 'ISSUED',
            ]);
        }

        Ticket::create([
            'order_id'          => $order1->id,
            'destination_id'    => $tamansafari->id,
            'ticket_package_id' => $pkgSafariDewasa->id,
            'ticket_type_title' => $pkgSafariDewasa->title,
            'visitor_name'      => "{$customer1->name} (Tiket Dewasa #1)",
            'valid_date'        => $visitDate,
            'status'            => 'ISSUED',
        ]);

        // Order kedua (Siti di Borobudur)
        $subtotal2 = $pkgBoroDewasa->price * 1;
        $fees2     = Order::calculateFees($subtotal2);

        $order2 = Order::create([
            'user_id'        => $customer2->id,
            'destination_id' => $borobudur->id,
            'package_id'     => $pkgBoroDewasa->id,
            'visitor_name'   => $customer2->name,
            'visitor_email'  => $customer2->email,
            'visitor_phone'  => $customer2->phone,
            'visit_date'     => now()->subDays(1)->toDateString(),
            'quantity'       => 1,
            'unit_price'     => $pkgBoroDewasa->price,
            'subtotal'       => $subtotal2,
            'platform_fee'   => $fees2['platform_fee'],
            'partner_share'  => $fees2['partner_share'],
            'total_amount'   => $subtotal2,
            'payment_status' => 'PAID',
            'payment_type'   => 'bank_transfer',
            'paid_at'        => now()->subDays(2),
        ]);

        OrderItem::create([
            'order_id'          => $order2->id,
            'ticket_package_id' => $pkgBoroDewasa->id,
            'quantity'          => 1,
            'unit_price'        => $pkgBoroDewasa->price,
            'subtotal'          => $subtotal2,
        ]);

        $ticket2 = Ticket::create([
            'order_id'          => $order2->id,
            'destination_id'    => $borobudur->id,
            'ticket_package_id' => $pkgBoroDewasa->id,
            'ticket_type_title' => $pkgBoroDewasa->title,
            'visitor_name'      => $customer2->name,
            'valid_date'        => now()->subDays(1)->toDateString(),
            'status'            => 'USED',
            'used_at'           => now()->subDays(1),
        ]);

        GateLog::create([
            'ticket_code'       => $ticket2->ticket_code,
            'destination_id'    => $borobudur->id,
            'gate_officer_id'   => $pengelola3->id,
            'scan_timestamp'    => now()->subDays(1),
            'validation_status' => 'ACCEPTED',
        ]);

        // ==========================================
        // 7. PAYOUTS
        // ==========================================
        \App\Models\Payout::create([
            'user_id'        => $pengelola1->id,
            'destination_id' => $tamansafari->id,
            'amount'         => $fees['partner_share'],
            'status'         => 'pending',
            'notes'          => 'Settlement pesanan multi-tiket (komisi 5%, mitra 95%)',
        ]);

        \App\Models\Payout::create([
            'user_id'        => $pengelola3->id,
            'destination_id' => $borobudur->id,
            'amount'         => $fees2['partner_share'],
            'status'         => 'paid',
            'notes'          => 'Settlement transaksi Borobudur',
            'processed_at'   => now()->subDays(1),
            'paid_at'        => now()->subDays(1),
        ]);

        $this->command->info('✅ WisataPass Database seeded successfully!');
        $this->command->info('🏖️ 20 Destinasi (8 Partner + 12 Informasi) siap digunakan.');
        $this->command->info('🎫 Multi-ticket + 1 Orang 1 Tiket 1 QR Code aktif.');
    }
}
