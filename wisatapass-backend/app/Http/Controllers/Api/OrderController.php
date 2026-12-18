<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Ticket;
use App\Models\TicketPackage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class OrderController extends Controller
{
    /**
     * GET /api/v1/customer/orders
     * Customer: Lihat riwayat pesanan sendiri
     */
    public function index(Request $request)
    {
        $userId = $request->user()?->id;
        $email  = $request->visitor_email ?? $request->user()?->email;

        $orders = Order::with([
                'destination:id,name,image_url,city,province',
                'package:id,title',
                'items.ticketPackage:id,title,nationality_type,day_type,price',
                'tickets'
            ])
            ->when($userId, fn($q) => $q->where('user_id', $userId))
            ->when(!$userId && $email, fn($q) => $q->where('visitor_email', $email))
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        return response()->json([
            'status' => 'success',
            'data'   => $orders->items(),
            'pagination' => [
                'current_page' => $orders->currentPage(),
                'last_page'    => $orders->lastPage(),
                'total'        => $orders->total(),
            ]
        ]);
    }

    /**
     * GET /api/v1/orders/by-email
     * Guest / Public lookup riwayat pesanan berdasarkan email
     */
    public function indexByEmail(Request $request)
    {
        $request->validate(['email' => 'required|email']);

        $orders = Order::with([
                'destination:id,name,image_url,city,province',
                'package:id,title',
                'items.ticketPackage:id,title,nationality_type,day_type,price',
                'tickets'
            ])
            ->where('visitor_email', $request->email)
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        return response()->json([
            'status' => 'success',
            'data'   => $orders->items(),
            'pagination' => [
                'current_page' => $orders->currentPage(),
                'last_page'    => $orders->lastPage(),
                'total'        => $orders->total(),
            ]
        ]);
    }

    /**
     * GET /api/v1/customer/orders/{id}
     * Customer: Detail pesanan + tiket + QR (1 Orang = 1 Tiket = 1 Dynamic QR)
     */
    public function show(Request $request, string $id)
    {
        $order = Order::with([
                'destination',
                'package',
                'items.ticketPackage',
                'tickets'
            ])
            ->where(function ($q) use ($request) {
                if ($request->user()) {
                    $q->where('user_id', $request->user()->id);
                }
            })
            ->findOrFail($id);

        // Attach dynamic QR payload ke setiap tiket individual (1 tiket = 1 orang = 1 QR)
        if ($order->payment_status === 'PAID') {
            $order->tickets->transform(function ($ticket) {
                $ticket->qr_payload = $ticket->generateQrPayload();
                $ticket->qr_expires_in = 30 - (time() % 30); // seconds until next rotation
                return $ticket;
            });
        }

        return response()->json($order);
    }

    /**
     * POST /api/v1/customer/orders
     * Customer: Buat pesanan baru (Mendukung Multi-Jenis Tiket dalam 1 Order)
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'destination_id'     => 'required|uuid|exists:destinations,id',
            'visit_date'         => 'required|date|after_or_equal:today',
            'visitor_name'       => 'required|string|max:100',
            'visitor_email'      => 'required|email|max:100',
            'visitor_phone'      => 'nullable|string|max:20',
            // Multi-ticket support (accept both package_id and ticket_package_id)
            'items'                        => 'nullable|array|min:1',
            'items.*.package_id'           => 'nullable|uuid',
            'items.*.ticket_package_id'    => 'nullable|uuid',
            'items.*.quantity'             => 'required_with:items|integer|min:1|max:20',
            // Single ticket fallback
            'package_id'         => 'nullable|uuid|exists:ticket_packages,id',
            'quantity'           => 'nullable|integer|min:1|max:20',
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Data tidak valid.', 'errors' => $validator->errors()], 422);
        }

        // Validasi: destinasi harus partner dan aktif
        $destination = Destination::where('id', $request->destination_id)
            ->where('type', 'partner')
            ->where('status', 'aktif')
            ->first();

        if (!$destination) {
            return response()->json([
                'message' => 'Destinasi ini tidak tersedia untuk pemesanan tiket. Hanya wisata partner yang bisa dipesan.',
            ], 422);
        }

        // Tentukan list items yang dipesan (normalize package_id / ticket_package_id)
        $rawItems = $request->items;
        if (!empty($rawItems)) {
            $rawItems = array_map(function ($item) {
                if (empty($item['package_id']) && !empty($item['ticket_package_id'])) {
                    $item['package_id'] = $item['ticket_package_id'];
                }
                return $item;
            }, $rawItems);
        }

        if (empty($rawItems)) {

            if (!$request->package_id || !$request->quantity) {
                return response()->json(['message' => 'Silakan pilih minimal 1 jenis tiket.'], 422);
            }
            $rawItems = [
                ['package_id' => $request->package_id, 'quantity' => (int)$request->quantity]
            ];
        }

        // Hitung rincian per item dan validasi paket tiket
        $itemsData = [];
        $totalQuantity = 0;
        $subtotal = 0;
        $firstPackageId = null;

        foreach ($rawItems as $item) {
            $qty = (int)($item['quantity'] ?? 1);
            if ($qty <= 0) continue;

            $package = TicketPackage::where('id', $item['package_id'])
                ->where('destination_id', $request->destination_id)
                ->where('is_active', true)
                ->first();

            if (!$package) {
                return response()->json([
                    'message' => 'Salah satu jenis tiket yang dipilih tidak valid atau tidak aktif.',
                ], 422);
            }

            if ($qty > $package->max_per_order) {
                return response()->json([
                    'message' => "Maksimal {$package->max_per_order} tiket untuk {$package->title}.",
                ], 422);
            }

            $itemSubtotal = $package->price * $qty;
            $subtotal += $itemSubtotal;
            $totalQuantity += $qty;

            if (!$firstPackageId) {
                $firstPackageId = $package->id;
            }

            $itemsData[] = [
                'package_id'  => $package->id,
                'title'       => $package->title,
                'unit_price'  => $package->price,
                'quantity'    => $qty,
                'subtotal'    => $itemSubtotal,
            ];
        }

        if ($totalQuantity <= 0) {
            return response()->json(['message' => 'Silakan pilih kuantitas tiket yang valid.'], 422);
        }

        DB::beginTransaction();
        try {
            // Kunci baris destinasi selama transaksi agar tidak terjadi overbooking saat pembelian bersamaan
            $lockedDestination = Destination::where('id', $request->destination_id)
                ->lockForUpdate()
                ->first();

            $dailyQuota = (int) ($lockedDestination->daily_quota ?? 500);
            $bookedToday = (int) Order::where('destination_id', $request->destination_id)
                ->whereDate('visit_date', $request->visit_date)
                ->whereIn('payment_status', ['PAID', 'PENDING'])
                ->sum('quantity');

            if (($bookedToday + $totalQuantity) > $dailyQuota) {
                DB::rollBack();
                $remaining = max(0, $dailyQuota - $bookedToday);
                return response()->json([
                    'message' => "Maaf, kuota tiket pada tanggal tersebut tidak mencukupi. Sisa kuota: {$remaining} tiket.",
                ], 422);
            }

            $fees = Order::calculateFees($subtotal);

            // Tentukan user_id: dari authenticated user atau cari user berdasarkan email
            $userId = $request->user()?->id;
            if (!$userId) {
                $existingUser = \App\Models\User::where('email', $request->visitor_email)->first();
                if ($existingUser) {
                    $userId = $existingUser->id;
                }
            }

            $order = Order::create([
                'user_id'        => $userId,
                'destination_id' => $request->destination_id,
                'package_id'     => $firstPackageId,
                'visitor_name'   => $request->visitor_name,
                'visitor_email'  => $request->visitor_email,
                'visitor_phone'  => $request->visitor_phone,
                'visit_date'     => $request->visit_date,
                'quantity'       => $totalQuantity,
                'unit_price'     => count($itemsData) === 1 ? $itemsData[0]['unit_price'] : null,
                'subtotal'       => $subtotal,
                'platform_fee'   => $fees['platform_fee'],
                'partner_share'  => $fees['partner_share'],
                'total_amount'   => $fees['total_amount'],
                'payment_status' => 'PAID',
                'paid_at'        => now(),
            ]);

            // Buat record order_items untuk setiap jenis tiket
            foreach ($itemsData as $item) {
                OrderItem::create([
                    'order_id'          => $order->id,
                    'ticket_package_id' => $item['package_id'],
                    'quantity'          => $item['quantity'],
                    'unit_price'        => $item['unit_price'],
                    'subtotal'          => $item['subtotal'],
                ]);
            }

            // Langsung terbitkan tiket individu (1 Orang = 1 Tiket = 1 QR Permanen)
            foreach ($itemsData as $item) {
                for ($i = 0; $i < $item['quantity']; $i++) {
                    Ticket::create([
                        'order_id'          => $order->id,
                        'destination_id'    => $request->destination_id,
                        'ticket_package_id' => $item['package_id'],
                        'ticket_type_title' => $item['title'],
                        'visitor_name'      => $request->visitor_name,
                        'valid_date'        => $request->visit_date,
                        'status'            => 'ISSUED',
                    ]);
                }
            }

            DB::commit();

            // Masukkan proses notifikasi/log ke Laravel Queue (antrian belakang layar)
            \App\Jobs\ProcessOrderNotificationJob::dispatch($order->id);

            // Load tickets untuk response
            $order->load('tickets');

            // Generate Midtrans Snap Token
            $destination = \App\Models\Destination::find($request->destination_id);
            $midtransService = new \App\Services\MidtransService();
            $snapData = $destination ? $midtransService->createSnapTransaction($order, $destination) : null;

            return response()->json([
                'message'        => 'Pembayaran berhasil! Tiket Anda telah diterbitkan.',
                'order_id'       => $order->id,
                'invoice_number' => $order->invoice_number,
                'total_amount'   => $order->total_amount,
                'total_quantity' => $totalQuantity,
                'items'          => $itemsData,
                'payment_status' => 'PAID',
                'tickets'        => $order->tickets,
                'snap_token'     => $snapData['snap_token'] ?? null,
                'client_key'     => $snapData['client_key'] ?? env('MIDTRANS_CLIENT_KEY', 'Mid-client-HsDZbcV2z_7s6nX_'),
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Gagal membuat pesanan.', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * POST /api/v1/customer/orders/{id}/cancel
     * Customer: Batalkan pesanan (hanya PENDING)
     */
    public function cancel(Request $request, string $id)
    {
        $order = Order::where('user_id', $request->user()->id)->findOrFail($id);

        if ($order->payment_status !== 'PENDING') {
            return response()->json([
                'message' => 'Pesanan yang sudah dibayar tidak bisa dibatalkan melalui sistem. Hubungi admin WisataPass.',
            ], 422);
        }

        $order->update(['payment_status' => 'CANCELLED']);

        // Batalkan semua tiket terkait (jika ada)
        $order->tickets()->update(['status' => 'CANCELLED']);

        return response()->json(['message' => 'Pesanan berhasil dibatalkan.']);
    }

    /**
     * DELETE /api/v1/customer/orders/{id}
     * Customer: Hapus pesanan & tiket terkait (sementara untuk bersih-bersih data)
     */
    public function destroy(Request $request, string $id)
    {
        $order = Order::where('user_id', $request->user()->id)->findOrFail($id);
        $order->tickets()->delete();
        $order->items()->delete();
        $order->delete();

        return response()->json(['message' => 'Pesanan dan tiket berhasil dihapus.']);
    }

    // ==========================================
    // PENGELOLA ENDPOINTS
    // ==========================================

    /**
     * GET /api/v1/pengelola/orders
     * Pengelola: Lihat semua transaksi di destinasinya
     */
    public function pengelolaOrders(Request $request)
    {
        $destinationIds = Destination::where('pengelola_id', $request->user()->id)->pluck('id');

        $orders = Order::with(['destination:id,name', 'package:id,title', 'customer:id,name,email'])
            ->whereIn('destination_id', $destinationIds)
            ->when($request->payment_status, fn($q) => $q->where('payment_status', $request->payment_status))
            ->when($request->date, fn($q) => $q->where('visit_date', $request->date))
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return response()->json($orders);
    }

    /**
     * GET /api/v1/pengelola/revenue-summary
     * Pengelola: Ringkasan pendapatan (90% dari total)
     */
    public function revenueSummary(Request $request)
    {
        $destinationIds = Destination::where('pengelola_id', $request->user()->id)->pluck('id');

        $summary = Order::whereIn('destination_id', $destinationIds)
            ->where('payment_status', 'PAID')
            ->selectRaw('
                COUNT(*) as total_orders,
                SUM(quantity) as total_tickets,
                SUM(total_amount) as gross_revenue,
                SUM(platform_fee) as platform_fee_total,
                SUM(partner_share) as net_revenue
            ')
            ->first();

        $percentage = (float) config('wisatapass.platform_fee_percentage', 5);
        $partnerSharePercentage = 100 - $percentage;

        return response()->json([
            'summary'           => $summary,
            'commission_rate'   => $percentage . '%',
            'partner_share_rate'=> $partnerSharePercentage . '%',
            'note'              => "Net revenue adalah {$partnerSharePercentage}% dari gross setelah dikurangi komisi platform {$percentage}%.",
        ]);
    }

    // ==========================================
    // ADMIN ENDPOINTS
    // ==========================================

    /**
     * GET /api/v1/admin/orders
     * Admin: Semua transaksi platform
     */
    public function adminOrders(Request $request)
    {
        $orders = Order::with(['destination:id,name', 'package:id,title', 'customer:id,name,email'])
            ->when($request->payment_status, fn($q) => $q->where('payment_status', $request->payment_status))
            ->when($request->destination_id, fn($q) => $q->where('destination_id', $request->destination_id))
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json($orders);
    }

    /**
     * GET /api/v1/admin/platform-summary
     * Admin: Ringkasan platform
     */
    public function platformSummary()
    {
        $percentage = (float) config('wisatapass.platform_fee_percentage', 5);

        $summary = Order::where('payment_status', 'PAID')
            ->selectRaw('
                COUNT(*) as total_orders,
                SUM(quantity) as total_tickets,
                SUM(total_amount) as gross_revenue,
                SUM(platform_fee) as total_platform_fee,
                SUM(partner_share) as total_partner_disbursement
            ')
            ->first();

        $byDestination = Order::where('payment_status', 'PAID')
            ->with('destination:id,name')
            ->selectRaw('destination_id, SUM(total_amount) as revenue, SUM(platform_fee) as fee, COUNT(*) as orders')
            ->groupBy('destination_id')
            ->orderBy('revenue', 'desc')
            ->get();

        return response()->json([
            'platform_summary'   => $summary,
            'commission_rate'    => $percentage . '%',
            'by_destination'     => $byDestination,
        ]);
    }
}
