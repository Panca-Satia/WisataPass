import 'dart:convert';
import 'package:crypto/crypto.dart';

class TotpValidator {
  static const int timeStepSeconds = 30;

  /// Calculate current 30-second time window index
  static int getTimeWindow([DateTime? time]) {
    final now = time ?? DateTime.now();
    return (now.millisecondsSinceEpoch / 1000 / timeStepSeconds).floor();
  }

  /// Generate HMAC-SHA256 Token for a ticket code and window
  static String generateHash(String ticketCode, String seedSecret, int window) {
    final payload = '$ticketCode:$window';
    final key = utf8.encode(seedSecret);
    final bytes = utf8.encode(payload);
    final hmac = Hmac(sha256, key);
    return hmac.convert(bytes).toString();
  }

  /// Verify received QR token offline against local seedSecret with ±1 window tolerance
  static bool verifyOfflineQR({
    required String ticketCode,
    required String seedSecret,
    required String receivedHash,
    DateTime? scanTime,
  }) {
    final currentWindow = getTimeWindow(scanTime);

    // Check Window T-1, T0, T+1 (Tolerance ±30s)
    for (int offset in [-1, 0, 1]) {
      final window = currentWindow + offset;
      final expectedHash = generateHash(ticketCode, seedSecret, window);

      if (expectedHash == receivedHash) {
        return true;
      }
    }

    return false;
  }
}
