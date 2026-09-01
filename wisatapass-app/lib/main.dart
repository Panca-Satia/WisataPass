import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'services/totp_validator.dart';

void main() {
  runApp(const WisataPassApp());
}

class WisataPassApp extends StatelessWidget {
  const WisataPassApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'WisataPass Mobile',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark().copyWith(
        scaffoldBackgroundColor: const Color(0xFF0F172A),
        primaryColor: const Color(0xFF10B981),
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFF10B981),
          secondary: Color(0xFF3B82F6),
        ),
      ),
      home: const MainHomeScreen(),
    );
  }
}

class MainHomeScreen extends StatefulWidget {
  const MainHomeScreen({super.key});

  @override
  State<MainHomeScreen> createState() => _MainHomeScreenState();
}

class _MainHomeScreenState extends State<MainHomeScreen> {
  int _currentIndex = 0;

  final List<Widget> _screens = const [
    GateScannerScreen(),
    PosCashierScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: _screens[_currentIndex],
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _currentIndex,
        onTap: (idx) => setState(() => _currentIndex = idx),
        backgroundColor: const Color(0xFF1E293B),
        selectedItemColor: const Color(0xFF10B981),
        unselectedItemColor: Colors.white54,
        items: const [
          BottomNavigationBarItem(
            icon: Icon(Icons.qr_code_scanner),
            label: 'Gate Scanner (Offline)',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.point_of_sale),
            label: 'Kasir Loket (POS)',
          ),
        ],
      ),
    );
  }
}

/// GATE SCANNER SCREEN (OFFLINE TOTP VALIDATION ENGINE)
class GateScannerScreen extends StatefulWidget {
  const GateScannerScreen({super.key});

  @override
  State<GateScannerScreen> createState() => _GateScannerScreenState();
}

class _GateScannerScreenState extends State<GateScannerScreen> {
  final TextEditingController _qrInputController = TextEditingController();
  bool _isOffline = true;
  String _scanResultStatus = '';
  String _scanResultDetails = '';
  Color _statusColor = Colors.grey;

  // Local Seed DB Cache
  final Map<String, String> _localSeedCache = {
    'TKT-888999': 'a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0',
  };
  final Set<String> _checkedInTickets = {};

  void _processScanPayload(String qrPayload) {
    if (qrPayload.trim().isEmpty) return;

    final parts = qrPayload.trim().split(':');
    if (parts.length != 2) {
      setState(() {
        _statusColor = Colors.red;
        _scanResultStatus = '🔴 FORMAT QR CODE INVALID';
        _scanResultDetails = 'Format payload tidak sesuai standar WisataPass';
      });
      return;
    }

    final ticketCode = parts[0];
    final receivedHash = parts[1];

    if (_checkedInTickets.contains(ticketCode)) {
      setState(() {
        _statusColor = Colors.orange;
        _scanResultStatus = '⚠️ TIKET SUDAH DIGUNAKAN (ALREADY USED)';
        _scanResultDetails = 'Anti-passback: Tiket $ticketCode sudah check-in sebelumnya';
      });
      return;
    }

    final seedSecret = _localSeedCache[ticketCode];
    if (seedSecret == null) {
      setState(() {
        _statusColor = Colors.red;
        _scanResultStatus = '🔴 TIKET TIDAK DITEMUKAN';
        _scanResultDetails = 'Kode tiket $ticketCode tidak terdaftar di DB lokal';
      });
      return;
    }

    final isValid = TotpValidator.verifyOfflineQR(
      ticketCode: ticketCode,
      seedSecret: seedSecret,
      receivedHash: receivedHash,
    );

    if (isValid) {
      _checkedInTickets.add(ticketCode);
      setState(() {
        _statusColor = const Color(0xFF10B981);
        _scanResultStatus = '🟢 AKSES DITERIMA (PINTU TERBUKA)';
        _scanResultDetails = 'Tiket: $ticketCode | Validasi TOTP Offline BERHASIL';
      });
    } else {
      setState(() {
        _statusColor = Colors.red;
        _scanResultStatus = '🔴 DYNAMIC QR EXPIRED / SCREENSHOT';
        _scanResultDetails = 'Hash TOTP tidak cocok untuk jendela waktu 30 detik saat ini';
      });
    }
  }

