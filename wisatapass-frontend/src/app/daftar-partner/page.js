"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function DaftarPartner() {
  const router = useRouter();
  const [existingDestinations, setExistingDestinations] = useState([]);
  const [isClaiming, setIsClaiming] = useState(false);
  const [selectedDestId, setSelectedDestId] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    business_name: "",
    business_address: "",
    destination_name: "",
    destination_province: "Jawa Barat",
    destination_city: "Bogor",
    destination_category: "Alam & Petualangan",
    destination_description: "",
    website_url: "",
    social_media: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    // Fetch Wisata Informasi catalog so user can claim existing wisatapass entry if applicable
    fetch(`${API_URL}/destinations?type=informasi`)
      .then((res) => res.json())
      .then((data) => setExistingDestinations(data.data || []))
      .catch(() => {});
  }, []);

  function handleSelectExisting(e) {
    const destId = e.target.value;
    setSelectedDestId(destId);
    if (!destId) {
      setIsClaiming(false);
      setForm((prev) => ({
        ...prev,
        destination_name: "",
        destination_province: "Jawa Barat",
        destination_city: "",
        destination_category: "Alam & Petualangan",
        destination_description: "",
      }));
      return;
    }
    const found = existingDestinations.find((d) => d.id === destId);
    if (found) {
      setIsClaiming(true);
      setForm((prev) => ({
        ...prev,
        destination_name: found.name,
        destination_province: found.province,
        destination_city: found.city,
        destination_category: found.category,
        destination_description: found.description || "",
      }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      const payload = {
        ...form,
        existing_destination_id: selectedDestId || undefined,
      };

      const res = await fetch(`${API_URL}/partner/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (res.ok) {
        setSuccess(true);
      } else {
        setErrorMsg(json.message || (json.errors ? JSON.stringify(json.errors) : "Gagal mendaftar. Silakan periksa kembali data Anda."));
      }
    } catch (err) {
      setErrorMsg("Gagal terhubung ke server backend.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* HEADER */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto h-[70px] px-6 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-[#087f5b]">
            WisataPass <span className="text-xs text-slate-500 font-normal">Mitra Partner</span>
          </Link>
          <Link href="/" className="text-sm font-bold text-slate-600 hover:text-[#087f5b]">
            ← Kembali ke Katalog
          </Link>
        </div>
      </header>

      {/* BODY */}
      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="text-center mb-10">
          <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold mb-3">
            🤝 Pendaftaran Partner Resmi WisataPass
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 mb-2">
            Bergabung Jadi Partner WisataPass
          </h1>
          <p className="text-sm text-slate-500 max-w-xl mx-auto">
            Jual tiket secara online, kelola booking, dapatkan validasi QR E-ticket instant, dan perluas jangkauan wisatawan di seluruh Indonesia. Pendaftaran **GRATIS** dengan sistem bagi hasil komisi 5%.
          </p>
        </div>

        {success ? (
          <div className="bg-white p-8 rounded-2xl border border-emerald-200 shadow-xl text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-3xl font-bold mx-auto">
              ✓
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Pendaftaran Berhasil Dikirim!</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Pengajuan kemitraan Anda telah diterima oleh sistem dan berstatus <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">Pending</span>. Tim Admin WisataPass akan melakukan evaluasi dan verifikasi dalam <strong>1 x 24 jam</strong>.
            </p>
            <div className="pt-4">
              <Link
                href="/"
                className="inline-block bg-[#087f5b] hover:bg-[#066b4c] text-white font-bold px-6 py-3 rounded-xl text-sm transition-all shadow-md"
              >
                Kembali ke Halaman Utama →
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl border border-slate-200 shadow-md space-y-8">
            {errorMsg && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold">
                ⚠️ {errorMsg}
              </div>
            )}

            {/* OPTION: KLAIM WISATA EXISTING */}
            {existingDestinations.length > 0 && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                <label className="block text-xs font-bold text-blue-900 mb-1">
                  Klaim Tempat Wisata Informasi yang Sudah Ada di WisataPass (Opsional)
                </label>
                <p className="text-xs text-blue-700 mb-3">
                  Pilih jika tempat wisata Anda sudah terdaftar sebagai wisata jenis Informasi di sistem WisataPass.
                </p>
                <select
                  value={selectedDestId}
                  onChange={handleSelectExisting}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm border border-blue-300 text-slate-800 bg-white font-medium outline-none"
                >
                  <option value="">-- Buat Pendaftaran Tempat Wisata Baru --</option>
                  {existingDestinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.city}, {d.province})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* SECTION 1: AKUN PENGELOLA */}
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                👤 1. Data Akun Pengelola Wisata
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap Penanggung Jawab *</label>
                  <input
                    type="text"
                    required
                    placeholder="Nama Pengelola"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">No. Handphone / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    placeholder="081234567890"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Pengelola (Untuk Login) *</label>
                  <input
                    type="email"
                    required
                    placeholder="pengelola@domain.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Password Akun *</label>
                  <input
                    type="password"
                    required
                    placeholder="Minimal 8 karakter"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 2: PROFIL USAHA */}
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                🏢 2. Informasi Perusahaan / Pengelola
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nama Perusahaan / Pengelola Usaha *</label>
                  <input
                    type="text"
                    required
                    placeholder="PT / CV / Kelompok Sadar Wisata"
                    value={form.business_name}
                    onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Kantor / Kantor Usaha *</label>
                  <input
                    type="text"
                    required
                    placeholder="Jl. Merdeka No. 123"
                    value={form.business_address}
                    onChange={(e) => setForm({ ...form, business_address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 3: DATA DESTINASI WISATA */}
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                🏞️ 3. Informasi Destinasi Wisata
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nama Tempat Wisata *</label>
                  <input
                    type="text"
                    required
                    disabled={isClaiming}
                    placeholder="Contoh: Taman Safari Indonesia"
                    value={form.destination_name}
                    onChange={(e) => setForm({ ...form, destination_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600 disabled:bg-slate-100"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Provinsi *</label>
                    <input
                      type="text"
                      required
                      placeholder="Jawa Barat"
                      value={form.destination_province}
                      onChange={(e) => setForm({ ...form, destination_province: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Kota / Kabupaten *</label>
                    <input
                      type="text"
                      required
                      placeholder="Bogor"
                      value={form.destination_city}
                      onChange={(e) => setForm({ ...form, destination_city: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Kategori *</label>
                    <select
                      value={form.destination_category}
                      onChange={(e) => setForm({ ...form, destination_category: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600 bg-white"
                    >
                      {["Alam & Petualangan", "Pantai & Bahari", "Keluarga", "Budaya & Sejarah", "Taman & Wahana", "Wisata Edukasi"].map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi Wisata</label>
                  <textarea
                    rows="3"
                    placeholder="Penjelasan singkat daya tarik tempat wisata..."
                    value={form.destination_description}
                    onChange={(e) => setForm({ ...form, destination_description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 4: KONTAK VERIFIKASI */}
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                📞 4. Kontak Operasional
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nama Kontak Operasional *</label>
                  <input
                    type="text"
                    required
                    placeholder="Nama Kontak"
                    value={form.contact_name}
                    onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Operasional *</label>
                  <input
                    type="email"
                    required
                    placeholder="kontak@domain.com"
                    value={form.contact_email}
                    onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">No. Telp Operasional *</label>
                  <input
                    type="tel"
                    required
                    placeholder="081234567890"
                    value={form.contact_phone}
                    onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl text-base font-bold text-white bg-[#087f5b] hover:bg-[#066b4c] transition-all shadow-lg disabled:bg-slate-400"
            >
              {loading ? "Mengirim Pendaftaran..." : "Kirim Pendaftaran Partner →"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
