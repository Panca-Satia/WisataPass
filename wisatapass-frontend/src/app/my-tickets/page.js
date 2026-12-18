"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function MyTicketsPage() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ALL"); // ALL | ISSUED | USED | CANCELLED
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  function formatDateID(dateStr) {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr).substring(0, 10);
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }

  function cleanVisitorName(name) {
    if (!name) return "Pengunjung";
    return String(name).replace(/^\d+[_.\-\s]+/, "").trim() || name;
  }

  async function handleDownloadQR(ticketCode) {
    if (!ticketCode) return;
    const url = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(ticketCode)}&size=400x400&margin=12&color=0f172a`;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `Tiket-${ticketCode}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, "_blank");
    }
  }

  async function handleDeleteOrder(orderId) {
    if (!confirm("Hapus pesanan beserta seluruh tiketnya?")) return;
    const token = localStorage.getItem("wisatapass_token") || localStorage.getItem("wisatapass_customer_token") || localStorage.getItem("token");
    try {
      const res = await fetch(`${API_URL}/customer/orders/${orderId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
      } else {
        alert("Gagal menghapus pesanan.");
      }
    } catch {
      alert("Gagal terhubung ke server.");
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("wisatapass_token") || localStorage.getItem("wisatapass_customer_token") || localStorage.getItem("token");
    const storedUser = localStorage.getItem("wisatapass_user") || localStorage.getItem("user");
    if (storedUser) {
      try { setCurrentUser(JSON.parse(storedUser)); } catch {}
    }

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
      const list = json.data || (Array.isArray(json) ? json : []);
      setOrders(list);
    } catch (err) {
      console.error("Gagal mengambil data tiket:", err);
    } finally {
      setLoading(false);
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
    if (activeTab === "ISSUED") return ticket.status === "ISSUED";
    if (activeTab === "USED") return ticket.status === "USED" || ticket.status === "CHECKED_IN";
    if (activeTab === "CANCELLED") return ticket.status === "CANCELLED";
    return true;
  });

  const qrDataUrl = selectedTicket?.ticket_code
    ? `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(selectedTicket.ticket_code)}&size=260x260&margin=8&color=0f172a`
    : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header Navbar */}
      <header className="border-b border-slate-200 bg-white px-6 lg:px-12 py-4 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white bg-emerald-600 shadow-md">
            WP
          </div>
          <div>
            <span className="text-lg font-black text-slate-900 tracking-tight">WisataPass</span>
            <span className="hidden sm:inline-block ml-2 text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              E-Ticketing
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-4">
          {currentUser && (
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 font-semibold bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
              <span>👤</span>
              <span>{currentUser.name}</span>
            </div>
          )}
          <Link
            href="/"
            className="text-xs font-bold text-slate-700 hover:text-emerald-600 bg-slate-100 hover:bg-slate-200 px-3.5 py-2 rounded-xl transition-all"
          >
            ← Cari Wisata Lain
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-2">
            <span>🎟️</span> 1 Orang = 1 Tiket = 1 Barcode QR
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Tiket Saya</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Barcode QR bersifat permanen, tanpa batas waktu countdown, dan dapat langsung di-screenshot untuk ditunjukkan di loket masuk.
          </p>
        </div>

        {/* Status Tabs */}
        <div className="flex gap-2 border-b border-slate-200 pb-4 mb-8 overflow-x-auto">
          {[
            { id: "ALL", label: `Semua Tiket (${allTickets.length})` },
            { id: "ISSUED", label: `Siap Digunakan (${allTickets.filter(t => t.status === "ISSUED").length})` },
            { id: "USED", label: `Sudah Digunakan (${allTickets.filter(t => t.status === "USED" || t.status === "CHECKED_IN").length})` },
            { id: "CANCELLED", label: "Dibatalkan" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                  : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="flex items-center px-4 py-3 rounded-2xl bg-white border border-slate-200 focus-within:border-emerald-500 shadow-2xs transition-all">
            <span className="text-slate-400 mr-2.5 text-sm">🔍</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode tiket (WISA-...), nomor invoice (INV-...), atau nama destinasi..."
              className="w-full text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none bg-transparent"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 ml-2 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Orders & Tickets List */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-36 rounded-2xl bg-white border border-slate-200 animate-pulse shadow-xs" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-16 px-4 rounded-3xl bg-white border border-slate-200 shadow-xs">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 text-3xl flex items-center justify-center mx-auto mb-4">
              🎫
            </div>
            <p className="text-lg font-black text-slate-900">Belum Ada Pemesanan Tiket</p>
            <p className="text-xs text-slate-500 mt-1 mb-6 max-w-sm mx-auto">
              Anda belum memiliki tiket wisata aktif. Temukan berbagai destinasi seru di seluruh Indonesia.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-md"
            >
              Cari & Beli Tiket Wisata →
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const q = searchQuery.trim().toLowerCase();
              const orderMatchesSearch = !q
                || (order.invoice_number || "").toLowerCase().includes(q)
                || (order.destination?.name || "").toLowerCase().includes(q);

              const orderTickets = (order.tickets || []).filter((t) => {
                const statusMatch =
                  activeTab === "ALL" ? true :
                  activeTab === "ISSUED" ? t.status === "ISSUED" :
                  activeTab === "USED" ? (t.status === "USED" || t.status === "CHECKED_IN") :
                  activeTab === "CANCELLED" ? (t.status === "CANCELLED" || t.status === "EXPIRED") :
                  true;

                const searchMatch = !q
                  || orderMatchesSearch
                  || (t.ticket_code || "").toLowerCase().includes(q)
                  || (t.ticket_type_title || "").toLowerCase().includes(q);

                return statusMatch && searchMatch;
              });

              if (orderTickets.length === 0) return null;

              return (
                <div
                  key={order.id}
                  className="p-6 rounded-3xl bg-white border border-slate-200 text-slate-900 shadow-xs space-y-4 hover:border-slate-300 transition-all"
                >
                  {/* Order Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {order.invoice_number}
                      </span>
                      <span className="text-xs text-slate-500">
                        Kunjungan: <strong className="text-slate-800 font-semibold">{formatDateID(order.visit_date)}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setSelectedInvoiceOrder(order)}
                        className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-all cursor-pointer"
                      >
                        Rincian Invoice
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOrder(order.id)}
                        className="text-xs font-bold px-3 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-all cursor-pointer"
                      >
                        Hapus
                      </button>
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                        Pembayaran Selesai (Lunas)
                      </span>
                    </div>
                  </div>

                  {/* Order Body */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-black text-slate-900">
                          {order.destination?.name || "Destinasi Wisata"}
                        </h3>
                        {order.destination?.city && (
                          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            📍 {order.destination.city}
                          </span>
                        )}
                      </div>

                      {order.items && order.items.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-xs text-slate-500 font-medium">Jenis Tiket:</span>
                          {order.items.map((it) => (
                            <span
                              key={it.id}
                              className="text-xs bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg text-emerald-800 font-bold"
                            >
                              {it.quantity}x {it.ticket_package?.title || it.package?.title || "Tiket Satuan"}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-600">
                          Jenis Tiket: <strong className="text-slate-800">{order.package?.title || "Tiket Masuk"}</strong>
                        </p>
                      )}

                      <p className="text-xs text-slate-500">
                        Total Bayar: <strong className="text-emerald-700 font-black text-sm">Rp {order.total_amount?.toLocaleString("id-ID")}</strong> ({order.quantity} Orang / Tiket)
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Pemesan: <strong className="text-slate-600">{cleanVisitorName(order.visitor_name)}</strong>
                        {order.visitor_phone ? ` • ${order.visitor_phone}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Individual E-Tickets list */}
                  {orderTickets.length > 0 && (
                    <div className="pt-4 border-t border-slate-100 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <p className="text-xs font-black text-slate-700 uppercase tracking-wider">
                          Daftar Tiket & Barcode ({orderTickets.length} Orang):
                        </p>
                        <span className="text-[11px] text-emerald-700 font-bold">
                          Barcode permanen — bisa di-screenshot & disimpan
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {orderTickets.map((t, idx) => (
                          <div
                            key={t.id}
                            className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                              t.status === "USED" || t.status === "CHECKED_IN"
                                ? "bg-slate-50 border-slate-200 opacity-75"
                                : "bg-emerald-50/50 border-emerald-200 hover:border-emerald-300 shadow-2xs"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                                  #{idx + 1}
                                </span>
                                <p className="text-xs font-mono font-black text-emerald-800">{t.ticket_code}</p>
                                {t.ticket_type_title && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    {t.ticket_type_title}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-800 font-bold mt-1 truncate">
                                {cleanVisitorName(t.visitor_name || order.visitor_name)}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  t.status === "USED" || t.status === "CHECKED_IN"
                                    ? "bg-slate-200 text-slate-600"
                                    : "bg-emerald-600 text-white"
                                }`}>
                                  {t.status === "USED" || t.status === "CHECKED_IN" ? "✓ Sudah Digunakan" : "Siap Masuk Gate"}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  Tgl: {formatDateID(t.valid_date || order.visit_date)}
                                </span>
                              </div>
                            </div>

                            <button
                              onClick={() => setSelectedTicket({ ...t, destination: order.destination, order })}
                              className="px-4 py-2 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 transition-all shrink-0 cursor-pointer shadow-xs flex items-center gap-1.5"
                            >
                              <span>Buka Barcode</span>
                            </button>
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

      {/* Permanent Barcode / QR Modal (Bisa di-screenshot, Tanpa Batas Waktu) */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedTicket(null); }}
        >
          <div className="relative w-full max-w-sm p-6 rounded-3xl bg-white border border-slate-200 text-center shadow-2xl animate-in fade-in zoom-in-95">
            <button
              onClick={() => setSelectedTicket(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 font-bold flex items-center justify-center transition-all"
            >
              ✕
            </button>

            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold mb-2">
              E-Ticket Resmi WisataPass
            </div>

            <h3 className="text-lg font-black text-slate-900 leading-snug">
              {selectedTicket.destination?.name || "Destinasi Wisata"}
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              {selectedTicket.ticket_type_title || "Tiket Masuk Satuan"} · {cleanVisitorName(selectedTicket.visitor_name)}
            </p>

            {/* Kode Tiket */}
            <div className="inline-block px-4 py-1.5 rounded-xl text-xs font-mono font-black mb-4 bg-slate-100 text-slate-900 border border-slate-300">
              {selectedTicket.ticket_code}
            </div>

            {/* Barcode / QR Image (Permanent, No Expiration) */}
            <div className="p-3 bg-white border-2 border-emerald-600 rounded-2xl mx-auto w-fit shadow-md mb-4">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt={`QR Code ${selectedTicket.ticket_code}`}
                  className="w-56 h-56 rounded-lg mx-auto"
                />
              )}
            </div>

            {/* Screenshot Friendly Notice */}
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-left mb-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
                <span>Bisa Disimpan / Di-screenshot</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Barcode ini bersifat <strong>permanen</strong> tanpa batas waktu perputaran detik. Anda bebas menyimpan atau melakukan screenshot untuk ditunjukkan ke petugas loket pintu masuk.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleDownloadQR(selectedTicket.ticket_code)}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-all cursor-pointer"
              >
                Unduh QR
              </button>
              <button
                onClick={() => setSelectedTicket(null)}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all cursor-pointer shadow-xs"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Rincian Invoice */}
      {selectedInvoiceOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedInvoiceOrder(null); }}
        >
          <div className="relative w-full max-w-md p-6 rounded-3xl bg-white border border-slate-200 shadow-2xl text-slate-900">
            <button
              onClick={() => setSelectedInvoiceOrder(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 font-bold flex items-center justify-center transition-all cursor-pointer"
            >
              ✕
            </button>

            <div className="mb-4">
              <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold mb-2">
                🧾 Rincian Invoice
              </span>
              <h3 className="text-lg font-black text-slate-900">{selectedInvoiceOrder.invoice_number}</h3>
              <p className="text-xs text-slate-500">
                {selectedInvoiceOrder.destination?.name || "Destinasi Wisata"} · Kunjungan {formatDateID(selectedInvoiceOrder.visit_date)}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Pemesan</span>
                <span className="font-bold text-slate-800">{cleanVisitorName(selectedInvoiceOrder.visitor_name)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Email</span>
                <span className="text-slate-700">{selectedInvoiceOrder.visitor_email}</span>
              </div>
              {selectedInvoiceOrder.visitor_phone && (
                <div className="flex justify-between">
                  <span className="text-slate-500">No. HP</span>
                  <span className="text-slate-700">{selectedInvoiceOrder.visitor_phone}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Status Pembayaran</span>
                <span className="font-bold text-emerald-700">Lunas (PAID)</span>
              </div>
            </div>

            <div className="space-y-2 mb-4">
              <p className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">Rincian Item Tiket</p>
              {selectedInvoiceOrder.items && selectedInvoiceOrder.items.length > 0 ? (
                selectedInvoiceOrder.items.map((it) => (
                  <div key={it.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
                    <div>
                      <p className="font-bold text-slate-800">{it.ticket_package?.title || it.package?.title || "Tiket"}</p>
                      <p className="text-[11px] text-slate-500">
                        {it.quantity} × Rp {Number(it.unit_price || 0).toLocaleString("id-ID")}
                      </p>
                    </div>
                    <span className="font-bold text-slate-900">
                      Rp {Number(it.subtotal || 0).toLocaleString("id-ID")}
                    </span>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
                  <div>
                    <p className="font-bold text-slate-800">{selectedInvoiceOrder.package?.title || "Tiket Masuk"}</p>
                    <p className="text-[11px] text-slate-500">{selectedInvoiceOrder.quantity} tiket</p>
                  </div>
                  <span className="font-bold text-slate-900">
                    Rp {Number(selectedInvoiceOrder.total_amount || 0).toLocaleString("id-ID")}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200 mb-5">
              <span className="text-xs font-bold text-slate-600">Total Pembayaran</span>
              <span className="text-lg font-black text-emerald-700">
                Rp {Number(selectedInvoiceOrder.total_amount || 0).toLocaleString("id-ID")}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSelectedInvoiceOrder(null)}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
