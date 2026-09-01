"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("this_month");
  const [user, setUser] = useState(null);
  const [tenant, setTenant] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("wisatapass_token");
    const storedUser = localStorage.getItem("wisatapass_user");
    const storedTenant = localStorage.getItem("wisatapass_tenant");

    if (!token || !storedUser) {
      router.push("/login");
      return;
    }

    setUser(JSON.parse(storedUser));
    if (storedTenant) setTenant(JSON.parse(storedTenant));

    fetchDashboard(token, range);
  }, [range]);

  async function fetchDashboard(token, selectedRange) {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/reports/dashboard?range=${selectedRange}`, {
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
        setData(json.data);
      }
    } catch (err) {
      console.error("Failed to fetch dashboard:", err);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.clear();
    router.push("/login");
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0f172a" }}>
      {/* Top Navbar */}
      <header className="border-b px-8 py-4 flex items-center justify-between" style={{ borderColor: "#1e293b", background: "#1e293b" }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-emerald-400" style={{ background: "rgba(16,185,129,0.15)" }}>
            WP
          </div>
          <div>
            <h1 className="text-lg font-bold text-white leading-tight">WisataPass Admin</h1>
            <p className="text-xs text-slate-400">{tenant?.name || "Dashboard Pengelola Wisata"}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right text-xs">
            <p className="text-white font-bold">{user?.name}</p>
            <p className="text-emerald-400 font-medium">{user?.role}</p>
          </div>
          <button
            id="btn-logout"
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white transition-colors"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
          >
            Logout ➔
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-8 py-8">
        {/* Header & Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-white">Ringkasan Laporan Penjualan</h2>
            <p className="text-sm text-slate-400 mt-1">Pantau statistik pendapatan, tiket terjual, dan analisis pembayaran real-time.</p>
          </div>

          {/* Time Range Buttons */}
          <div className="flex gap-2 p-1.5 rounded-2xl" style={{ background: "#1e293b", border: "1px solid #334155" }}>
            {[
              { id: "today", label: "Hari Ini" },
              { id: "this_week", label: "Minggu Ini" },
              { id: "this_month", label: "Bulan Ini" },
              { id: "this_year", label: "Tahun Ini" },
            ].map((item) => (
              <button
                key={item.id}
                id={`filter-${item.id}`}
                onClick={() => setRange(item.id)}
                className="px-4 py-2 rounded-xl text-xs font-bold transition-all"
                style={
                  range === item.id
                    ? { background: "#10b981", color: "#fff", boxShadow: "0 4px 12px rgba(16,185,129,0.3)" }
                    : { color: "#94a3b8" }
                }
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-36 rounded-2xl animate-pulse" style={{ background: "#1e293b" }} />
            ))}
          </div>
        ) : (
          <>
            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              {/* Total Revenue */}
              <div className="p-6 rounded-2xl relative overflow-hidden" style={{ background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)", border: "1px solid rgba(16,185,129,0.3)" }}>
                <div className="absolute top-0 right-0 w-24 h-24 rounded-full blur-2xl pointer-events-none" style={{ background: "rgba(16,185,129,0.15)" }} />
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Total Pendapatan</p>
                <p className="text-3xl font-black text-white">
                  Rp{data?.summary?.total_revenue?.toLocaleString("id-ID") || 0}
                </p>
                <p className="text-xs text-emerald-400 mt-2 font-medium">✓ Pembayaran Berhasil (PAID)</p>
              </div>

              {/* Total Tickets Sold */}
              <div className="p-6 rounded-2xl" style={{ background: "#1e293b", border: "1px solid #334155" }}>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Tiket Terjual</p>
                <p className="text-3xl font-black text-white">
                  {data?.summary?.total_tickets_sold?.toLocaleString("id-ID") || 0} <span className="text-sm font-normal text-slate-400">tiket</span>
                </p>
                <p className="text-xs text-slate-400 mt-2">Volume tiket issued</p>
              </div>

              {/* Total Transactions */}
              <div className="p-6 rounded-2xl" style={{ background: "#1e293b", border: "1px solid #334155" }}>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Total Transaksi</p>
                <p className="text-3xl font-black text-white">
                  {data?.summary?.total_transactions?.toLocaleString("id-ID") || 0} <span className="text-sm font-normal text-slate-400">order</span>
                </p>
                <p className="text-xs text-slate-400 mt-2">Pemesanan terverifikasi</p>
              </div>

              {/* Average Order Value */}
              <div className="p-6 rounded-2xl" style={{ background: "#1e293b", border: "1px solid #334155" }}>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Rata-rata Order</p>
                <p className="text-3xl font-black text-white">
                  Rp{data?.summary?.average_order_value?.toLocaleString("id-ID") || 0}
                </p>
                <p className="text-xs text-slate-400 mt-2">Nilai per transaksi</p>
              </div>
            </div>

            {/* Tables Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Payment Method Breakdown */}
              <div className="p-6 rounded-2xl" style={{ background: "#1e293b", border: "1px solid #334155" }}>
                <h3 className="text-lg font-bold text-white mb-4">Metode Pembayaran</h3>
                <div className="space-y-3">
                  {data?.payment_methods?.map((pm, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 rounded-xl" style={{ background: "#0f172a", border: "1px solid #334155" }}>
                      <div>
                        <p className="text-sm font-bold text-white uppercase">{pm.type}</p>
                        <p className="text-xs text-slate-400">{pm.transactions_count} Transaksi</p>
                      </div>
                      <p className="text-base font-extrabold text-emerald-400">
                        Rp{pm.total_amount.toLocaleString("id-ID")}
                      </p>
                    </div>
                  ))}
                  {(!data?.payment_methods || data.payment_methods.length === 0) && (
                    <p className="text-sm text-slate-500 text-center py-6">Belum ada transaksi di periode ini.</p>
                  )}
                </div>
              </div>

              {/* Top Destinations */}
              <div className="p-6 rounded-2xl" style={{ background: "#1e293b", border: "1px solid #334155" }}>
                <h3 className="text-lg font-bold text-white mb-4">Destinasi Terpopuler</h3>
                <div className="space-y-3">
                  {data?.top_destinations?.map((dest, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 rounded-xl" style={{ background: "#0f172a", border: "1px solid #334155" }}>
                      <div>
                        <p className="text-sm font-bold text-white">{dest.destination_name}</p>
                        <p className="text-xs text-slate-400">{dest.total_tickets} Tiket Terjual</p>
                      </div>
                      <p className="text-base font-extrabold text-emerald-400">
                        Rp{dest.total_revenue.toLocaleString("id-ID")}
                      </p>
                    </div>
                  ))}
                  {(!data?.top_destinations || data.top_destinations.length === 0) && (
                    <p className="text-sm text-slate-500 text-center py-6">Belum ada data destinasi.</p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
