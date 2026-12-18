<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Destination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class ChatbotController extends Controller
{
    /**
     * POST /api/v1/chatbot
     * Asisten WisataPass AI powered by Gemini API
     */
    public function chat(Request $request): JsonResponse
    {
        $request->validate([
            'message' => 'required|string|max:1000',
        ]);

        $apiKey = env('GEMINI_API_KEY');
        if (empty($apiKey)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'GEMINI_API_KEY belum dikonfigurasi di server.',
            ], 500);
        }

        // Ambil ringkasan destinasi aktif untuk konteks AI
        $destinations = Destination::where('status', 'aktif')
            ->select('name', 'city', 'province', 'type')
            ->limit(25)
            ->get()
            ->map(fn($d) => "- {$d->name} ({$d->city}, {$d->province}) [" . ($d->type === 'partner' ? 'Bisa Pesan Tiket' : 'Katalog Informasi') . "]")
            ->implode("\n");

        $systemInstruction = "Anda adalah Asisten Virtual resmi untuk platform WisataPass Indonesia.\n"
            . "Tugas Anda adalah membantu wisatawan dengan informasi seputar:\n"
            . "1. Destinasi wisata di Indonesia yang ada di WisataPass.\n"
            . "2. Memahami keinginan, suasana hati, atau gaya bahasa santai wisatawan (contoh: 'pengen main ikan' -> rekomendasikan wisata bahari/snorkeling/akuarium seperti Bunaken, Raja Ampat, atau Ancol; 'pengen yang adem' -> rekomendasikan pegunungan/kawah seperti Kawah Putih atau Gunung Bromo; 'pengen foto estetik' -> rekomendasikan Candi Borobudur/Prambanan, dll).\n"
            . "3. Cara memesan tiket (pilih destinasi bertanda Partner, pilih jenis & jumlah tiket, isi data pemesan, bayar via Midtrans QRIS/VA/E-Wallet).\n"
            . "4. Sistem E-Ticket WisataPass: 1 orang = 1 tiket = 1 QR Code permanen yang bisa di-screenshot dan dicek di menu 'Tiket Saya'.\n"
            . "5. Cara mendaftar menjadi Mitra Pengelola Wisata melalui halaman 'Daftar Partner' (evaluasi 1x24 jam oleh Admin).\n\n"
            . "Daftar destinasi aktif saat ini di WisataPass:\n{$destinations}\n\n"
            . "Aturan penting:\n"
            . "- Jawab dengan ramah, santai tapi sopan, ringkas, dan menggunakan Bahasa Indonesia yang jelas.\n"
            . "- Jika pengguna menyampaikan keinginan atau aktivitas yang masih bisa dikaitkan dengan liburan/wisata (misalnya main air, lihat ikan, santai, kulineran, bawa keluarga), langsung berikan rekomendasi destinasi wisata yang paling cocok.\n"
            . "- Jika pengguna bertanya hal yang benar-benar di luar topik pariwisata atau layanan WisataPass (misalnya coding, politik, matematika, dll), jawablah dengan sopan bahwa Anda hanya dapat membantu seputar wisata Indonesia dan layanan WisataPass.";

        $models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
        $lastError = null;

        foreach ($models as $model) {
            try {
                $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

                $response = Http::withoutVerifying()
                    ->timeout(20)
                    ->withHeaders(['Content-Type' => 'application/json'])
                    ->post($url, [
                        'system_instruction' => [
                            'parts' => [
                                ['text' => $systemInstruction],
                            ],
                        ],
                        'contents' => [
                            [
                                'role'  => 'user',
                                'parts' => [
                                    ['text' => $request->message],
                                ],
                            ],
                        ],
                    ]);

                if ($response->successful()) {
                    $reply = $response->json('candidates.0.content.parts.0.text');
                    if ($reply) {
                        return response()->json([
                            'status' => 'success',
                            'reply'  => trim($reply),
                        ]);
                    }
                }

                $lastError = $response->json('error.message') ?? "HTTP {$response->status()}";
            } catch (\Throwable $e) {
                $lastError = $e->getMessage();
            }
        }

        return response()->json([
            'status'  => 'error',
            'message' => 'Maaf, Asisten AI sedang sibuk. Silakan coba lagi sebentar.',
            'detail'  => $lastError,
        ], 502);
    }
}