  Future<void> _syncOfflineSeeds() async {
    try {
      final res = await http.get(Uri.parse('http://10.0.2.2:8000/api/v1/gate/sync'));
      if (res.statusCode == 200) {
        final json = jsonDecode(res.body);
        final seeds = json['active_seeds'] as List;

        for (var item in seeds) {
          _localSeedCache[item['ticket_code']] = item['seed_secret'];
        }

        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('🟢 Sync Berhasil! ${seeds.length} Seed Tiket Tersimpan di SQLite Lokal')),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('⚠️ Mode Offline: Gagal terhubung ke Server API ($e)')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Gate Access Control Scanner'),
        backgroundColor: const Color(0xFF1E293B),
        actions: [
          IconButton(
            icon: Icon(_isOffline ? Icons.wifi_off : Icons.wifi, color: _isOffline ? Colors.amber : Colors.green),
            onPressed: () => setState(() => _isOffline = !_isOffline),
          ),
          IconButton(
            icon: const Icon(Icons.sync),
            onPressed: _syncOfflineSeeds,
            tooltip: 'Sync Seed DB Lokal',
          )
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFF1E293B),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.white10),
              ),
              child: Row(
                children: [
                  Icon(_isOffline ? Icons.offline_bolt : Icons.cloud_done, color: _isOffline ? Colors.amber : Colors.green),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      _isOffline ? 'OFFLINE ENGINE ACTIVE (TOTP SHARED SEED)' : 'ONLINE SYNC ENGINE ACTIVE',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            TextField(
              controller: _qrInputController,
              decoration: InputDecoration(
                labelText: 'Simulasi Input QR Payload Scanner',
                hintText: 'Format: TKT-XXXXXX:hash...',
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                suffixIcon: IconButton(
                  icon: const Icon(Icons.qr_code_scanner),
                  onPressed: () => _processScanPayload(_qrInputController.text),
                ),
              ),
              onSubmitted: _processScanPayload,
            ),
            const SizedBox(height: 24),
            Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: _statusColor.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: _statusColor, width: 2),
              ),
              child: Column(
                children: [
                  Text(
                    _scanResultStatus.isEmpty ? 'MENUNGGU HASIL SCAN' : _scanResultStatus,
                    style: TextStyle(color: _statusColor, fontWeight: FontWeight.bold, fontSize: 18),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 12),
                  Text(
                    _scanResultDetails.isEmpty ? 'Arahkan kamera ke QR Code tiket pengunjung' : _scanResultDetails,
                    style: const TextStyle(color: Colors.white70, fontSize: 14),
                    textAlign: TextAlign.center,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// POS KASIR LOKET SCREEN (WALK-IN ON-SITE TICKETING)
class PosCashierScreen extends StatefulWidget {
  const PosCashierScreen({super.key});

  @override
  State<PosCashierScreen> createState() => _PosCashierScreenState();
}

class _PosCashierScreenState extends State<PosCashierScreen> {
  String _selectedDestination = 'Taman Impian Jaya Ancol';
  String _selectedPackage = 'Tiket Masuk Pintu Utama Ancol (WNI) - Rp 30.000';
  int _quantity = 1;
  String _paymentMethod = 'CASH';

  void _printReceiptTicket() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF1E293B),
        title: const Text('🧾 Thermal Receipt Ticket Printed'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Destinasi: $_selectedDestination'),
            Text('Paket: $_selectedPackage'),
            Text('Jumlah: $_quantity Tiket'),
            Text('Metode Bayar: $_paymentMethod'),
            const Divider(),
            const Text('Status: LUNAS & QR CODE TERCETAK DI STRUK', style: TextStyle(color: Colors.green, fontWeight: FontWeight.bold)),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Tutup')),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Point of Sale (Kasir Loket On-Site)'),
        backgroundColor: const Color(0xFF1E293B),
      ),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('Penjualan Tiket Go-Show / Walk-In', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              initialValue: _selectedDestination,
              items: ['Taman Impian Jaya Ancol', 'Candi Borobudur', 'Taman Safari Bogor']
                  .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                  .toList(),
              onChanged: (v) => setState(() => _selectedDestination = v!),
              decoration: const InputDecoration(labelText: 'Destinasi Wisata', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              initialValue: _selectedPackage,
              items: [
                'Tiket Masuk Pintu Utama Ancol (WNI) - Rp 30.000',
                'Tiket Terusan Dufan - Rp 275.000',
                'Tiket Pelataran Borobudur - Rp 50.000'
              ].map((e) => DropdownMenuItem(value: e, child: Text(e))).toList(),
              onChanged: (v) => setState(() => _selectedPackage = v!),
              decoration: const InputDecoration(labelText: 'Paket Tiket', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                const Text('Jumlah Tiket:', style: TextStyle(fontSize: 16)),
                const Spacer(),
                IconButton(onPressed: _quantity > 1 ? () => setState(() => _quantity--) : null, icon: const Icon(Icons.remove_circle)),
                Text('$_quantity', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                IconButton(onPressed: () => setState(() => _quantity++), icon: const Icon(Icons.add_circle)),
              ],
            ),
            const Spacer(),
            ElevatedButton.icon(
              onPressed: _printReceiptTicket,
              icon: const Icon(Icons.print),
              label: const Text('CETAK TIKET STRUK THERMAL (LOKET)', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF10B981),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 16),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
