"use client";

import { useState, useEffect } from "react";
import DestinationCard from "@/components/DestinationCard";
import DestinationModal from "@/components/DestinationModal";

import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const CATEGORIES = ["Semua", "Taman Hiburan & Pantai", "Budaya & Sejarah", "Alam & Petualangan", "Bahari"];

export default function Home() {
  const [destinations, setDestinations] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetch(`${API_URL}/destinations`)
      .then((r) => r.json())
      .then((json) => {
        setDestinations(json.data);
        setFiltered(json.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    let result = destinations;
    if (category !== "Semua") result = result.filter((d) => d.category === category);
    if (search) result = result.filter((d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.province.toLowerCase().includes(search.toLowerCase()) ||
      d.city.toLowerCase().includes(search.toLowerCase())
    );
    setFiltered(result);
  }, [search, category, destinations]);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0f172a" }}>
      {/* Top Navbar */}
      <nav className="border-b px-8 py-4 flex items-center justify-between" style={{ borderColor: "rgba(255,255,255,0.08)", background: "rgba(15,23,42,0.8)", backdropFilter: "blur(12px)" }}>
        <Link href="/" className="flex items-center gap-2 font-extrabold text-white text-xl">
          <span className="text-emerald-400">Wisata</span>Pass
        </Link>

        <div className="flex items-center gap-4 text-xs font-bold">
          <Link href="/my-tickets" id="nav-my-tickets" className="px-4 py-2 rounded-xl text-white transition-all flex items-center gap-1.5" style={{ background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.3)" }}>
            🎫 Tiket Saya
          </Link>
          <Link href="/login" id="nav-login" className="px-4 py-2 rounded-xl text-slate-300 hover:text-white transition-all" style={{ background: "rgba(255,255,255,0.06)" }}>
            Login Admin / Pengelola ➔
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <div
        className="relative flex flex-col items-center justify-center text-center px-6"
        style={{
          minHeight: "55vh",
          background: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)",
        }}
      >
        {/* Animated background dots */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full opacity-20 animate-pulse"
              style={{
                width: Math.random() * 4 + 2 + "px",
                height: Math.random() * 4 + 2 + "px",
                background: "#10b981",
                top: Math.random() * 100 + "%",
                left: Math.random() * 100 + "%",
                animationDelay: Math.random() * 3 + "s",
              }}
            />
          ))}
        </div>

        <div className="relative z-10">
          {/* Badge */}
          <div
            className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-1.5 rounded-full mb-6"
            style={{ background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.3)", color: "#10b981" }}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Platform Tiket Wisata #1 Indonesia
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold mb-4 text-white leading-tight">
            Wisata<span style={{ color: "#10b981" }}>Pass</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-300 mb-8 max-w-2xl mx-auto leading-relaxed">
            Jelajahi ratusan destinasi wisata Indonesia. Pesan tiket, pilih jadwal, dan scan QR untuk masuk — semua dalam satu platform.
          </p>

          {/* Search */}
          <div
            className="flex items-center gap-3 rounded-2xl px-5 py-4 mx-auto max-w-xl w-full"
            style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)", backdropFilter: "blur(12px)" }}
          >
            <svg className="w-5 h-5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              id="search-destination"
              className="flex-1 bg-transparent text-white placeholder-slate-400 outline-none text-sm"
              placeholder="Cari destinasi, kota, atau provinsi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-10">
        {/* Category Filter */}
        <div className="flex gap-3 overflow-x-auto pb-2 mb-8 scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              id={`cat-${cat.replace(/\s+/g, "-").toLowerCase()}`}
              onClick={() => setCategory(cat)}
              className="shrink-0 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-200"
              style={
                category === cat
                  ? { background: "#10b981", color: "#fff", boxShadow: "0 0 20px rgba(16,185,129,0.4)" }
                  : { background: "rgba(255,255,255,0.06)", color: "#94a3b8", border: "1px solid rgba(255,255,255,0.1)" }
              }
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">
            {loading ? "Memuat destinasi..." : `${filtered.length} Destinasi Wisata`}
          </h2>
        </div>

        {/* Destination Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse rounded-2xl h-80" style={{ background: "#1e293b" }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-500">
            <svg className="w-16 h-16 mb-4 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-lg font-medium">Destinasi tidak ditemukan</p>
            <p className="text-sm mt-1">Coba kata kunci lain atau ganti kategori</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((dest) => (
              <DestinationCard key={dest.id} destination={dest} onClick={() => setSelected(dest)} />
            ))}
          </div>
        )}
      </div>

      {/* Destination Detail Modal */}
      {selected && <DestinationModal destination={selected} onClose={() => setSelected(null)} />}

      {/* Footer */}
      <footer className="border-t text-center py-8 text-slate-500 text-sm mt-20" style={{ borderColor: "#1e293b" }}>
        © 2026 WisataPass — Platform Tiket Wisata Indonesia
      </footer>
    </div>
  );
}
