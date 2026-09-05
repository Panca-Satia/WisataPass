<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use App\Models\Order;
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
        $orders = Order::with(['destination:id,name,image_url,city,province', 'package:id,title', 'tickets'])
            ->where('user_id', $request->user()->id)
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        return response()->json($orders);
    }

    /**
     * GET /api/v1/customer/orders/{id}
     * Customer: Detail pesanan + tiket + QR
     */
    public function show(Request $request, string $id)
    {
        $order = Order::with(['destination', 'package', 'tickets'])
            ->where('user_id', $request->user()->id)
            ->findOrFail($id);

        // Attach dynamic QR payload ke setiap tiket (hanya jika PAID)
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
     * Customer: Buat pesanan baru (hanya untuk destinasi partner)
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'destination_id' => 'required|uuid|exists:destinations,id',
            'package_id'     => 'required|uuid|exists:ticket_packages,id',
            'visit_date'     => 'required|date|after_or_equal:today',
            'quantity'       => 'required|integer|min:1|max:10',
            'visitor_name'   => 'required|string|max:100',
            'visitor_email'  => 'required|email|max:100',
            'visitor_phone'  => 'nullable|string|max:20',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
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

        // Validasi: package harus milik destinasi ini
        $package = TicketPackage::where('id', $request->package_id)
            ->where('destination_id', $request->destination_id)
            ->where('is_active', true)
            ->first();

        if (!$package) {
            return response()->json(['message' => 'Paket tiket tidak tersedia.'], 422);
        }

        // Validasi: max per order
        if ($request->quantity > $package->max_per_order) {
            return response()->json([
                'message' => "Maksimal {$package->max_per_order} tiket per pesanan untuk paket ini.",
            ], 422);
        }

        DB::beginTransaction();
        try {
            $subtotal = $package->price * $request->quantity;
            $fees     = Order::calculateFees($subtotal);

            $order = Order::create([
                'user_id'        => $request->user()->id,
                'destination_id' => $request->destination_id,
                'package_id'     => $request->package_id,
                'visitor_name'   => $request->visitor_name,
                'visitor_email'  => $request->visitor_email,
                'visitor_phone'  => $request->visitor_phone,
                'visit_date'     => $request->visit_date,
                'quantity'       => $request->quantity,
                'unit_price'     => $package->price,
                'subtotal'       => $subtotal,
                'platform_fee'   => $fees['platform_fee'],
                'partner_share'  => $fees['partner_share'],
                'total_amount'   => $fees['total_amount'],
                'payment_status' => 'PENDING',
            ]);

            DB::commit();

            return response()->json([
                'message'        => 'Pesanan berhasil dibuat. Silakan lanjutkan ke pembayaran.',
                'order_id'       => $order->id,
                'invoice_number' => $order->invoice_number,
                'total_amount'   => $order->total_amount,
                'payment_status' => 'PENDING',
                // TODO: tambahkan Midtrans snap_token di sini saat payment terintegrasi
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
