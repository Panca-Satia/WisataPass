<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Tenants (Pengelola Wisata SaaS)
        Schema::create('tenants', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name', 100);
            $table->string('subdomain', 50)->unique();
            $table->string('custom_domain', 100)->unique()->nullable();
            $table->text('midtrans_server_key')->nullable();
            $table->text('midtrans_client_key')->nullable();
            $table->string('midtrans_merchant_id', 50)->nullable();
            $table->string('theme_color', 10)->default('#10B981');
            $table->timestamps();
        });

        // Add tenant_id relation to users table if not exists
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                $table->uuid('tenant_id')->nullable()->after('id');
                $table->string('role', 20)->default('CUSTOMER')->after('password'); // SUPERADMIN, TENANT_ADMIN, CASHIER, GATE_OFFICER, CUSTOMER
            });
        }

        // 2. Destinations
        Schema::create('destinations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('tenant_id');
            $table->string('name', 100);
            $table->string('province', 50);
            $table->string('city', 50);
            $table->string('category', 50);
            $table->text('description')->nullable();
            $table->string('operating_hours', 100);
            $table->text('image_url')->nullable();
            $table->decimal('rating', 2, 1)->default(4.8);
            $table->integer('reviews_count')->default(0);
            $table->timestamps();

            $table->foreign('tenant_id')->references('id')->on('tenants')->onDelete('cascade');
        });

        // 3. Attractions (Sub-wahana)
        Schema::create('attractions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('destination_id');
            $table->string('name', 100);
            $table->string('gate_code', 30)->unique();
            $table->timestamps();

            $table->foreign('destination_id')->references('id')->on('destinations')->onDelete('cascade');
        });

        // 4. Ticket Packages
        Schema::create('ticket_packages', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('destination_id');
            $table->string('title', 100);
            $table->string('nationality_type', 10)->default('WNI'); // WNI, WNA
            $table->string('day_type', 15)->default('REGULAR'); // REGULAR, WEEKEND, HIGH_SEASON
            $table->decimal('price', 12, 2);
            $table->text('validity_description')->nullable();
            $table->timestamps();

            $table->foreign('destination_id')->references('id')->on('destinations')->onDelete('cascade');
        });

        // 5. Quota Slots
        Schema::create('quota_slots', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('ticket_package_id');
            $table->date('slot_date');
            $table->time('start_time');
            $table->time('end_time');
            $table->integer('total_quota');
            $table->integer('booked_quota')->default(0);
            $table->timestamps();

            $table->foreign('ticket_package_id')->references('id')->on('ticket_packages')->onDelete('cascade');
        });

        // 6. Orders
        Schema::create('orders', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('tenant_id')->nullable();
            $table->uuid('destination_id')->nullable();
            $table->uuid('package_id')->nullable();
            $table->uuid('slot_id')->nullable();
            $table->string('visitor_name', 100);
            $table->string('visitor_email', 100);
            $table->string('visitor_phone', 20)->nullable();
            $table->integer('quantity')->default(1);
            $table->decimal('total_amount', 12, 2);
            $table->string('payment_status', 20)->default('PENDING'); // PENDING, PAID, EXPIRED, FAILED, CANCELLED
            $table->string('midtrans_transaction_id', 100)->nullable();
            $table->string('midtrans_snap_token', 100)->nullable();
            $table->string('payment_type', 30)->nullable(); // qris, gopay, bank_transfer, cash_pos
            $table->timestamps();

            $table->foreign('tenant_id')->references('id')->on('tenants')->onDelete('set null');
            $table->foreign('destination_id')->references('id')->on('destinations')->onDelete('set null');
            $table->foreign('package_id')->references('id')->on('ticket_packages')->onDelete('set null');
            $table->foreign('slot_id')->references('id')->on('quota_slots')->onDelete('set null');
        });

        // 7. Tickets
        Schema::create('tickets', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('order_id');
            $table->uuid('destination_id')->nullable();
            $table->string('ticket_code', 30)->unique();
            $table->string('qr_seed_secret', 64);
            $table->string('visitor_name', 100);
            $table->string('status', 20)->default('ISSUED'); // ISSUED, CHECKED_IN, EXPIRED, CANCELLED
            $table->date('valid_date');
            $table->timestamps();

            $table->foreign('order_id')->references('id')->on('orders')->onDelete('cascade');
            $table->foreign('destination_id')->references('id')->on('destinations')->onDelete('set null');
        });

        // 8. Gate Access Logs
        Schema::create('gate_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('ticket_code', 30);
            $table->uuid('attraction_id')->nullable();
            $table->uuid('gate_officer_user_id')->nullable();
            $table->timestamp('scan_timestamp')->useCurrent();
            $table->string('validation_status', 20); // ACCEPTED, REJECTED_EXPIRED, REJECTED_ALREADY_USED, REJECTED_NOT_FOUND
            $table->boolean('is_synced_offline')->default(false);
            $table->timestamps();

            $table->foreign('ticket_code')->references('ticket_code')->on('tickets')->onDelete('cascade');
            $table->foreign('attraction_id')->references('id')->on('attractions')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('gate_logs');
        Schema::dropIfExists('tickets');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('quota_slots');
        Schema::dropIfExists('ticket_packages');
        Schema::dropIfExists('attractions');
        Schema::dropIfExists('destinations');
        Schema::dropIfExists('tenants');
    }
};
