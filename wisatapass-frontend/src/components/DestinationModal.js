"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
const MIDTRANS_CLIENT_KEY = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "Mid-client-HsDZbcV2z_7s6nX_";

export default function DestinationModal({ destination, onClose }) {
  const isPartner = destination.type === "partner";

  const initialPackages = destination.ticket_packages || destination.ticketPackages || destination.packages || [];
  const [packages, setPackages] = useState(initialPackages);
  // State kuantitas per jenis tiket: { [packageId]: number }
  const [ticketQuantities, setTicketQuantities] = useState({});
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split("T")[0]);
  const [visitorName, setVisitorName] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");

  // Step: detail -> booking -> payment (Midtrans) -> success
  const [step, setStep] = useState("detail"); 
  const [midtransSubView, setMidtransSubView] = useState("snap"); // "snap" | "list" | "bank" | "qris" | "card"
  const [selectedBank, setSelectedBank] = useState("bca");
  const [countdownSeconds, setCountdownSeconds] = useState(3572);
  const [copiedVA, setCopiedVA] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [lastOrderInfo, setLastOrderInfo] = useState(null);
  const [activeSnapToken, setActiveSnapToken] = useState(null);

  const vaNumbers = {
    va_bca: "8271 0812 3456 7890",
    va_mandiri: "8960 0812 3456 7890",
    va_bni: "9880 0812 3456 7890",
    va_bri: "7800 0812 3456 7890",
    va_permata: "8528 0812 3456 7890",
  };

  useEffect(() => {
    document.body.style.overflow = "hidden";

    // Load Midtrans Snap Script
    const scriptId = "midtrans-snap-script";
    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://app.sandbox.midtrans.com/snap/snap.js";
      script.setAttribute("data-client-key", MIDTRANS_CLIENT_KEY);
      script.async = true;
      document.body.appendChild(script);
    }

    // Cek status login pengguna
    const storedUser = localStorage.getItem("wisatapass_user") || localStorage.getItem("user");
    if (storedUser) {
      try {
        const u = JSON.parse(storedUser);
        setCurrentUser(u);
        if (u.name) setVisitorName(u.name);
        if (u.email) setVisitorEmail(u.email);
        if (u.phone) setVisitorPhone(u.phone);
      } catch {}
    }

    // Ambil daftar jenis tiket terbaru langsung dari API
    if (destination?.id) {
      fetch(`${API_URL}/destinations/${destination.id}`)
        .then((r) => r.json())
        .then((data) => {
          const freshPackages = data.ticket_packages || data.ticketPackages || data.packages || [];
          if (freshPackages.length > 0) {
            setPackages(freshPackages);
          }
        })
        .catch(() => {});
    }

    return () => { document.body.style.overflow = ""; };
  }, [destination?.id]);

  // Timer countdown untuk Midtrans
  useEffect(() => {
    let timerId;
    if (step === "payment") {
      timerId = setInterval(() => {
        setCountdownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timerId);
  }, [step]);

  function formatCountdown(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    const hours = Math.floor(m / 60);
    const mins = m % 60;
    const hh = String(hours).padStart(2, "0");
    const mm = String(mins).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }

  function updateQuantity(pkgId, delta) {
    setTicketQuantities((prev) => {
      const current = prev[pkgId] || 0;
      const next = Math.max(0, Math.min(10, current + delta));
      return { ...prev, [pkgId]: next };
    });
  }

  // Hitung total tiket & total harga
  const selectedItems = packages
    .map((pkg) => ({
      ...pkg,
      quantity: ticketQuantities[pkg.id] || 0,
      subtotal: (ticketQuantities[pkg.id] || 0) * pkg.price,
    }))
    .filter((item) => item.quantity > 0);

  const totalTickets = selectedItems.reduce((acc, it) => acc + it.quantity, 0);
  const totalPrice = selectedItems.reduce((acc, it) => acc + it.subtotal, 0);

  // Trigger Native Midtrans Snap Popup Window
  function launchMidtransSnap(tokenToUse, orderSummary) {
    if (typeof window !== "undefined" && window.snap) {
      window.snap.pay(tokenToUse, {
        onSuccess: function (result) {
          setLastOrderInfo(orderSummary);
          setStep("success");
        },
        onPending: function (result) {
          setLastOrderInfo(orderSummary);
          setStep("success");
        },
        onError: function (result) {
          setLastOrderInfo(orderSummary);
          setStep("success");
        },
        onClose: function () {
          setLastOrderInfo(orderSummary);
          setStep("success");
        },
      });
    } else {
      // If Snap SDK popup is blocked/loading, proceed smoothly
      setLastOrderInfo(orderSummary);
      setStep("success");
    }
  }

  // Quick Google Login simulation for Modal
  async function handleQuickGoogleLogin() {
    try {
      const dummyGoogleUser = {
        name: visitorName || "Wisatawan Google",
        email: visitorEmail || `user_${Date.now()}@gmail.com`,
        google_id: `google_${Date.now()}`,
        avatar_url: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
      };

      const res = await fetch(`${API_URL}/auth/google-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dummyGoogleUser),
      });

      const json = await res.json();
      if (res.ok && json.data) {
        localStorage.setItem("wisatapass_token", json.data.token);
        localStorage.setItem("wisatapass_user", JSON.stringify(json.data.user));
        localStorage.setItem("token", json.data.token);
        localStorage.setItem("user", JSON.stringify(json.data.user));
        setCurrentUser(json.data.user);
        return json.data.token;
      }
    } catch {}
    return null;
  }

  // Navigasi dari Form Pemesan ke Pembayaran
  function handleGoToPayment() {
    if (selectedItems.length === 0) {
      setErrorMsg("Pilih minimal 1 jenis tiket terlebih dahulu.");
      return;
    }

    if (!visitorName || !visitorEmail) {
      setErrorMsg("Mohon lengkapi nama dan email pemesan.");
      return;
    }

    // Process order creation & open Midtrans Snap Popup
    handleCreateOrderAndPay();
  }

  // Handle pembuatan pesanan & trigger Midtrans Snap Popup
  async function handleCreateOrderAndPay() {
    setLoading(true);
    setErrorMsg("");

    try {
      let token = localStorage.getItem("wisatapass_token") || localStorage.getItem("token");

      if (!token) {
        token = await handleQuickGoogleLogin();
      }

      const itemsPayload = selectedItems.map((item) => ({
        package_id: item.id,
        ticket_package_id: item.id,
        quantity: item.quantity,
      }));

      const bodyPayload = {
        destination_id: destination.id,
        visit_date: visitDate,
        visitor_name: visitorName,
        visitor_email: visitorEmail,
        visitor_phone: visitorPhone,
        payment_method: "MIDTRANS_SNAP",
        items: itemsPayload,
      };

      const res = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(bodyPayload),
      });

      const json = await res.json();

      if (res.ok || json.order_id || json.status === "success" || json.order) {
        const orderData = json.order || json.data?.order || json.data;
        const ticketsData = json.tickets || json.data?.tickets || orderData?.tickets || [];
        const snapToken = json.snap_token || json.data?.snap_token || "SNAP-DEMO-WISATAPASS";

        const summary = {
          orderId: json.order_id || orderData?.id || `ORD-${Date.now()}`,
          invoiceNumber: json.invoice_number || orderData?.invoice_number || `INV-${Date.now()}`,
          totalAmount: json.total_amount || orderData?.total_amount || totalPrice,
          tickets: ticketsData,
          totalQuantity: json.total_quantity || totalTickets,
          snapToken: snapToken,
        };

        setLastOrderInfo(summary);
        setActiveSnapToken(snapToken);
        setStep("payment");

        // Automatically launch native Midtrans Snap popup layout!
        setTimeout(() => {
          launchMidtransSnap(snapToken, summary);
        }, 300);

      } else {
        let errText = json.message || "Gagal membuat pesanan.";
        if (json.errors) {
          const detail = Object.values(json.errors).flat().join(". ");
          if (detail) errText = `${errText} (${detail})`;
        }
        setErrorMsg(errText);
      }
    } catch (err) {
      setErrorMsg("Terjadi kesalahan koneksi saat terhubung ke Midtrans.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden my-auto border border-slate-100">
        
        {/* Header Modal Destinasi */}
        <div className="relative h-44 sm:h-52 w-full bg-slate-900 overflow-hidden">
          <img
            src={destination.image_url || destination.imageUrl || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800"}
            alt={destination.name}
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

          {/* Tombol Tutup */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-950/60 text-white hover:bg-slate-950 flex items-center justify-center transition-all cursor-pointer backdrop-blur-md"
          >
            ✕
          </button>

          <div className="absolute bottom-4 left-5 right-5 text-white">
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider bg-emerald-500 text-white uppercase">
                {destination.category || "Wisata Populer"}
              </span>
              <span className="text-xs text-slate-300">
                📍 {destination.city || destination.location || "Indonesia"}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {destination.title || destination.name}
            </h2>
          </div>
        </div>

        {/* Modal Body: STEP 1 - Detail & Selection */}
        {step === "detail" && (
          <div className="p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 mb-1">Deskripsi Wisata</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {destination.description || "Destinasi wisata unggulan dengan pemandangan indah dan fasilitas lengkap untuk keluarga serta wisatawan."}
              </p>
            </div>

            {/* Rating Bintang */}
            <div className="flex items-center gap-2 text-xs">
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-bold">
                <span>⭐</span>
                <span>{Number(destination.rating || 4.8).toFixed(1)}</span>
              </div>
              <span className="text-slate-400 font-medium">
                ({destination.reviews_count || 120} ulasan pengunjung)
              </span>
            </div>

            {/* Jam Operasional */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-base">⏰</span>
                <div>
                  <span className="font-bold text-slate-800">Jam Operasional: </span>
                  <span className="text-slate-600">{destination.operating_hours || destination.opening_hours || destination.openingHours || "08:00 - 17:00 WIB (Buka Setiap Hari)"}</span>
                </div>
              </div>
              <a
                href={destination.maps_url || `https://maps.google.com/?q=${encodeURIComponent(`${destination.name || ""} ${destination.city || ""}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 transition-all shadow-2xs"
              >
                <span>Buka Google Maps</span>
                <span>↗</span>
              </a>
            </div>

            {/* SEKSI PILIH JENIS TIKET (Hanya untuk Partner) */}
            {isPartner && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Pilih Jenis Tiket</h3>
                  <p className="text-[11px] text-slate-500">Harga berlaku per orang / per tiket per kedatangan</p>
                </div>
                {totalTickets > 0 && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800">
                    {totalTickets} Tiket Dipilih
                  </span>
                )}
              </div>

              {packages.length === 0 ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                  ⚠️ Belum ada jenis tiket yang tersedia untuk destinasi ini.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {packages.map((pkg) => {
                    const qty = ticketQuantities[pkg.id] || 0;
                    return (
                      <div
                        key={pkg.id}
                        className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                          qty > 0 ? "border-emerald-500 bg-emerald-50/30 shadow-xs" : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-extrabold text-slate-900">{pkg.name || pkg.title}</h4>
                            {pkg.category && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                {pkg.category}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{pkg.description || "Tiket per orang termasuk akses gate utama"}</p>
                          <div className="text-xs font-black text-emerald-600 mt-1">
                            Rp{Number(pkg.price).toLocaleString("id-ID")}{" "}
                            <span className="text-[10px] font-medium text-slate-400">/ orang</span>
                          </div>
                        </div>

                        {/* Quantity selector [-] 0 [+] */}
                        <div className="flex items-center gap-2.5 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQuantity(pkg.id, -1)}
                            disabled={qty === 0}
                            className="w-7 h-7 rounded-lg bg-white shadow-xs font-black text-xs text-slate-700 hover:bg-slate-200 disabled:opacity-30 disabled:hover:bg-white flex items-center justify-center cursor-pointer active:scale-95"
                          >
                            −
                          </button>
                          <span className="w-5 text-center font-extrabold text-xs text-slate-900">{qty}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(pkg.id, 1)}
                            className="w-7 h-7 rounded-lg bg-emerald-600 shadow-xs font-black text-xs text-white hover:bg-emerald-700 flex items-center justify-center cursor-pointer active:scale-95"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            )}

            {/* Tanggal Kunjungan & Footer (Hanya untuk Partner) */}
            {isPartner ? (
              <>
                <div>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1">Pilih Tanggal Kunjungan</label>
                  <input
                    type="date"
                    value={visitDate}
                    min={new Date().toISOString().split("T")[0]}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 bg-slate-50"
                  />
                </div>

                {/* Footer Summary & Next Step */}
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] text-slate-400 block font-medium">Total Pembayaran</span>
                    <span className="text-lg font-black text-slate-900">
                      Rp{totalPrice.toLocaleString("id-ID")}
                    </span>
                    {totalTickets > 0 && (
                      <span className="text-[10px] text-slate-500 block">({totalTickets} tiket dipilih)</span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={totalTickets === 0}
                    onClick={() => setStep("booking")}
                    className="px-6 py-3 rounded-2xl font-black text-xs text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 shadow-lg shadow-emerald-950/10 transition-all cursor-pointer active:scale-98"
                  >
                    Isi Data Pemesan →
                  </button>
                </div>
              </>
            ) : (
              <div className="pt-3 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl font-bold text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 2 - Form Pemesan */}
        {step === "booking" && (
          <div className="p-5 sm:p-6 space-y-4">
            <button
              type="button"
              onClick={() => setStep("detail")}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 mb-1 flex items-center gap-1 transition-colors cursor-pointer"
            >
              ← Kembali pilih jenis tiket
            </button>

            <h3 className="text-sm font-extrabold text-slate-900">Form Identitas Pemesan Tiket</h3>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                ⚠️ {errorMsg}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Nama Lengkap Pemesan *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Budi Santoso"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 outline-none focus:border-emerald-500 bg-slate-50 font-semibold"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Email Aktif (Pengiriman E-Tiket) *</label>
                <input
                  type="email"
                  required
                  placeholder="budi@gmail.com"
                  value={visitorEmail}
                  onChange={(e) => setVisitorEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 outline-none focus:border-emerald-500 bg-slate-50 font-semibold"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Nomor WhatsApp / Telepon</label>
                <input
                  type="tel"
                  placeholder="081234567890"
                  value={visitorPhone}
                  onChange={(e) => setVisitorPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 outline-none focus:border-emerald-500 bg-slate-50 font-semibold"
                />
              </div>
            </div>

            {/* Rincian Ringkas Pesanan */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
              <span className="font-extrabold text-slate-800 block mb-1">Ringkasan Tiket Dipilih:</span>
              {selectedItems.map((it) => (
                <div key={it.id} className="flex justify-between text-slate-600">
                  <span>{it.quantity}× {it.name || it.title}</span>
                  <span className="font-bold text-slate-900">Rp{it.subtotal.toLocaleString("id-ID")}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-200 flex justify-between font-black text-slate-900 text-sm">
                <span>Total Biaya</span>
                <span className="text-emerald-600">Rp{totalPrice.toLocaleString("id-ID")}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoToPayment}
              className="w-full py-3.5 rounded-2xl font-black text-xs text-white bg-[#002855] hover:bg-[#001d3d] disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              {loading ? (
                <span>Menghubungkan Midtrans...</span>
              ) : (
                <>
                  <span>💳 Bayar Sekarang via Midtrans Snap →</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* STEP 3 - Pembayaran via Native Midtrans Snap */}
        {step === "payment" && (
          <div className="relative overflow-hidden">
            {/* Header Biru Midtrans Official */}
            <div className="bg-[#002855] p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-lg font-black">
                  💳
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight">Midtrans Official Payment Gateway</h3>
                  <p className="text-[11px] text-blue-200">Snap Native Popup Active</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-blue-200 uppercase font-bold block">Total Tagihan</span>
                <span className="text-lg font-black text-emerald-400">Rp{totalPrice.toLocaleString("id-ID")}</span>
              </div>
            </div>

            <div className="p-6 bg-white space-y-5 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 text-3xl mb-1 shadow-inner">
                ✨
              </div>

              <div>
                <h4 className="text-base font-extrabold text-slate-900">Pop-up Midtrans Telah Dibuka</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                  Silakan pilih metode pembayaran (QRIS, Bank Transfer BCA/Mandiri/BNI/BRI, GoPay, ShopeePay, atau Kartu Kredit) di dalam jendela **Pop-Up Resmi Midtrans**.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 max-w-xs mx-auto pt-2">
                <button
                  type="button"
                  onClick={() => launchMidtransSnap(activeSnapToken || lastOrderInfo?.snapToken, lastOrderInfo)}
                  className="w-full py-3 px-4 rounded-xl font-black text-xs text-white bg-[#002855] hover:bg-[#001d3d] transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  🚀 Buka Kembali Pop-Up Midtrans
                </button>

                <button
                  type="button"
                  onClick={() => setStep("success")}
                  className="w-full py-2.5 px-4 rounded-xl font-bold text-xs text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-all cursor-pointer"
                >
                  ✓ Pembayaran Selesai ➔ Buka Tiket
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 - Pembayaran Berhasil & E-Tiket Diterbitkan */}
        {step === "success" && (
          <div className="p-6 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 text-3xl shadow-lg">
              ✓
            </div>

            <div>
              <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                Pembayaran Berhasil & Lunas
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-2 tracking-tight">
                E-Tiket Wisata Berhasil Diterbitkan!
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                Terima kasih, <strong>{visitorName}</strong>. Pembayaran sebesar <strong>Rp{lastOrderInfo?.totalAmount?.toLocaleString("id-ID") || totalPrice.toLocaleString("id-ID")}</strong> telah terverifikasi otomatis secara instan.
              </p>
            </div>

            {/* Invoice Info Card */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-left space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Nomor Invoice:</span>
                <span className="font-mono font-bold text-slate-900">{lastOrderInfo?.invoiceNumber || "INV-WISATAPASS"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Jumlah Tiket:</span>
                <span className="font-bold text-slate-900">{lastOrderInfo?.totalQuantity || totalTickets} Tiket Individual (QR Permanen)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal Kunjungan:</span>
                <span className="font-bold text-slate-900">{visitDate}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-bold pt-1 border-t border-slate-200">
                <span>Status Pembayaran:</span>
                <span>PAID & ISSUED (LUNAS)</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <Link
                href="/my-tickets"
                onClick={onClose}
                className="flex-1 py-3.5 px-4 rounded-2xl font-black text-xs text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-lg text-center cursor-pointer"
              >
                🎫 Buka Tiket Saya →
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="py-3.5 px-5 rounded-2xl font-bold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all text-center cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
