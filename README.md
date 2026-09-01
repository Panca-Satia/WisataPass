# 🎫 WisataPass - Indonesian Tourist Destination Ticketing Platform

Sistem E-Ticketing, Quota Time-Slot Engine, Direct Payment Gateway Settlement, & Offline-First Dynamic QR Gate Access Control untuk Tempat Wisata Indonesia.

---

## 🏗️ Decoupled 3-Tier Multi-Repo Architecture

Seluruh ekosistem dipisah secara total menjadi 3 repositori/folder utama:

```
WisataPass/
├── 📂 wisatapass-backend/   (Laravel REST API & Data Store Engine)
├── 📂 wisatapass-frontend/  (Next.js Visitor Web Portal & Dynamic QR Viewer)
└── 📂 wisatapass-app/       (Flutter Mobile Gate Scanner Offline & POS Kasir Loket)
```

---

## ⚡ Quick Start Guide

### 1. Jalankan Backend API Server (Laravel / PHP)
```bash
cd wisatapass-backend
php -S localhost:8000 -t public
```
*API Active:* `http://localhost:8000/api/v1/`

### 2. Jalankan Visitor Web Portal (Next.js / Web)
```bash
cd wisatapass-frontend
npx serve -s . -l 3000
```
*Web Portal Active:* `http://localhost:3000`

### 3. Jalankan Mobile Scanner & POS (Flutter)
```bash
cd wisatapass-app
flutter run
```

---

## 🛡️ Algoritma Keamanan & Fitur Utama

- **Time-Slot Quota Engine**: Alokasi jam kunjungan (misal 08:00 - 11:00) untuk mencegah overcrowding.
- **Dynamic QR Access Control**: Token QR berubah otomatis setiap 30 detik menggunakan HMAC-SHA256 untuk mencegah *screenshot scalping*.
- **Offline-First Gate Engine**: Scanner Flutter memvalidasi token TOTP secara offline menggunakan Seed Key lokal di SQLite dengan toleransi jam ±30 detik.
- **Direct Settlement**: Pembayaran QRIS/Transfer Bank langsung masuk ke rekening pengelola destinasi wisata.
- **POS Kasir Loket**: Penjualan tiket fisik di lokasi dengan cetak struk thermal.
