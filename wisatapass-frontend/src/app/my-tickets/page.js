"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function MyTicketsPage() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ALL"); // ALL | ISSUED | CHECKED_IN | CANCELLED
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [qrToken, setQrToken] = useState("");
  const [countdown, setCountdown] = useState(30);
  const [cancelling, setCancelling] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem("wisatapass_customer_token") || localStorage.getItem("wisatapass_token");
    if (!token) {
      router.push("/login");
      return;
    }
    fetchMyOrders(token);
  }, []);

  async function fetchMyOrders(token) {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/customer/orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (res.status === 401) {
        localStorage.clear();
        router.push("/login");
        return;
      }

      const json = await res.json();
      if (json.status === "success") {
        setOrders(json.data || []);
      }
    } catch (err) {
      console.error("Gagal mengambil data tiket:", err);
    } finally {
      setLoading(false);
    }
  }

  // Dynamic QR Auto-Refresh
  useEffect(() => {
    if (selectedTicket) {
      refreshQr();
      intervalRef.current = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            refreshQr();
            return 30;
          }
          return c - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [selectedTicket]);

  async function refreshQr() {
    if (!selectedTicket?.ticket_code) return;
    try {
      const res = await fetch(`${API_URL}/tickets/${selectedTicket.ticket_code}`);
      const json = await res.json();
      if (json.data?.current_dynamic_qr) {
        setQrToken(json.data.current_dynamic_qr);
      }
    } catch {/* offline fallback */}
  }

  async function handleCancelTicket(ticketCode) {
    if (!confirm("Apakah Anda yakin ingin membatalkan tiket ini?")) return;
    setCancelling(true);
    try {
      const token = localStorage.getItem("wisatapass_customer_token") || localStorage.getItem("wisatapass_token");
      const res = await fetch(`${API_URL}/customer/tickets/${ticketCode}/cancel`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const json = await res.json();
      if (json.status === "success") {
        alert("Tiket berhasil dibatalkan.");
        setSelectedTicket(null);
        fetchMyOrders(token);
      } else {
        alert(json.message || "Gagal membatalkan tiket.");
      }
    } catch (err) {
      alert("Terjadi kesalahan koneksi.");
    } finally {
      setCancelling(false);
    }
  }

  // Flatten tickets from orders
  const allTickets = orders.flatMap((order) =>
    (order.tickets || []).map((ticket) => ({
      ...ticket,
      order: order,
      destination: order.destination,
      package: order.package,
    }))
  );

  const filteredTickets = allTickets.filter((ticket) => {
    if (activeTab === "ALL") return true;
    return ticket.status === activeTab;
  });

  const qrDataUrl = qrToken
    ? `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(qrToken)}&size=240x240&bgcolor=1e293b&color=10b981&margin=10`
    : null;

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0f172a" }}>
      {/* Header Navbar */}
      <header className="border-b px-8 py-4 flex items-center justify-between" style={{ borderColor: "#1e293b", background: "#1e293b" }}>
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-emerald-400" style={{ background: "rgba(16,185,129,0.15)" }}>
            WP
          </div>
          <span className="text-xl font-extrabold text-white">WisataPass</span>
        </Link>

        <div className="flex items-center gap-4">
          <Link href="/" className="text-xs font-bold text-slate-300 hover:text-white transition-colors">
            ← Cari Wisata
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-white">Tiket & Pemesanan Saya</h1>
          <p className="text-sm text-slate-400 mt-1">Kelola tiket wisata aktif, tampilkan Dynamic QR Code, dan lihat riwayat kunjungan Anda.</p>
        </div>

        {/* Status Tabs */}
        <div className="flex gap-2 border-b pb-4 mb-8 overflow-x-auto" style={{ borderColor: "#1e293b" }}>
          {[
            { id: "ALL", label: "Semua Tiket" },
            { id: "ISSUED", label: "Aktif (Siap Pakai)" },
            { id: "CHECKED_IN", label: "Sudah Digunakan" },
            { id: "CANCELLED", label: "Dibatalkan" },
          ].map((tab) => (
            <button
              key={tab.id}
              id={`tab-${tab.id.toLowerCase()}`}
              onClick={() => setActiveTab(tab.id)}
              className="px-5 py-2.5 rounded-full text-xs font-bold transition-all shrink-0"
              style={
                activeTab === tab.id
                  ? { background: "#10b981", color: "#fff", boxShadow: "0 0 16px rgba(16,185,129,0.4)" }
                  : { background: "rgba(255,255,255,0.05)", color: "#94a3b8", border: "1px solid #334155" }
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Ticket List */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 rounded-2xl animate-pulse" style={{ background: "#1e293b" }} />
            ))}
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="text-center py-20 rounded-2xl" style={{ background: "#1e293b", border: "1px solid #334155" }}>
            <svg className="w-16 h-16 text-slate-600 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 001.105 1.79degM5 19a2 2 0 00-2-2v-3a2 2 0 011.105-1.79M19 5a2 2 0 012 2v3a2 2 0 01-1.105 1.79M19 19a2 2 0 012-2v-3a2 2 0 00-1.105-1.79" />
            </svg>
            <p className="text-lg font-bold text-white">Belum Ada Tiket</p>
            <p className="text-sm text-slate-400 mt-1 mb-6">Anda belum memiliki pemesanan tiket dalam kategori ini.</p>
            <Link href="/" className="px-6 py-3 rounded-xl text-sm font-bold text-white" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
              Cari Wisata Sekarang →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTickets.map((t) => {
              const statusColor = t.status === "ISSUED" ? "#10b981" : t.status === "CHECKED_IN" ? "#3b82f6" : "#ef4444";
              const statusLabel = t.status === "ISSUED" ? "Siap Digunakan" : t.status === "CHECKED_IN" ? "Sudah Check-In" : "Dibatalkan";

              return (
                <div
                  key={t.id}
                  id={`ticket-card-${t.ticket_code}`}
                  className="p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all"
                  style={{ background: "#1e293b", border: "1px solid #334155" }}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg text-emerald-400 shrink-0" style={{ background: "rgba(16,185,129,0.15)" }}>
                      🎫
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-xs font-mono font-bold px-3 py-1 rounded-full" style={{ background: "rgba(16,185,129,0.15)", color: "#10b981", border: "1px solid rgba(16,185,129,0.3)" }}>
                          {t.ticket_code}
                        </span>
                        <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: `${statusColor}20`, color: statusColor }}>
                          {statusLabel}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white mt-1">{t.destination?.name || "Destinasi Wisata"}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{t.package?.title || "Tiket Reguler"} · Tanggal Kunjungan: <strong className="text-white">{t.valid_date}</strong></p>
                      <p className="text-xs text-slate-500 mt-1">Pengunjung: {t.visitor_name} · Total Bayar: Rp{(t.order?.total_amount || 0).toLocaleString("id-ID")}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {t.status === "ISSUED" && (
                      <button
                        id={`btn-open-qr-${t.ticket_code}`}
                        onClick={() => setSelectedTicket(t)}
                        className="px-5 py-3 rounded-xl text-xs font-bold text-white transition-all"
                        style={{ background: "linear-gradient(135deg, #10b981, #059669)", boxShadow: "0 4px 16px rgba(16,185,129,0.3)" }}
                      >
                        Tampilkan QR Code 📲
                      </button>
                    )}

                    {t.status === "ISSUED" && (
                      <button
                        id={`btn-cancel-${t.ticket_code}`}
                        onClick={() => handleCancelTicket(t.ticket_code)}
                        disabled={cancelling}
                        className="px-4 py-3 rounded-xl text-xs font-bold text-red-400 hover:bg-red-500/10 transition-colors border"
                        style={{ borderColor: "rgba(239, 68, 68, 0.3)" }}
                      >
                        Batalkan
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Live Dynamic QR Modal */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedTicket(null); }}
        >
          <div className="relative w-full max-w-sm p-6 rounded-3xl text-center" style={{ background: "#1e293b", border: "1px solid #334155" }}>
            <button
              onClick={() => setSelectedTicket(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >✕</button>

            <h3 className="text-lg font-extrabold text-white mb-1">Dynamic QR Code Tiket</h3>
            <p className="text-xs text-slate-400 mb-4">{selectedTicket.destination?.name}</p>

            <div className="inline-block px-4 py-1.5 rounded-full text-xs font-mono font-bold mb-4" style={{ background: "rgba(16,185,129,0.15)", color: "#10b981", border: "1px solid rgba(16,185,129,0.3)" }}>
              {selectedTicket.ticket_code}
            </div>

            <div className="relative mx-auto w-fit mb-4">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="Dynamic QR Code"
                  className="rounded-2xl mx-auto"
                  style={{ border: "2px solid rgba(16,185,129,0.4)" }}
                />
              )}
              <div
                className="absolute -bottom-3 -right-3 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: "#0f172a", border: "2px solid #10b981", color: "#10b981" }}
              >
                {countdown}
              </div>
            </div>

            <p className="text-xs text-slate-500 mb-6">
              🔒 QR Code ini diperbarui secara otomatis setiap 30 detik untuk mencegah klaim tangkapan layar (anti-screenshot).
            </p>

            <button
              onClick={() => setSelectedTicket(null)}
              className="w-full py-3 rounded-xl text-xs font-bold text-slate-300"
              style={{ background: "rgba(255,255,255,0.06)" }}
            >
              Tutup Modal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
