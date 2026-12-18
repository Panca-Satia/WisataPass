"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import DestinationCard from "@/components/DestinationCard";
import DestinationModal from "@/components/DestinationModal";
import WisataPassAssistant from "@/components/WisataPassAssistant";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const CATEGORIES = [
  { name: "Semua", icon: "✨" },
  { name: "Pantai", icon: "🏖️" },
  { name: "Alam", icon: "🏔️" },
  { name: "Budaya & Sejarah", icon: "🏛️" },
  { name: "Zoo", icon: "🦁" },
  { name: "Waterpark", icon: "💦" },
  { name: "Taman Hiburan", icon: "🎢" },
  { name: "Edukasi", icon: "🎓" },
];

const PROVINCES = [
  "Semua Provinsi",
  "DKI Jakarta",
  "Jawa Barat",
  "Jawa Tengah",
  "Jawa Timur",
  "Bali",
  "DI Yogyakarta",
  "Nusa Tenggara Barat",
  "Sumatera Utara",
];

const ITEMS_PER_PAGE = 8;

export default function Home() {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedDestination, setSelectedDestination] = useState(null);

  // Filters State
  const [search, setSearch] = useState("");
  const [province, setProvince] = useState("Semua Provinsi");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [typeFilter, setTypeFilter] = useState("ALL"); // ALL | partner | informasi
  const [priceSort, setPriceSort] = useState("POPULAR"); // POPULAR | CHEAPEST | EXPENSIVE
  const [ratingFilter, setRatingFilter] = useState("ALL"); // ALL | 4.5 | 4.0 | 3.5

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const storedUser = localStorage.getItem("wisatapass_user") || localStorage.getItem("user");
    if (storedUser) {
      try {
        setCurrentUser(JSON.parse(storedUser));
      } catch (e) {}
    }

    fetchDestinations();
  }, []);

  async function fetchDestinations() {
    setLoading(true);
    try {
      // Ambil seluruh destinasi aktif
      const res = await fetch(`${API_URL}/destinations?per_page=100`);
      const json = await res.json();
      const list = json.data || (Array.isArray(json) ? json : []);
      setDestinations(list);
    } catch (e) {
      console.error("Gagal mengambil destinasi:", e);
    } finally {
      setLoading(false);
    }
  }

  // Reset pagination saat filter berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [search, province, selectedCategory, typeFilter, priceSort, ratingFilter]);

  // Cek apakah ada filter aktif
  const hasActiveFilters = Boolean(
    search ||
    province !== "Semua Provinsi" ||
    selectedCategory !== "Semua" ||
    typeFilter !== "ALL" ||
    priceSort !== "POPULAR" ||
    ratingFilter !== "ALL"
  );

  function handleResetFilters() {
    setSearch("");
    setProvince("Semua Provinsi");
    setSelectedCategory("Semua");
    setTypeFilter("ALL");
    setPriceSort("POPULAR");
    setRatingFilter("ALL");
    setCurrentPage(1);
  }

  // Filter & Sort Pipeline
  const filteredDestinations = useMemo(() => {
    return destinations
      .filter((dest) => {
        // 1. Search Query
        if (search.trim()) {
          const q = search.toLowerCase();
          const matchName = dest.name?.toLowerCase().includes(q);
          const matchCity = dest.city?.toLowerCase().includes(q);
          const matchProv = dest.province?.toLowerCase().includes(q);
          const matchDesc = dest.description?.toLowerCase().includes(q);
          const matchCat  = dest.category?.toLowerCase().includes(q);
          if (!matchName && !matchCity && !matchProv && !matchDesc && !matchCat) {
            return false;
          }
        }

        // 2. Provinsi
        if (province !== "Semua Provinsi") {
          if (dest.province?.toLowerCase() !== province.toLowerCase()) {
            return false;
          }
        }

        // 3. Kategori
        if (selectedCategory !== "Semua") {
          if (!dest.category?.toLowerCase().includes(selectedCategory.toLowerCase())) {
            return false;
          }
        }

        // 4. Tipe Wisata (Partner vs Informasi)
        if (typeFilter !== "ALL") {
          if (dest.type !== typeFilter) {
            return false;
          }
        }

        // 5. Rating Filter
        if (ratingFilter !== "ALL") {
          const minRating = parseFloat(ratingFilter);
          if ((dest.rating || 0) < minRating) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        const pkgsA = a.ticket_packages || a.ticketPackages || a.packages || [];
        const minPriceA = a.price_from || (pkgsA.length ? Math.min(...pkgsA.map((p) => p.price)) : 0);

        const pkgsB = b.ticket_packages || b.ticketPackages || b.packages || [];
        const minPriceB = b.price_from || (pkgsB.length ? Math.min(...pkgsB.map((p) => p.price)) : 0);

        if (priceSort === "CHEAPEST") {
          return minPriceA - minPriceB;
        }
        if (priceSort === "EXPENSIVE") {
          return minPriceB - minPriceA;
        }
        // POPULAR: Urutkan rating tertinggi lalu reviews terbanyak
        if ((b.rating || 0) !== (a.rating || 0)) {
          return (b.rating || 0) - (a.rating || 0);
        }
        return (b.reviews_count || 0) - (a.reviews_count || 0);
      });
  }, [destinations, search, province, selectedCategory, typeFilter, priceSort, ratingFilter]);

  // Pagination Calculations
  const totalItems = filteredDestinations.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedDestinations = filteredDestinations.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  function handleLogout() {
    localStorage.clear();
    setCurrentUser(null);
    window.location.reload();
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col font-sans">
      {/* ================= NAVBAR ================= */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 shadow-2xs">
        <div className="max-w-7xl mx-auto h-18 px-4 sm:px-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#087f5b] to-[#0ca678] text-white font-black flex items-center justify-center text-lg shadow-md">
              WP
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-[#087f5b]">WisataPass</span>
              <span className="hidden sm:block text-[10px] font-semibold text-slate-400 uppercase tracking-wider -mt-1">
                Marketplace Tiket Wisata
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/daftar-partner"
              className="text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 rounded-xl border border-emerald-200 transition-all hidden md:inline-flex items-center gap-1.5"
            >
              🤝 Gabung Mitra Wisata
            </Link>

            <Link
              href="/my-tickets"
              className="text-xs font-bold text-slate-700 hover:text-[#087f5b] transition-colors flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 px-3.5 py-2 rounded-xl"
            >
              🎫 Tiket Saya
            </Link>

            {currentUser ? (
              /* PROFIL USER DI UJUNG KANAN NAVBAR */
              <div className="flex items-center gap-2.5 bg-slate-100 p-1.5 pr-3 rounded-full border border-slate-200">
                {currentUser.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.name}
                    className="w-8 h-8 rounded-full object-cover shadow"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#087f5b] text-white font-black flex items-center justify-center text-xs shadow">
                    {currentUser.name?.charAt(0)?.toUpperCase()}
                  </div>
                )}
                <div className="text-left text-xs hidden sm:block">
                  <p className="font-bold text-slate-800 leading-tight max-w-[120px] truncate">
                    {currentUser.name}
                  </p>
                  <span className="text-[10px] font-extrabold text-[#087f5b] uppercase tracking-wider">
                    {currentUser.role}
                  </span>
                </div>
                {currentUser.role !== "CUSTOMER" && (
                  <Link
                    href="/dashboard"
                    className="bg-[#087f5b] hover:bg-[#066b4c] text-white text-[11px] font-bold px-3 py-1 rounded-full shadow transition-all"
                  >
                    Dashboard
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 transition-colors ml-0.5 cursor-pointer"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="bg-[#087f5b] hover:bg-[#066b4c] text-white transition-all px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-emerald-900/10 flex items-center gap-1.5"
              >
                <span>Masuk Akun</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ================= HERO & SEARCH ================= */}
      <section
        className="relative min-h-[400px] flex items-center justify-center px-4 py-16"
        style={{
          background: `linear-gradient(rgba(15, 23, 42, 0.65), rgba(15, 23, 42, 0.75)), url("https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1800&q=80") center/cover`,
        }}
      >
        <div className="w-full max-w-4xl text-white text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold mb-4 backdrop-blur-md">
            🌴 Eksplorasi Wisata Terbaik Nusantara
          </div>
          <h1 className="text-3xl sm:text-5xl font-black mb-3 leading-tight tracking-tight">
            Temukan & Pesan Tiket Wisata Impianmu
          </h1>
          <p className="text-sm sm:text-base text-slate-200 mb-8 max-w-xl mx-auto font-medium">
            Jelajahi keindahan alam, bahari, budaya, hingga taman hiburan modern di seluruh Indonesia.
          </p>

          {/* Search Box Terpadu */}
          <div className="bg-white p-3.5 sm:p-4 rounded-3xl shadow-2xl flex flex-col md:flex-row items-center gap-3 text-slate-800 max-w-3xl mx-auto border border-white/40">
            {/* Input Nama */}
            <div className="w-full md:flex-1 text-left px-3 py-1.5 md:border-r border-slate-200">
              <small className="block text-slate-400 text-[11px] font-extrabold uppercase tracking-wider mb-1">
                🔍 Cari Nama / Kata Kunci
              </small>
              <input
                id="search-input"
                type="text"
                placeholder="Nama wisata, kota, pantai, dll..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full outline-none border-none text-xs sm:text-sm font-semibold text-slate-800 bg-transparent placeholder:text-slate-400"
              />
            </div>

            {/* Dropdown Provinsi */}
            <div className="w-full md:w-56 text-left px-3 py-1.5">
              <small className="block text-slate-400 text-[11px] font-extrabold uppercase tracking-wider mb-1">
                📍 Pilih Provinsi
              </small>
              <select
                id="province-select"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="w-full outline-none border-none text-xs sm:text-sm font-semibold text-slate-800 bg-transparent cursor-pointer"
              >
                {PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Reset / Action Button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="w-full md:w-auto bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold px-4 py-3 rounded-2xl transition-all text-xs shrink-0 cursor-pointer"
                title="Reset Semua Filter"
              >
                Reset ✕
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ================= MAIN CONTENT ================= */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex-1 w-full">
        {/* KATEGORI WISATA (ICON CHIPS) */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Kategori Wisata</h2>
              <p className="text-xs text-slate-500">Pilih kategori yang sesuai dengan preferensi petualangan Anda</p>
            </div>
            {selectedCategory !== "Semua" && (
              <button
                onClick={() => setSelectedCategory("Semua")}
                className="text-xs font-bold text-[#087f5b] hover:underline cursor-pointer"
              >
                Tampilkan Semua Kategori
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3">
            {CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`p-3.5 rounded-2xl text-center cursor-pointer transition-all border flex flex-col items-center justify-center gap-1.5 ${
                    isActive
                      ? "bg-emerald-50 border-[#087f5b] text-[#087f5b] shadow-sm ring-1 ring-[#087f5b]"
                      : "bg-white border-slate-200 hover:border-slate-300 hover:-translate-y-0.5 text-slate-700"
                  }`}
                >
                  <span className="text-2xl">{cat.icon}</span>
                  <span className="text-xs font-bold truncate max-w-full">{cat.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* PANEL FILTER LANJUTAN & SORTIR */}
        <section className="mb-8 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Filter Group: Tipe & Rating */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Tipe Wisata */}
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setTypeFilter("ALL")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    typeFilter === "ALL" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Semua Tipe
                </button>
                <button
                  type="button"
                  onClick={() => setTypeFilter("partner")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    typeFilter === "partner" ? "bg-emerald-600 text-white shadow-xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  ✓ Bisa Beli Tiket
                </button>
                <button
                  type="button"
                  onClick={() => setTypeFilter("informasi")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    typeFilter === "informasi" ? "bg-blue-600 text-white shadow-xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  ℹ Katalog Info
                </button>
              </div>

              {/* Rating Filter */}
              <div className="flex items-center gap-1">
                <span className="text-xs text-slate-400 font-semibold ml-2">Rating:</span>
                <select
                  value={ratingFilter}
                  onChange={(e) => setRatingFilter(e.target.value)}
                  className="bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl px-3 py-2 outline-none cursor-pointer"
                >
                  <option value="ALL">Semua Rating</option>
                  <option value="4.5">⭐ 4.5 ke atas</option>
                  <option value="4.0">⭐ 4.0 ke atas</option>
                  <option value="3.5">⭐ 3.5 ke atas</option>
                </select>
              </div>
            </div>

            {/* Sort Group: Harga & Popularitas */}
            <div className="flex items-center gap-2 self-start lg:self-center">
              <span className="text-xs text-slate-400 font-semibold">Urutkan:</span>
              <select
                value={priceSort}
                onChange={(e) => setPriceSort(e.target.value)}
                className="bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl px-3 py-2 outline-none cursor-pointer"
              >
                <option value="POPULAR">Paling Populer (Rating)</option>
                <option value="CHEAPEST">Harga Tiket Termurah</option>
                <option value="EXPENSIVE">Harga Tiket Tertinggi</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline ml-2 cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ================= LISTING DESTINASI ================= */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Daftar Destinasi Wisata</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Menampilkan <strong>{paginatedDestinations.length}</strong> dari total{" "}
                <strong>{totalItems}</strong> destinasi yang sesuai kriteria
              </p>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-white rounded-2xl h-72 border border-slate-200 animate-pulse p-4 space-y-3">
                  <div className="h-40 bg-slate-200 rounded-xl" />
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : totalItems === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 max-w-lg mx-auto shadow-sm">
              <div className="text-5xl mb-3">🔍</div>
              <h3 className="text-lg font-extrabold text-slate-800 mb-1">Destinasi Tidak Ditemukan</h3>
              <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                Tidak ada tempat wisata yang sesuai dengan filter atau kata kunci yang Anda masukkan.
              </p>
              <button
                onClick={handleResetFilters}
                className="px-5 py-2.5 rounded-xl font-bold text-xs bg-[#087f5b] hover:bg-[#066b4c] text-white transition-all shadow"
              >
                Reset Semua Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {paginatedDestinations.map((dest) => (
                <DestinationCard
                  key={dest.id}
                  destination={dest}
                  onClick={() => setSelectedDestination(dest)}
                />
              ))}
            </div>
          )}

          {/* ================= PAGINATION CONTROLS ================= */}
          {!loading && totalPages > 1 && (
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200 pt-6">
              <span className="text-xs text-slate-500 font-medium">
                Halaman <strong>{currentPage}</strong> dari <strong>{totalPages}</strong> ({totalItems} destinasi)
              </span>

              <div className="flex items-center gap-1.5">
                {/* Previous Button */}
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 transition-colors cursor-pointer"
                >
                  ← Sebelumnya
                </button>

                {/* Page Numbers */}
                {[...Array(totalPages)].map((_, i) => {
                  const pageNum = i + 1;
                  const isActive = pageNum === currentPage;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-9 h-9 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#087f5b] text-white shadow-md"
                          : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                {/* Next Button */}
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 transition-colors cursor-pointer"
                >
                  Selanjutnya →
                </button>
              </div>
            </div>
          )}
        </section>

        {/* PROMO BANNER */}
        <section className="mb-10">
          <div className="rounded-3xl p-8 sm:p-10 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl bg-gradient-to-r from-[#087f5b] to-[#0ca678]">
            <div>
              <span className="bg-white/20 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
                Sistem E-Ticket Wisata
              </span>
              <h2 className="text-2xl sm:text-3xl font-black mt-2 mb-1">🎟️ 1 Orang = 1 Tiket = 1 Dynamic QR Code</h2>
              <p className="text-slate-100 text-xs sm:text-sm max-w-xl">
                Beli tiket rombongan, keluarga, atau solo dengan mudah. Setiap pengunjung mendapatkan barcode QR unik anti-screenshot untuk validasi gerbang yang cepat.
              </p>
            </div>
            <Link
              href="/my-tickets"
              className="bg-white text-[#087f5b] hover:bg-slate-50 font-extrabold px-6 py-3.5 rounded-2xl transition-all shadow-md shrink-0 text-xs"
            >
              Cek Tiket Saya →
            </Link>
          </div>
        </section>
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="bg-slate-900 text-white border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white font-black flex items-center justify-center text-sm">
                WP
              </div>
              <span className="text-lg font-black text-emerald-400">WisataPass</span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Platform marketplace direktori dan tiket wisata terlengkap di Indonesia dengan sistem Dynamic QR Code anti-screenshot.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">Jelajahi</h4>
            <div className="space-y-2 text-xs text-slate-400">
              <p><Link href="/" className="hover:text-white transition-colors">Wisata Populer</Link></p>
              <p><Link href="/daftar-partner" className="hover:text-white transition-colors">Pendaftaran Mitra Pengelola</Link></p>
              <p><Link href="/my-tickets" className="hover:text-white transition-colors">E-Ticket & Riwayat</Link></p>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">Bantuan & Panduan</h4>
            <div className="space-y-2 text-xs text-slate-400">
              <p className="text-slate-400">Prinsip 1 Tiket 1 QR</p>
              <p className="text-slate-400">Komisi Platform 5%</p>
              <p className="text-slate-400">Verifikasi Gate Scanner</p>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">Asisten Wisata</h4>
            <p className="text-xs text-slate-400 leading-relaxed mb-3">
              Gunakan widget <strong>WisataPass Assistant</strong> di pojok kanan bawah untuk bertanya rekomendasi destinasi, tiket, dan informasi wisata.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-800 text-center py-5 text-[11px] text-slate-500">
          © 2026 WisataPass Indonesia. Seluruh hak cipta dilindungi.
        </div>
      </footer>

      {/* ================= MODAL DESTINASI ================= */}
      {selectedDestination && (
        <DestinationModal
          destination={selectedDestination}
          onClose={() => setSelectedDestination(null)}
        />
      )}

      {/* ================= CHATBOT ASSISTANT ================= */}
      <WisataPassAssistant
        destinations={destinations}
        onSelectDestination={(d) => setSelectedDestination(d)}
      />
    </div>
  );
}
