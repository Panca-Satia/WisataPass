"use client";

import { useState, useEffect, useRef } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function DestinationModal({ destination, onClose }) {
  const [selectedPackage, setSelectedPackage] = useState(destination.packages?.[0] || null);
  const [selectedSlot, setSelectedSlot] = useState(destination.slots?.[0] || null);
  const [form, setForm] = useState({ visitor_name: "", visitor_email: "", visitor_phone: "" });
  const [step, setStep] = useState("detail"); // detail | booking | success
  const [ticket, setTicket] = useState(null);
  const [qrToken, setQrToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const intervalRef = useRef(null);

  // Dynamic QR refresh every 30 seconds
  useEffect(() => {
    if (step === "success" && ticket) {
      refreshQr();
      intervalRef.current = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) { refreshQr(); return 30; }
          return c - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [step, ticket]);

  async function refreshQr() {
    if (!ticket?.ticket_code) return;
    try {
      const res = await fetch(`${API_URL}/tickets/${ticket.ticket_code}`);
      const json = await res.json();
      setQrToken(json.data?.current_dynamic_qr || "");
    } catch {/* offline fallback */}
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        destination_id: destination.id,
        package_id: selectedPackage?.id,
        slot_id: selectedSlot?.id,
        visitor_name: form.visitor_name,
        visitor_email: form.visitor_email,
        visitor_phone: form.visitor_phone || undefined,
        total_amount: selectedPackage?.price || 0,
        quantity: 1,
      };
      const res = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.status === "success") {
        setTicket(json.data.ticket);
        setQrToken(json.data.ticket.current_dynamic_qr);
        setStep("success");
      } else {
        alert(json.message || "Terjadi kesalahan, coba lagi.");
      }
    } catch (err) {
      alert("Gagal terhubung ke server. Pastikan backend Laravel berjalan.");
    } finally {
      setLoading(false);
    }
  }

  // Prevent scroll when modal open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const qrDataUrl = qrToken
    ? `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(qrToken)}&size=220x220&bgcolor=1e293b&color=10b981&margin=10`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl"
        style={{ background: "#1e293b", border: "1px solid #334155", boxShadow: "0 24px 80px rgba(0,0,0,0.5)" }}
      >
        {/* Close Button */}
        <button
          id="modal-close"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center rounded-full text-slate-400 hover:text-white transition-colors"
          style={{ background: "rgba(255,255,255,0.08)" }}
        >✕</button>

        {/* ---- STEP: DETAIL ---- */}
        {step === "detail" && (
          <>
            <img src={destination.image} alt={destination.name} className="w-full h-52 object-cover rounded-t-2xl" />
            <div className="p-6">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h2 className="text-2xl font-extrabold text-white">{destination.name}</h2>
                  <p className="text-sm text-emerald-400 mt-0.5">{destination.city}, {destination.province}</p>
                </div>
                <div className="text-sm font-bold text-yellow-400 flex items-center gap-1">★ {destination.rating}
                  <span className="text-slate-500 font-normal text-xs">({destination.reviews_count?.toLocaleString()})</span>
                </div>
              </div>
              <p className="text-slate-400 text-sm mb-5 leading-relaxed">{destination.description}</p>

              <div className="flex items-center gap-2 text-xs text-slate-400 mb-6">
                <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Operasional: {destination.operating_hours}
              </div>

              {/* Packages */}
              <p className="text-sm font-bold text-white mb-3">Pilih Paket Tiket</p>
              <div className="space-y-2 mb-5">
                {destination.packages?.map((pkg) => (
                  <div
                    key={pkg.id}
                    id={`pkg-${pkg.id}`}
                    onClick={() => setSelectedPackage(pkg)}
                    className="flex items-center justify-between p-3.5 rounded-xl cursor-pointer transition-all"
                    style={
                      selectedPackage?.id === pkg.id
                        ? { background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.5)" }
                        : { background: "rgba(255,255,255,0.04)", border: "1px solid #334155" }
                    }
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{pkg.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{pkg.validity} · {pkg.nationality}</p>
                    </div>
                    <p className="text-base font-extrabold" style={{ color: "#10b981" }}>
                      Rp{pkg.price.toLocaleString("id-ID")}
                    </p>
                  </div>
                ))}
              </div>

              {/* Slots */}
              <p className="text-sm font-bold text-white mb-3">Pilih Sesi Waktu</p>
              <div className="grid grid-cols-2 gap-2 mb-6">
                {destination.slots?.map((slot) => {
                  const rem = slot.total_quota - slot.booked_quota;
                  const isFull = rem <= 0;
                  return (
                    <div
                      key={slot.id}
                      id={`slot-${slot.id}`}
                      onClick={() => !isFull && setSelectedSlot(slot)}
                      className="p-3 rounded-xl text-center transition-all"
                      style={{
                        cursor: isFull ? "not-allowed" : "pointer",
                        opacity: isFull ? 0.45 : 1,
                        ...(selectedSlot?.id === slot.id
                          ? { background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.5)" }
                          : { background: "rgba(255,255,255,0.04)", border: "1px solid #334155" }),
                      }}
                    >
                      <p className="text-xs font-bold text-white">{slot.time}</p>
                      <p className="text-xs mt-1" style={{ color: isFull ? "#ef4444" : rem <= 20 ? "#f59e0b" : "#10b981" }}>
                        {isFull ? "Habis" : `${rem} sisa`}
                      </p>
                    </div>
                  );
                })}
              </div>

              <button
                id="btn-next-booking"
                onClick={() => setStep("booking")}
                disabled={!selectedPackage || !selectedSlot}
                className="w-full py-4 rounded-xl font-bold text-white text-lg transition-all"
                style={{
                  background: selectedPackage && selectedSlot
                    ? "linear-gradient(135deg, #10b981, #059669)"
                    : "#334155",
                  cursor: selectedPackage && selectedSlot ? "pointer" : "not-allowed"
                }}
              >
                Lanjut Pesan — Rp{selectedPackage?.price?.toLocaleString("id-ID") || "—"}
              </button>
            </div>
          </>
        )}

        {/* ---- STEP: BOOKING FORM ---- */}
        {step === "booking" && (
          <div className="p-6">
            <button onClick={() => setStep("detail")} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-5 transition-colors">
              ← Kembali
            </button>
            <h2 className="text-xl font-extrabold text-white mb-1">Data Pengunjung</h2>
            <p className="text-sm text-slate-400 mb-6">{destination.name} · {selectedPackage?.title}</p>

            <form id="booking-form" onSubmit={handleSubmit} className="space-y-4">
              {[
                { id: "visitor_name", label: "Nama Lengkap *", type: "text", placeholder: "Nama sesuai KTP", required: true },
                { id: "visitor_email", label: "Email *", type: "email", placeholder: "Tiket dikirim ke email ini", required: true },
                { id: "visitor_phone", label: "No. HP (Opsional)", type: "tel", placeholder: "08xxxxxxxxxx", required: false },
              ].map((field) => (
                <div key={field.id}>
                  <label htmlFor={field.id} className="block text-sm font-semibold text-slate-300 mb-2">{field.label}</label>
                  <input
                    id={field.id}
                    type={field.type}
                    placeholder={field.placeholder}
                    required={field.required}
                    value={form[field.id]}
                    onChange={(e) => setForm({ ...form, [field.id]: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl text-white text-sm outline-none transition-all"
                    style={{
                      background: "#0f172a",
                      border: "1px solid #334155",
                    }}
                    onFocus={(e) => (e.target.style.borderColor = "#10b981")}
                    onBlur={(e) => (e.target.style.borderColor = "#334155")}
                  />
                </div>
              ))}

              {/* Summary */}
              <div className="p-4 rounded-xl mt-2" style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)" }}>
                <div className="space-y-2 text-sm">
                  {[
                    ["Destinasi", destination.name],
                    ["Paket", selectedPackage?.title],
                    ["Sesi", selectedSlot?.time],
                    ["Harga", `Rp${selectedPackage?.price?.toLocaleString("id-ID")}`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-slate-400">{k}</span>
                      <span className="text-white font-medium text-right max-w-48">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                id="btn-submit-order"
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-xl font-bold text-white text-lg transition-all"
                style={{ background: loading ? "#334155" : "linear-gradient(135deg, #10b981, #059669)" }}
              >
                {loading ? "Memproses Pesanan..." : `Bayar & Dapatkan Tiket — Rp${selectedPackage?.price?.toLocaleString("id-ID")}`}
              </button>
            </form>
          </div>
        )}

        {/* ---- STEP: SUCCESS / QR TICKET ---- */}
        {step === "success" && ticket && (
          <div className="p-6 text-center">
            {/* Success Header */}
            <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(16,185,129,0.2)" }}>
              <svg className="w-7 h-7 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-extrabold text-white mb-1">Tiket Berhasil Diterbitkan!</h2>
            <p className="text-sm text-slate-400 mb-6">Tunjukkan QR Code ini kepada petugas gate saat masuk.</p>

            {/* Ticket Code */}
            <div className="inline-block px-5 py-2 rounded-full text-sm font-bold mb-6" style={{ background: "rgba(16,185,129,0.15)", color: "#10b981", border: "1px solid rgba(16,185,129,0.3)" }}>
              {ticket.ticket_code}
            </div>

            {/* Dynamic QR */}
            <div className="relative mx-auto w-fit mb-4">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="QR Code Tiket"
                  className="rounded-xl mx-auto"
                  style={{ border: "2px solid rgba(16,185,129,0.4)" }}
                />
              )}
              {/* Countdown ring */}
              <div
                className="absolute -bottom-3 -right-3 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: "#0f172a", border: "2px solid #10b981", color: "#10b981" }}
              >
                {countdown}
              </div>
            </div>

            <p className="text-xs text-slate-500 mb-6">
              QR diperbarui secara otomatis setiap 30 detik untuk keamanan
            </p>

            {/* Info */}
            <div className="text-left p-4 rounded-xl mb-6" style={{ background: "#0f172a", border: "1px solid #334155" }}>
              {[
                ["Nama", ticket.visitor_name],
                ["Destinasi", destination.name],
                ["Tanggal", ticket.valid_date],
                ["Status", ticket.status],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between py-1.5 border-b text-sm last:border-0" style={{ borderColor: "#1e293b" }}>
                  <span className="text-slate-400">{k}</span>
                  <span className="text-white font-medium">{v}</span>
                </div>
              ))}
            </div>

            <button id="btn-close-ticket" onClick={onClose} className="w-full py-3 rounded-xl text-sm font-semibold text-slate-400 hover:text-white transition-colors" style={{ background: "rgba(255,255,255,0.05)" }}>
              Tutup
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
