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

        {/* Orders & Tickets List */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 rounded-2xl animate-pulse" style={{ background: "#1e293b" }} />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20 rounded-2xl" style={{ background: "#1e293b", border: "1px solid #334155" }}>
            <p className="text-lg font-bold text-white">Belum Ada Pemesanan Tiket</p>
            <p className="text-sm text-slate-400 mt-1 mb-6">Anda belum memiliki riwayat transaksi tiket di WisataPass.</p>
            <Link href="/" className="px-6 py-3 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700">
              Cari & Pesan Tiket Wisata →
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const isPaid = order.payment_status === "PAID";
              const isPending = order.payment_status === "PENDING";

              return (
                <div
                  key={order.id}
                  className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-white shadow-lg space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-800 pb-4">
                    <div>
                      <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-slate-800 text-emerald-400">
                        {order.invoice_number}
                      </span>
                      <span className="text-xs text-slate-400 ml-3">
                        Tanggal Kunjungan: <strong className="text-slate-200">{order.visit_date}</strong>
                      </span>
                    </div>
                    <div>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          isPaid
                            ? "bg-emerald-500/20 text-emerald-400"
                            : isPending
                            ? "bg-amber-500/20 text-amber-400"
                            : "bg-rose-500/20 text-rose-400"
                        }`}
                      >
                        {order.payment_status}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold text-white">{order.destination?.name || "Destinasi Wisata"}</h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Paket: <strong className="text-slate-300">{order.package?.title}</strong> · {order.quantity} Tiket · Total:{" "}
                        <strong className="text-emerald-400">Rp {order.total_amount?.toLocaleString("id-ID")}</strong>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">Pengunjung: {order.visitor_name} ({order.visitor_email})</p>
                    </div>

                    {isPending && (
                      <button
                        onClick={async () => {
                          // Simulate Midtrans notification/payment completion
                          try {
                            const res = await fetch(`${API_URL}/payments/midtrans-notification`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                order_id: order.id,
                                transaction_status: "settlement",
                              }),
                            });
                            if (res.ok) {
                              alert("Pembayaran Berhasil Disimulasikan! E-Ticket QR Code telah diterbitkan.");
                              const token = localStorage.getItem("wisatapass_customer_token") || localStorage.getItem("wisatapass_token");
                              fetchMyOrders(token);
                            }
                          } catch (err) {
                            alert("Gagal memproses simulasi pembayaran.");
                          }
                        }}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow"
                      >
                        💳 Simulasikan Pembayaran Berhasil
                      </button>
                    )}
                  </div>

                  {/* Individual E-Tickets list if PAID */}
                  {isPaid && order.tickets?.length > 0 && (
                    <div className="pt-4 border-t border-slate-800 space-y-3">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">E-Ticket QR Code (Tunjukkan di Gate):</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {order.tickets.map((t) => (
                          <div
                            key={t.id}
                            className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-between"
                          >
                            <div>
                              <p className="text-xs font-mono font-bold text-emerald-400">{t.ticket_code}</p>
                              <p className="text-xs text-slate-300 font-medium mt-0.5">{t.visitor_name}</p>
                              <p className="text-[11px] text-slate-400">Status: <strong className="text-emerald-400">{t.status}</strong></p>
                            </div>
                            {t.status === "ISSUED" && (
                              <button
                                onClick={() => setSelectedTicket({ ...t, destination: order.destination })}
                                className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700"
                              >
                                Lihat QR 📲
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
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
