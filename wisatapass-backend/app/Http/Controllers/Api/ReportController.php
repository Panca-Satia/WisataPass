<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Destination;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ReportController extends Controller
{
    /**
     * Dashboard Analytics & Revenue Summary for Tenant Admin & Superadmin.
     */
    public function dashboard(Request $request): JsonResponse
    {
        $user = $request->user();
        $range = $request->input('range', 'this_month');
        $destinationId = $request->input('destination_id');

        // Determine Date Range
        $now = Carbon::now();
        switch ($range) {
            case 'today':
                $startDate = $now->copy()->startOfDay();
                $endDate = $now->copy()->endOfDay();
                break;
            case 'this_week':
                $startDate = $now->copy()->startOfWeek();
                $endDate = $now->copy()->endOfWeek();
                break;
            case 'this_year':
                $startDate = $now->copy()->startOfYear();
                $endDate = $now->copy()->endOfYear();
                break;
            case 'this_month':
            default:
                $startDate = $now->copy()->startOfMonth();
                $endDate = $now->copy()->endOfMonth();
                break;
        }

        // Base Query scoped by tenant
        $query = Order::where('payment_status', 'PAID')
            ->whereBetween('created_at', [$startDate, $endDate]);

        // Multi-Tenant Isolation
        if ($user->role !== 'SUPERADMIN') {
            $query->where('tenant_id', $user->tenant_id);
        } elseif ($request->has('tenant_id')) {
            $query->where('tenant_id', $request->input('tenant_id'));
        }

        if ($destinationId) {
            $query->where('destination_id', $destinationId);
        }

        // Key Metrics
        $totalRevenue = (float) (clone $query)->sum('total_amount');
        $totalTicketsSold = (int) (clone $query)->sum('quantity');
        $totalTransactions = (int) (clone $query)->count();

        // Payment Method Breakdown
        $paymentMethods = (clone $query)
            ->select('payment_type', DB::raw('count(*) as count'), DB::raw('sum(total_amount) as total'))
            ->groupBy('payment_type')
            ->get()
            ->map(function ($item) {
                return [
                    'type' => $item->payment_type ?? 'qris',
                    'transactions_count' => (int) $item->count,
                    'total_amount' => (float) $item->total,
                ];
            });

        // Top Destinations Breakdown
        $topDestinations = (clone $query)
            ->select('destination_id', DB::raw('sum(total_amount) as total_revenue'), DB::raw('sum(quantity) as total_tickets'))
            ->groupBy('destination_id')
            ->orderByDesc('total_revenue')
            ->get()
            ->map(function ($item) {
                $dest = Destination::find($item->destination_id);
                return [
                    'destination_id' => $item->destination_id,
                    'destination_name' => $dest ? $dest->name : 'N/A',
                    'total_revenue' => (float) $item->total_revenue,
                    'total_tickets' => (int) $item->total_tickets,
                ];
            });

        return response()->json([
            'status' => 'success',
            'data' => [
                'range' => $range,
                'period' => [
                    'start' => $startDate->toDateTimeString(),
                    'end' => $endDate->toDateTimeString(),
                ],
                'summary' => [
                    'total_revenue' => $totalRevenue,
                    'total_tickets_sold' => $totalTicketsSold,
                    'total_transactions' => $totalTransactions,
                    'average_order_value' => $totalTransactions > 0 ? round($totalRevenue / $totalTransactions, 2) : 0,
                ],
                'payment_methods' => $paymentMethods,
                'top_destinations' => $topDestinations,
            ]
        ]);
    }
}
