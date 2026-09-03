"use client";

import { useState, useEffect, useRef } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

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

  // Dynamic QR auto-refresh every 30s
  useEffect(() => {
    if (step === "success" && ticket) {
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
  }, [step, ticket]);

  async function refreshQr() {
    if (!ticket?.ticket_code) return;
    try {
      const res = await fetch(`${API_URL}/tickets/${ticket.ticket_code}`);
      const json = await res.json();
      if (json.data?.current_dynamic_qr) {
        setQrToken(json.data.current_dynamic_qr);
      }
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
      alert("Gagal terhubung ke server Laravel API (http://localhost:8000).");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const qrDataUrl = qrToken
    ? `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(qrToken)}&size=220x220&bgcolor=ffffff&color=087f5b&margin=10`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white text-slate-800"
        style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}
      >
        {/* Close Button */}
        <button
          id="modal-close"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold transition-colors"
        >
          ✕
        </button>

        {/* STEP: DETAIL */}
        {step === "detail" && (
          <>
            <img src={destination.image} alt={destination.name} className="w-full h-56 object-cover rounded-t-2xl" />
            <div className="p-6">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">{destination.name}</h2>
                  <p className="text-sm font-semibold text-emerald-700 mt-0.5">📍 {destination.city}, {destination.province}</p>
                </div>
                <div className="text-sm font-bold text-amber-500 flex items-center gap-1">
                  ⭐ {destination.rating}
                  <span className="text-slate-400 font-normal text-xs">({destination.reviews_count?.toLocaleString("id-ID")})</span>
                </div>
              </div>

              <p className="text-slate-600 text-sm mb-5 leading-relaxed">{destination.description}</p>

              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-6 bg-slate-50 p-3 rounded-xl border border-slate-200">
                🕒 Jam Operasional: <span className="font-bold text-slate-800">{destination.operating_hours}</span>
              </div>

              {/* Packages */}
              <p className="text-sm font-bold text-slate-900 mb-3">Pilih Paket Tiket</p>
              <div className="space-y-2 mb-5">
                {destination.packages?.map((pkg) => (
                  <div
                    key={pkg.id}
                    id={`pkg-${pkg.id}`}
                    onClick={() => setSelectedPackage(pkg)}
                    className="flex items-center justify-between p-3.5 rounded-xl cursor-pointer transition-all border"
                    style={
                      selectedPackage?.id === pkg.id
                        ? { background: "#e6fcf5", borderColor: "#087f5b", boxShadow: "0 0 0 1px #087f5b" }
                        : { background: "#fff", borderColor: "#e5e7eb" }
                    }
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{pkg.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{pkg.validity} · {pkg.nationality}</p>
                    </div>
                    <p className="text-base font-extrabold" style={{ color: "#087f5b" }}>
                      Rp {pkg.price.toLocaleString("id-ID")}
                    </p>
                  </div>
                ))}
              </div>

              {/* Slots */}
              <p className="text-sm font-bold text-slate-900 mb-3">Pilih Sesi Waktu</p>
              <div className="grid grid-cols-2 gap-2 mb-6">
                {destination.slots?.map((slot) => {
                  const rem = slot.total_quota - slot.booked_quota;
                  const isFull = rem <= 0;
                  return (
                    <div
                      key={slot.id}
                      id={`slot-${slot.id}`}
                      onClick={() => !isFull && setSelectedSlot(slot)}
                      className="p-3 rounded-xl text-center transition-all border"
                      style={{
                        cursor: isFull ? "not-allowed" : "pointer",
                        opacity: isFull ? 0.45 : 1,
                        ...(selectedSlot?.id === slot.id
                          ? { background: "#e6fcf5", borderColor: "#087f5b", boxShadow: "0 0 0 1px #087f5b" }
                          : { background: "#fff", borderColor: "#e5e7eb" }),
                      }}
                    >
                      <p className="text-xs font-bold text-slate-800">{slot.time}</p>
                      <p className="text-[11px] mt-0.5 font-semibold" style={{ color: isFull ? "#ef4444" : rem <= 20 ? "#f59e0b" : "#087f5b" }}>
                        {isFull ? "Habis" : `${rem} kuota sisa`}
                      </p>
                    </div>
                  );
                })}
              </div>

              <button
                id="btn-next-booking"
                onClick={() => setStep("booking")}
                disabled={!selectedPackage || !selectedSlot}
                className="w-full py-3.5 rounded-xl font-bold text-white text-base transition-all shadow-md"
                style={{
                  background: selectedPackage && selectedSlot ? "#087f5b" : "#9ca3af",
                  cursor: selectedPackage && selectedSlot ? "pointer" : "not-allowed"
                }}
              >
                Lanjut Pesan Tiket — Rp {selectedPackage?.price?.toLocaleString("id-ID") || "—"}
              </button>
            </div>
          </>
        )}

        {/* STEP: BOOKING FORM */}
        {step === "booking" && (
          <div className="p-6">
            <button onClick={() => setStep("detail")} className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 mb-5 hover:underline">
              ← Kembali ke Detail
            </button>
            <h2 className="text-xl font-bold text-slate-900 mb-1">Data Pengunjung</h2>
            <p className="text-xs text-slate-500 mb-6">{destination.name} · {selectedPackage?.title}</p>

            <form id="booking-form" onSubmit={handleSubmit} className="space-y-4">
              {[
                { id: "visitor_name", label: "Nama Lengkap Pengunjung *", type: "text", placeholder: "Nama sesuai KTP", required: true },
                { id: "visitor_email", label: "Email (Untuk Penerimaan Tiket) *", type: "email", placeholder: "email@domain.com", required: true },
                { id: "visitor_phone", label: "No. WhatsApp / HP (Opsional)", type: "tel", placeholder: "08xxxxxxxxxx", required: false },
              ].map((field) => (
                <div key={field.id}>
                  <label htmlFor={field.id} className="block text-xs font-bold text-slate-700 mb-1.5">{field.label}</label>
                  <input
                    id={field.id}
                    type={field.type}
                    placeholder={field.placeholder}
                    required={field.required}
                    value={form[field.id]}
                    onChange={(e) => setForm({ ...form, [field.id]: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl text-slate-900 text-sm border border-slate-300 outline-none focus:border-emerald-600 transition-all"
                  />
                </div>
              ))}

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mt-2 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Destinasi</span>
                  <span className="font-bold text-slate-800">{destination.name}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Paket Tiket</span>
                  <span className="font-bold text-slate-800">{selectedPackage?.title}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Sesi Waktu</span>
                  <span className="font-bold text-slate-800">{selectedSlot?.time}</span>
                </div>
                <div className="flex justify-between text-slate-900 pt-2 border-t font-bold text-sm">
                  <span>Total Bayar</span>
                  <span style={{ color: "#087f5b" }}>Rp {selectedPackage?.price?.toLocaleString("id-ID")}</span>
                </div>
              </div>

              <button
                id="btn-submit-order"
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl font-bold text-white text-base transition-all shadow-md mt-4"
                style={{ background: loading ? "#9ca3af" : "#087f5b" }}
              >
                {loading ? "Memproses Pemesanan..." : "Bayar & Terbitkan Tiket Instant →"}
              </button>
            </form>
          </div>
        )}

        {/* STEP: SUCCESS & DYNAMIC QR TICKET */}
        {step === "success" && ticket && (
          <div className="p-6 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3 font-bold text-2xl">
              ✓
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">Pemesanan Tiket Berhasil!</h2>
            <p className="text-xs text-slate-500 mb-5">Tunjukkan QR Code berikut kepada petugas gate di pintu masuk.</p>

            <div className="inline-block px-4 py-1.5 rounded-full text-xs font-mono font-bold mb-4 bg-emerald-50 text-emerald-800 border border-emerald-300">
              Kode Tiket: {ticket.ticket_code}
            </div>

            <div className="relative mx-auto w-fit mb-4 p-3 bg-slate-50 rounded-2xl border border-slate-200 shadow-inner">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="Dynamic QR Code Tiket"
                  className="rounded-xl mx-auto"
                />
              )}
              <div
                className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-slate-900 text-emerald-400 font-bold text-xs flex items-center justify-center border-2 border-emerald-500 shadow"
              >
                {countdown}s
              </div>
            </div>

            <p className="text-[11px] text-slate-500 mb-6">
              🔒 QR Code ini diperbarui secara otomatis setiap 30 detik untuk keamanan anti-screenshot.
            </p>

            <div className="text-left p-4 rounded-xl bg-slate-50 border border-slate-200 mb-6 text-xs space-y-2">
              <div className="flex justify-between border-b pb-1.5">
                <span className="text-slate-500">Nama Pengunjung</span>
                <span className="font-bold text-slate-800">{ticket.visitor_name}</span>
              </div>
              <div className="flex justify-between border-b pb-1.5">
                <span className="text-slate-500">Wisata</span>
                <span className="font-bold text-slate-800">{destination.name}</span>
              </div>
              <div className="flex justify-between border-b pb-1.5">
                <span className="text-slate-500">Tanggal Kunjungan</span>
                <span className="font-bold text-slate-800">{ticket.valid_date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status Tiket</span>
                <span className="font-bold text-emerald-700">VALID / ISSUED</span>
              </div>
            </div>

            <button
              id="btn-close-ticket"
              onClick={onClose}
              className="w-full py-3 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
            >
              Selesai / Tutup
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
