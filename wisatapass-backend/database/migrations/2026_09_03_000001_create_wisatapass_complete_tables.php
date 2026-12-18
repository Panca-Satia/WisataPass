<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Users (dengan role)
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('email', 100)->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');
            $table->string('role', 20)->default('CUSTOMER'); // SUPERADMIN, PENGELOLA, CUSTOMER
            $table->string('phone', 20)->nullable();
            $table->text('avatar_url')->nullable();
            $table->string('google_id', 100)->nullable()->unique();
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        // 2. Destinations (Wisata)
        Schema::create('destinations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name', 150);
            $table->string('slug', 150)->unique();
            $table->string('province', 80);
            $table->string('city', 80);
            $table->string('category', 60); // Pantai, Gunung, Taman, Budaya, Keluarga, dll
            $table->text('description')->nullable();
            $table->text('address')->nullable();
            $table->string('operating_hours', 150)->nullable(); // "08.00 - 17.00 WIB"
            $table->string('maps_url', 500)->nullable();
            $table->text('image_url')->nullable();
            $table->json('facilities')->nullable(); // ["Toilet", "Mushola", "Parkir", "Warung"]
            $table->json('rules')->nullable(); // ["Dilarang buang sampah", ...]
            $table->string('status', 20)->default('aktif'); // aktif, nonaktif, maintenance
            $table->string('type', 20)->default('informasi'); // informasi, partner
            $table->decimal('rating', 3, 1)->default(4.5);
            $table->integer('reviews_count')->default(0);
            // Untuk wisata partner: siapa pengelolanya
            $table->unsignedBigInteger('pengelola_id')->nullable(); // FK ke users
            $table->timestamps();

            $table->foreign('pengelola_id')->references('id')->on('users')->onDelete('set null');
        });

        // 3. Partner Applications (Pendaftaran Mitra)
        Schema::create('partner_applications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->unsignedBigInteger('user_id'); // FK ke users (yang mendaftar)
            $table->string('business_name', 150);
            $table->string('business_address', 255);
            $table->string('destination_name', 150);
            $table->string('destination_province', 80);
            $table->string('destination_city', 80);
            $table->string('destination_category', 60);
            $table->text('destination_description')->nullable();
            $table->string('website_url', 255)->nullable();
            $table->string('social_media', 255)->nullable();
            $table->string('contact_name', 100);
            $table->string('contact_email', 100);
            $table->string('contact_phone', 20);
            $table->string('status', 20)->default('pending'); // pending, approved, rejected
            $table->text('admin_notes')->nullable();
            $table->unsignedBigInteger('reviewed_by')->nullable(); // FK ke users (admin)
            $table->timestamp('reviewed_at')->nullable();
            $table->uuid('destination_id')->nullable(); // diisi saat approved (link ke destination yg dibuat)
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            $table->foreign('reviewed_by')->references('id')->on('users')->onDelete('set null');
        });

        // 4. Ticket Packages (Jenis/Paket Tiket per Destinasi Partner)
        Schema::create('ticket_packages', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('destination_id');
            $table->string('title', 100); // "Tiket Dewasa", "Tiket Anak", "Paket Keluarga"
            $table->string('nationality_type', 10)->default('WNI'); // WNI, WNA
            $table->string('day_type', 15)->default('ALL'); // ALL, WEEKDAY, WEEKEND, HIGH_SEASON
            $table->decimal('price', 12, 2);
            $table->integer('max_per_order')->default(10);
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->foreign('destination_id')->references('id')->on('destinations')->onDelete('cascade');
        });

        // 5. Change Requests (Pengajuan Perubahan Data/Harga oleh Pengelola)
        Schema::create('change_requests', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('destination_id');
            $table->unsignedBigInteger('requested_by'); // FK ke users (pengelola)
            $table->string('request_type', 30); // price_change, status_change, info_update
            $table->string('field_name', 80)->nullable(); // nama field yang diminta berubah
            $table->text('old_value')->nullable();
            $table->text('new_value')->nullable();
            $table->text('reason')->nullable();
            $table->string('status', 20)->default('pending'); // pending, approved, rejected
            $table->text('admin_notes')->nullable();
            $table->unsignedBigInteger('reviewed_by')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();

            $table->foreign('destination_id')->references('id')->on('destinations')->onDelete('cascade');
            $table->foreign('requested_by')->references('id')->on('users')->onDelete('cascade');
            $table->foreign('reviewed_by')->references('id')->on('users')->onDelete('set null');
        });

        // 6. Orders (Pemesanan Tiket)
        Schema::create('orders', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('invoice_number', 40)->unique(); // INV-2026-XXXXXX
            $table->unsignedBigInteger('user_id')->nullable(); // FK ke users (customer) - nullable untuk guest
            $table->uuid('destination_id')->nullable();
            $table->uuid('package_id')->nullable();
            $table->string('visitor_name', 100);
            $table->string('visitor_email', 100);
            $table->string('visitor_phone', 20)->nullable();
            $table->date('visit_date');
            $table->integer('quantity')->default(1);
            $table->decimal('unit_price', 12, 2)->nullable();
            $table->decimal('subtotal', 12, 2)->default(0);
            $table->decimal('platform_fee', 12, 2)->default(0); // 5%
            $table->decimal('partner_share', 12, 2)->default(0); // 95%
            $table->decimal('total_amount', 12, 2);
            $table->string('payment_status', 20)->default('PENDING'); // PENDING, PAID, EXPIRED, FAILED, CANCELLED, REFUNDED
            $table->string('midtrans_transaction_id', 100)->nullable();
            $table->string('midtrans_snap_token', 255)->nullable();
            $table->string('payment_type', 30)->nullable(); // qris, gopay, bank_transfer
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->onDelete('set null');
            $table->foreign('destination_id')->references('id')->on('destinations')->onDelete('set null');
            $table->foreign('package_id')->references('id')->on('ticket_packages')->onDelete('set null');
        });

        // 6b. Order Items (Rincian Jenis Tiket: 1 Pesanan bisa multi-jenis tiket)
        Schema::create('order_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('order_id');
            $table->uuid('ticket_package_id');
            $table->integer('quantity')->default(1);
            $table->decimal('unit_price', 12, 2);
            $table->decimal('subtotal', 12, 2);
            $table->timestamps();

            $table->foreign('order_id')->references('id')->on('orders')->onDelete('cascade');
            $table->foreign('ticket_package_id')->references('id')->on('ticket_packages')->onDelete('cascade');
        });

        // 7. Tickets (1 Orang = 1 Tiket = 1 Dynamic QR Code Unik)
        Schema::create('tickets', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('order_id');
            $table->uuid('destination_id')->nullable();
            $table->uuid('ticket_package_id')->nullable();
            $table->string('ticket_type_title', 100)->nullable(); // contoh: "Tiket Anak (WNI)", "Tiket Dewasa (WNI)"
            $table->string('ticket_code', 40)->unique(); // WISA-XXXX-XXXX
            $table->string('qr_seed_secret', 64); // HMAC seed rahasia untuk dynamic QR
            $table->string('visitor_name', 100);
            $table->date('valid_date');
            $table->string('status', 20)->default('ISSUED'); // ISSUED, USED, EXPIRED, CANCELLED
            $table->timestamp('used_at')->nullable();
            $table->timestamps();

            $table->foreign('order_id')->references('id')->on('orders')->onDelete('cascade');
            $table->foreign('destination_id')->references('id')->on('destinations')->onDelete('set null');
            $table->foreign('ticket_package_id')->references('id')->on('ticket_packages')->onDelete('set null');
        });

        // 8. Gate Logs (Log Scan QR di Pintu Masuk)
        Schema::create('gate_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('ticket_code', 40);
            $table->uuid('destination_id')->nullable();
            $table->unsignedBigInteger('gate_officer_id')->nullable(); // FK ke users (pengelola)
            $table->timestamp('scan_timestamp')->useCurrent();
            $table->string('validation_status', 30); // ACCEPTED, REJECTED_*
            $table->string('rejection_reason', 100)->nullable();
            $table->boolean('is_offline_sync')->default(false);
            $table->timestamps();

            $table->foreign('destination_id')->references('id')->on('destinations')->onDelete('set null');
            $table->foreign('gate_officer_id')->references('id')->on('users')->onDelete('set null');
        });

        // 9. Payouts (Settlement/Pencatatan Payout Partner)
        Schema::create('payouts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->unsignedBigInteger('user_id'); // FK ke users (pengelola partner)
            $table->uuid('destination_id')->nullable(); // FK ke destinations
            $table->decimal('amount', 12, 2);
            $table->string('status', 20)->default('pending'); // pending, processing, paid, failed
            $table->text('notes')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            $table->foreign('destination_id')->references('id')->on('destinations')->onDelete('set null');
        });

        // 10. Personal Access Tokens (Sanctum)
        Schema::create('personal_access_tokens', function (Blueprint $table) {
            $table->id();
            $table->morphs('tokenable');
            $table->string('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payouts');
        Schema::dropIfExists('gate_logs');
        Schema::dropIfExists('tickets');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('change_requests');
        Schema::dropIfExists('ticket_packages');
        Schema::dropIfExists('partner_applications');
        Schema::dropIfExists('destinations');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
        Schema::dropIfExists('personal_access_tokens');
    }
};
