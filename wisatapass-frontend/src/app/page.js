"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import DestinationCard from "@/components/DestinationCard";
import DestinationModal from "@/components/DestinationModal";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const CATEGORIES = [
  { name: "Pantai", icon: "🏖️" },
  { name: "Alam", icon: "🏔️" },
  { name: "Waterpark", icon: "💦" },
  { name: "Zoo", icon: "🦁" },
  { name: "Edukasi", icon: "🏛️" },
  { name: "Taman Hiburan", icon: "🎢" },
];

const PROVINCES = [
  "Semua Provinsi",
  "DKI Jakarta",
  "Jawa Barat",
  "Jawa Tengah",
  "Jawa Timur",
  "Bali",
  "Banten",
  "Yogyakarta",
];

export default function Home() {
  const [destinations, setDestinations] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [province, setProvince] = useState("");
  const [date, setDate] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedDestination, setSelectedDestination] = useState(null);

  useEffect(() => {
    fetch(`${API_URL}/destinations`)
      .then((r) => r.json())
      .then((json) => {
        setDestinations(json.data || []);
        setFiltered(json.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    let result = destinations;
    if (selectedCategory) {
      result = result.filter((d) => d.category?.toLowerCase().includes(selectedCategory.toLowerCase()));
    }
    if (province && province !== "Semua Provinsi") {
      result = result.filter((d) => d.province?.toLowerCase() === province.toLowerCase());
    }
    if (search) {
      result = result.filter((d) =>
        d.name.toLowerCase().includes(search.toLowerCase()) ||
        d.province.toLowerCase().includes(search.toLowerCase()) ||
        d.city.toLowerCase().includes(search.toLowerCase())
      );
    }
    setFiltered(result);
  }, [search, province, selectedCategory, destinations]);

  function handleSearchClick() {
    let result = destinations;
    if (province && province !== "Semua Provinsi") {
      result = result.filter((d) => d.province?.toLowerCase() === province.toLowerCase());
    }
    if (search) {
      result = result.filter((d) =>
        d.name.toLowerCase().includes(search.toLowerCase()) ||
        d.province.toLowerCase().includes(search.toLowerCase()) ||
        d.city.toLowerCase().includes(search.toLowerCase())
      );
    }
    setFiltered(result);
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#1f2937]">
      {/* ================= NAVBAR ================= */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-[1200px] mx-auto h-[70px] px-6 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-[#087f5b]">
            WisataPass
          </Link>

          <div className="flex items-center gap-6">
            <Link href="/" className="text-sm text-slate-700 hover:text-[#087f5b] transition-colors font-medium hidden md:inline-block">
              Jelajahi
            </Link>
            <Link href="/daftar-partner" className="text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 transition-all hidden md:inline-block">
              🤝 Daftar Partner
            </Link>
            <Link href="/my-tickets" className="text-sm text-slate-700 hover:text-[#087f5b] transition-colors font-medium flex items-center gap-1">
              🎫 Tiket Saya
            </Link>
            <Link
              href="/login"
              className="border border-[#087f5b] text-[#087f5b] hover:bg-[#087f5b] hover:text-white transition-all px-4 py-2 rounded-lg text-sm font-bold"
            >
              Masuk / Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* ================= HERO ================= */}
      <section
        className="relative min-h-[450px] flex items-center justify-center px-4"
        style={{
          background: `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url("https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1600&q=80") center/cover`,
        }}
      >
        <div className="w-full max-w-[1100px] text-white text-center py-12">
          <h1 className="text-3xl md:text-5xl font-bold mb-3 leading-tight">
            Temukan Tempat Wisata Impianmu
          </h1>
          <p className="text-base md:text-xl text-slate-200 mb-8 max-w-2xl mx-auto">
            Pesan tiket wisata di seluruh Indonesia dengan mudah
          </p>

          {/* Search Box */}
          <div className="bg-white p-4 rounded-2xl shadow-2xl flex flex-col md:flex-row items-center gap-3 text-slate-800 max-w-4xl mx-auto">
            <div className="w-full md:flex-1 text-left px-3 py-2 md:border-r border-slate-200">
              <small className="block text-slate-400 text-xs font-bold mb-1">🔍 Cari Wisata</small>
              <input
                id="search"
                type="text"
                placeholder="Nama tempat wisata"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full outline-none border-none text-sm font-medium bg-transparent"
              />
            </div>

            <div className="w-full md:flex-1 text-left px-3 py-2 md:border-r border-slate-200">
              <small className="block text-slate-400 text-xs font-bold mb-1">📍 Provinsi</small>
              <select
                id="province"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="w-full outline-none border-none text-sm font-medium bg-transparent cursor-pointer"
              >
                {PROVINCES.map((p) => (
                  <option key={p} value={p === "Semua Provinsi" ? "" : p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full md:flex-1 text-left px-3 py-2">
              <small className="block text-slate-400 text-xs font-bold mb-1">📅 Tanggal</small>
              <input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full outline-none border-none text-sm font-medium bg-transparent cursor-pointer"
              />
            </div>

            <button
              onClick={handleSearchClick}
              className="w-full md:w-auto bg-[#087f5b] hover:bg-[#066b4c] text-white font-bold px-6 py-3.5 rounded-xl transition-all shadow-md shrink-0"
            >
              Cari Wisata
            </button>
          </div>
        </div>
      </section>

      {/* ================= MAIN CONTENT ================= */}
      <main className="max-w-[1200px] mx-auto px-6 py-12">
        {/* KATEGORI WISATA */}
        <section className="mb-14">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Kategori Wisata</h2>
            {selectedCategory && (
              <button
                onClick={() => setSelectedCategory("")}
                className="text-xs font-bold text-[#087f5b] hover:underline"
              >
                Reset Filter (Lihat Semua)
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {CATEGORIES.map((cat) => (
              <div
                key={cat.name}
                id={`cat-${cat.name.toLowerCase().replace(/\s+/g, "-")}`}
                onClick={() => setSelectedCategory(selectedCategory === cat.name ? "" : cat.name)}
                className="bg-white p-5 rounded-2xl text-center cursor-pointer transition-all border hover:-translate-y-1 hover:shadow-lg"
                style={{
                  borderColor: selectedCategory === cat.name ? "#087f5b" : "#edf2f7",
                  background: selectedCategory === cat.name ? "#e6fcf5" : "#ffffff",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                }}
              >
                <div className="text-3xl mb-2">{cat.icon}</div>
                <p className="text-sm font-bold text-slate-800">{cat.name}</p>
              </div>
            ))}
          </div>
        </section>

        {/* WISATA POPULER */}
        <section className="mb-14">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Wisata Populer</h2>
            <span className="text-xs text-slate-400 font-medium">
              Menampilkan {filtered.length} destinasi
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-slate-200 h-64 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
              <p className="text-lg font-bold text-slate-700">Wisata Tidak Ditemukan</p>
              <p className="text-sm text-slate-400 mt-1">Coba sesuaikan nama tempat wisata atau filter provinsi.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
              {filtered.map((dest) => (
                <DestinationCard
                  key={dest.id}
                  destination={dest}
                  onClick={() => setSelectedDestination(dest)}
                />
              ))}
            </div>
          )}
        </section>

        {/* JELAJAHI BERDASARKAN PROVINSI */}
        <section className="mb-14">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Jelajahi Berdasarkan Provinsi</h2>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-hide">
            {PROVINCES.filter((p) => p !== "Semua Provinsi").map((p) => (
              <div
                key={p}
                onClick={() => setProvince(province === p ? "" : p)}
                className="whitespace-nowrap bg-white px-5 py-3 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer transition-all hover:border-[#087f5b] hover:text-[#087f5b]"
                style={
                  province === p
                    ? { borderColor: "#087f5b", color: "#087f5b", background: "#e6fcf5" }
                    : {}
                }
              >
                {p}
              </div>
            ))}
          </div>
        </section>

        {/* PROMO */}
        <section id="promo" className="mb-8">
          <div
            className="rounded-2xl p-8 md:p-10 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl"
            style={{
              background: "linear-gradient(100deg, #087f5b, #0ca678)",
            }}
          >
            <div>
              <h2 className="text-2xl md:text-3xl font-extrabold mb-2">🎟️ Liburan Lebih Hemat!</h2>
              <p className="text-slate-100 text-sm md:text-base">
                Dapatkan promo tiket wisata pilihan hanya di WisataPass.
              </p>
            </div>
            <button
              onClick={() => alert("Promo menarik siap digunakan saat checkout tiket pilihan Anda!")}
              className="bg-white text-[#087f5b] hover:bg-slate-100 font-bold px-6 py-3 rounded-xl transition-all shadow-md shrink-0 text-sm"
            >
              Lihat Promo
            </button>
          </div>
        </section>
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="bg-[#111827] text-white mt-16">
        <div className="max-w-[1200px] mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div>
            <h3 className="text-xl font-bold mb-4 text-[#087f5b]">WisataPass</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Platform pemesanan tiket wisata untuk menjelajahi destinasi terbaik di seluruh Indonesia.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold mb-4">WisataPass</h3>
            <div className="space-y-2 text-sm text-slate-400">
              <p><Link href="/" className="hover:text-white transition-colors">Tentang Kami</Link></p>
              <p><Link href="/" className="hover:text-white transition-colors">Cara Pemesanan</Link></p>
              <p><Link href="#promo" className="hover:text-white transition-colors">Promo</Link></p>
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold mb-4">Bantuan</h3>
            <div className="space-y-2 text-sm text-slate-400">
              <p><a href="#" className="hover:text-white transition-colors">Pusat Bantuan</a></p>
              <p><a href="#" className="hover:text-white transition-colors">Syarat & Ketentuan</a></p>
              <p><a href="#" className="hover:text-white transition-colors">Kebijakan Privasi</a></p>
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold mb-4">Ikuti Kami</h3>
            <div className="space-y-2 text-sm text-slate-400">
              <p>Instagram</p>
              <p>TikTok</p>
              <p>Facebook</p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 text-center py-6 text-xs text-slate-500">
          © 2026 WisataPass. All Rights Reserved.
        </div>
      </footer>

      {/* Destination Modal */}
      {selectedDestination && (
        <DestinationModal
          destination={selectedDestination}
          onClose={() => setSelectedDestination(null)}
        />
      )}
    </div>
  );
}
