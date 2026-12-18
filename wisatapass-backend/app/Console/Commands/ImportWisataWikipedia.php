<?php

namespace App\Console\Commands;

use App\Models\Destination;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class ImportWisataWikipedia extends Command
{
    protected $signature = 'wisata:import-wikipedia {--limit=10 : Jumlah destinasi yang diimpor}';
    protected $description = 'Import data destinasi wisata Indonesia dari Wikipedia Indonesia API ke tabel destinations (type=informasi)';

    private array $curatedTitles = [
        ['title' => 'Danau Toba', 'province' => 'Sumatera Utara', 'city' => 'Samosir', 'category' => 'Alam & Petualangan'],
        ['title' => 'Gunung Bromo', 'province' => 'Jawa Timur', 'city' => 'Probolinggo', 'category' => 'Alam & Petualangan'],
        ['title' => 'Kepulauan Raja Ampat', 'province' => 'Papua Barat Daya', 'city' => 'Raja Ampat', 'category' => 'Pantai & Bahari'],
        ['title' => 'Taman Nasional Komodo', 'province' => 'Nusa Tenggara Timur', 'city' => 'Manggarai Barat', 'category' => 'Taman Nasional'],
        ['title' => 'Candi Prambanan', 'province' => 'DI Yogyakarta', 'city' => 'Sleman', 'category' => 'Budaya & Sejarah'],
        ['title' => 'Kawah Ijen', 'province' => 'Jawa Timur', 'city' => 'Banyuwangi', 'category' => 'Alam & Petualangan'],
        ['title' => 'Pantai Kuta', 'province' => 'Bali', 'city' => 'Badung', 'category' => 'Pantai & Bahari'],
        ['title' => 'Tana Toraja', 'province' => 'Sulawesi Selatan', 'city' => 'Tana Toraja', 'category' => 'Budaya & Sejarah'],
        ['title' => 'Taman Nasional Bunaken', 'province' => 'Sulawesi Utara', 'city' => 'Manado', 'category' => 'Pantai & Bahari'],
        ['title' => 'Kawah Putih', 'province' => 'Jawa Barat', 'city' => 'Bandung', 'category' => 'Alam & Petualangan'],
    ];

    public function handle(): int
    {
        $limit = (int) $this->option('limit');
        $targets = array_slice($this->curatedTitles, 0, max(1, $limit));
        $imported = 0;

        $this->info('Mengambil data destinasi wisata dari Wikipedia Indonesia API...');

        foreach ($targets as $item) {
            $title = $item['title'];

            if (Destination::where('name', $title)->exists()) {
                $this->line(" - Lewati (sudah ada): {$title}");
                continue;
            }

            try {
                $response = Http::timeout(10)
                    ->withHeaders(['User-Agent' => 'WisataPass/1.0 (https://wisatapass.id)'])
                    ->get('https://id.wikipedia.org/w/api.php', [
                        'action'      => 'query',
                        'prop'        => 'extracts|pageimages|coordinates',
                        'exintro'     => true,
                        'explaintext' => true,
                        'piprop'      => 'thumbnail',
                        'pithumbsize' => 800,
                        'titles'      => $title,
                        'format'      => 'json',
                    ]);

                if (!$response->successful()) {
                    $this->warn(" - Gagal mengambil {$title}: HTTP {$response->status()}");
                    continue;
                }

                $pages = $response->json('query.pages', []);
                $page = reset($pages);

                if (!$page || isset($page['missing'])) {
                    $this->warn(" - Halaman Wikipedia tidak ditemukan: {$title}");
                    continue;
                }

                $extract = trim((string) ($page['extract'] ?? ''));
                if (mb_strlen($extract) > 600) {
                    $extract = mb_substr($extract, 0, 597) . '...';
                }

                $imageUrl = $page['thumbnail']['source']
                    ?? 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80';

                $mapsUrl = 'https://maps.google.com/?q=' . urlencode($title . ' ' . $item['city']);
                if (!empty($page['coordinates'][0]['lat']) && !empty($page['coordinates'][0]['lon'])) {
                    $lat = $page['coordinates'][0]['lat'];
                    $lon = $page['coordinates'][0]['lon'];
                    $mapsUrl = "https://maps.google.com/?q={$lat},{$lon}";
                }

                $is24Hours = in_array($item['category'], ['Pantai & Bahari', 'Alam & Petualangan'], true)
                    && !str_contains($title, 'Kawah Putih');

                Destination::create([
                    'name'            => $title,
                    'province'        => $item['province'],
                    'city'            => $item['city'],
                    'category'        => $item['category'],
                    'description'     => $extract ?: "Destinasi wisata populer {$title} di {$item['city']}, {$item['province']}.",
                    'address'         => "{$item['city']}, {$item['province']}",
                    'operating_hours' => $is24Hours ? '24 Jam' : '08:00 - 17:00 WIB',
                    'maps_url'        => $mapsUrl,
                    'image_url'       => $imageUrl,
                    'status'          => 'aktif',
                    'type'            => 'informasi',
                    'rating'          => 4.8,
                    'reviews_count'   => rand(120, 950),
                ]);

                $this->info(" + Berhasil impor: {$title}");
                $imported++;
            } catch (\Throwable $e) {
                $this->error(" - Error {$title}: " . $e->getMessage());
            }
        }

        $this->info("Selesai! Total destinasi baru diimpor: {$imported}");
        return self::SUCCESS;
    }
}
