<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use Illuminate\Http\JsonResponse;

class DestinationController extends Controller
{
    /**
     * Get list of destinations with packages and attractions.
     */
    public function index(): JsonResponse
    {
        $destinations = Destination::with(['packages', 'attractions'])->get();

        // Map database model fields to match our exact frontend format requirements
        $mappedData = $destinations->map(function ($dest) {
            return [
                'id' => $dest->id,
                'name' => $dest->name,
                'province' => $dest->province,
                'city' => $dest->city,
                'category' => $dest->category,
                'rating' => (float) $dest->rating,
                'reviews_count' => $dest->reviews_count,
                'image' => $dest->image_url,
                'description' => $dest->description,
                'operating_hours' => $dest->operating_hours,
                'attractions' => $dest->attractions->map(function ($att) {
                    return [
                        'id' => $att->id,
                        'name' => $att->name,
                        'code' => $att->gate_code,
                    ];
                }),
                'packages' => $dest->packages->map(function ($pkg) {
                    return [
                        'id' => $pkg->id,
                        'title' => $pkg->title,
                        'nationality' => $pkg->nationality_type,
                        'day_type' => $pkg->day_type,
                        'price' => (int) $pkg->price,
                        'validity' => $pkg->validity_description,
                    ];
                }),
                'slots' => $dest->packages->flatMap(function ($pkg) {
                    return $pkg->slots->map(function ($slot) {
                        return [
                            'id' => $slot->id,
                            'time' => substr($slot->start_time, 0, 5) . ' - ' . substr($slot->end_time, 0, 5) . ' WIB',
                            'total_quota' => $slot->total_quota,
                            'booked_quota' => $slot->booked_quota,
                        ];
                    });
                })->values()->all(),
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => $mappedData
        ]);
    }

    /**
     * Show details of a single destination.
     */
    public function show(string $id): JsonResponse
    {
        $dest = Destination::with(['packages.slots', 'attractions'])->find($id);

        if (!$dest) {
            return response()->json([
                'status' => 'error',
                'message' => 'Destination not found'
            ], 404);
        }

        // Parse slots from packages
        $slots = [];
        foreach ($dest->packages as $pkg) {
            foreach ($pkg->slots as $slot) {
                $slots[] = [
                    'id' => $slot->id,
                    'time' => substr($slot->start_time, 0, 5) . ' - ' . substr($slot->end_time, 0, 5) . ' WIB',
                    'total_quota' => $slot->total_quota,
                    'booked_quota' => $slot->booked_quota
                ];
            }
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'id' => $dest->id,
                'name' => $dest->name,
                'province' => $dest->province,
                'city' => $dest->city,
                'category' => $dest->category,
                'rating' => (float) $dest->rating,
                'reviews_count' => $dest->reviews_count,
                'image' => $dest->image_url,
                'description' => $dest->description,
                'operating_hours' => $dest->operating_hours,
                'attractions' => $dest->attractions->map(fn($att) => [
                    'id' => $att->id,
                    'name' => $att->name,
                    'code' => $att->gate_code
                ]),
                'packages' => $dest->packages->map(fn($pkg) => [
                    'id' => $pkg->id,
                    'title' => $pkg->title,
                    'nationality' => $pkg->nationality_type,
                    'day_type' => $pkg->day_type,
                    'price' => (int) $pkg->price,
                    'validity' => $pkg->validity_description
                ]),
                'slots' => $slots
            ]
        ]);
    }
}
