"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function DestinationModal({ destination, onClose }) {
  const router = useRouter();
  const isPartner = destination.type === "partner";

  const [selectedPackage, setSelectedPackage] = useState(destination.packages?.[0] || null);
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split("T")[0]);
  const [quantity, setQuantity] = useState(1);
  const [visitorName, setVisitorName] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");

  const [step, setStep] = useState("detail"); // detail | booking
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  async function handleCreateOrder(e) {
    e.preventDefault();
    setErrorMsg("");

    if (!isPartner) {
      setErrorMsg("Wisata jenis Informasi tidak dapat dipesan.");
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`${API_URL}/customer/orders`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          destination_id: destination.id,
          package_id: selectedPackage?.id,
          visit_date: visitDate,
          quantity: parseInt(quantity),
          visitor_name: visitorName,
          visitor_email: visitorEmail,
          visitor_phone: visitorPhone,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        // Redirect to checkout or my-tickets with payment instructions
        onClose();
        router.push(`/my-tickets?order_id=${data.order_id}&status=created`);
      } else {
        setErrorMsg(data.message || data.errors ? JSON.stringify(data.errors) : "Gagal membuat pesanan.");
      }
    } catch (err) {
      setErrorMsg("Gagal terhubung ke server backend WisataPass.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white text-slate-800"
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

        {/* Header Image & Badges */}
        <div className="relative h-60 w-full overflow-hidden bg-slate-100">
          <img
            src={destination.image_url || destination.image}
            alt={destination.name}
            className="w-full h-full object-cover"
          />
          <div
            className={`absolute top-4 left-4 text-xs font-extrabold px-3 py-1 rounded-full shadow text-white ${
              isPartner ? "bg-emerald-600" : "bg-blue-600"
            }`}
          >
            {isPartner ? "✓ Partner Official WisataPass" : "ℹ Wisata Informasi (Katalog)"}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6">
          {step === "detail" && (
            <>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">{destination.name}</h2>
                  <p className="text-sm font-semibold text-slate-500 mt-0.5">📍 {destination.city}, {destination.province}</p>
                </div>
                <div className="text-sm font-bold text-amber-500 flex items-center gap-1">
                  ⭐ {destination.rating}
                  <span className="text-slate-400 font-normal text-xs">({destination.reviews_count?.toLocaleString("id-ID")})</span>
                </div>
              </div>

              {/* Description */}
              <p className="text-slate-600 text-sm mb-5 leading-relaxed">{destination.description}</p>

              {/* Operating Hours & Address */}
              <div className="space-y-2 mb-5 text-xs">
                {destination.operating_hours && (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">🕒 Jam Operasional:</span>
                    <span className="font-bold text-slate-800">{destination.operating_hours}</span>
                  </div>
                )}
                {destination.address && (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">📍 Alamat Lengkap:</span>
                    <span className="font-bold text-slate-800 text-right">{destination.address}</span>
                  </div>
                )}
                {destination.maps_url && (
                  <a
                    href={destination.maps_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-xs font-bold text-blue-600 hover:underline mt-1"
                  >
                    🗺️ Buka di Google Maps →
                  </a>
                )}
              </div>

              {/* Facilities */}
              {destination.facilities?.length > 0 && (
                <div className="mb-5">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Fasilitas</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {destination.facilities.map((fac, i) => (
                      <span key={i} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium">
                        ✓ {fac}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Rules */}
              {destination.rules?.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Peraturan & Ketentuan</h4>
                  <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
                    {destination.rules.map((rule, i) => (
                      <li key={i}>{rule}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* NON-PARTNER INFORMASI BANNER */}
              {!isPartner ? (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs leading-relaxed">
                  <p className="font-bold text-sm mb-1">ℹ️ Wisata Informasi</p>
                  <p className="mb-3">
                    Tempat wisata ini belum menjadi mitra WisataPass. Informasi di atas disediakan sebagai data katalog publik bagi wisatawan. Tiket tidak dapat dipesan melalui platform WisataPass.
                  </p>
                  <button
                    onClick={onClose}
                    className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
                  >
                    Tutup Informasi
                  </button>
                </div>
              ) : (
                /* PARTNER TICKETING SECTION */
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-3">Pilih Paket Tiket</h3>
                  {destination.packages?.length > 0 ? (
                    <div className="space-y-2 mb-6">
                      {destination.packages.map((pkg) => (
                        <div
                          key={pkg.id}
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
                            <p className="text-xs text-slate-500 mt-0.5">{pkg.nationality_type} · {pkg.day_type}</p>
                          </div>
                          <p className="text-base font-extrabold" style={{ color: "#087f5b" }}>
                            Rp {pkg.price.toLocaleString("id-ID")}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 mb-4">Belum ada paket tiket aktif yang tersedia.</p>
                  )}

                  <button
                    onClick={() => setStep("booking")}
                    disabled={!selectedPackage}
                    className="w-full py-3.5 rounded-xl font-bold text-white text-base transition-all shadow-md bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed"
                  >
                    Pesan Tiket Sekarang — Rp {selectedPackage?.price?.toLocaleString("id-ID") || 0}
                  </button>
                </div>
              )}
            </>
          )}

          {/* STEP: BOOKING FORM (PARTNER ONLY) */}
          {step === "booking" && isPartner && (
            <div>
              <button onClick={() => setStep("detail")} className="text-xs font-bold text-emerald-700 hover:underline mb-4">
                ← Kembali ke Detail
              </button>

              <h2 className="text-xl font-bold text-slate-900 mb-1">Formulir Pemesanan Tiket</h2>
              <p className="text-xs text-slate-500 mb-5">{destination.name} — Paket: {selectedPackage?.title}</p>

              {errorMsg && (
                <div className="p-3 mb-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleCreateOrder} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Kunjungan *</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split("T")[0]}
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 focus:border-emerald-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Jumlah Tiket *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={selectedPackage?.max_per_order || 10}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 focus:border-emerald-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nama Pengunjung Utama *</label>
                  <input
                    type="text"
                    required
                    placeholder="Sesuai KTP/Kartu Identitas"
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 focus:border-emerald-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Penerima Tiket *</label>
                  <input
                    type="email"
                    required
                    placeholder="email@domain.com"
                    value={visitorEmail}
                    onChange={(e) => setVisitorEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 focus:border-emerald-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">No. HP / WhatsApp (Opsional)</label>
                  <input
                    type="tel"
                    placeholder="081234567890"
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 focus:border-emerald-600 outline-none"
                  />
                </div>

                {/* Price Breakdown */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5 mt-4">
                  <div className="flex justify-between text-slate-600">
                    <span>Harga Tiket per Orang</span>
                    <span>Rp {selectedPackage?.price?.toLocaleString("id-ID")}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Jumlah Tiket</span>
                    <span>{quantity}x</span>
                  </div>
                  <div className="flex justify-between text-slate-900 pt-2 border-t font-bold text-sm">
                    <span>Total Pembayaran</span>
                    <span className="text-emerald-700 font-extrabold">
                      Rp {((selectedPackage?.price || 0) * parseInt(quantity || 1)).toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl font-bold text-white text-sm bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 transition-all shadow mt-2"
                >
                  {loading ? "Memproses Pemesanan..." : "Lanjutkan Pembayaran →"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
