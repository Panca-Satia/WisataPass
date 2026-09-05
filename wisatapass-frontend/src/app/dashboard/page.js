"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview"); // overview | applications | payouts | change_requests

  // Data states
  const [summary, setSummary] = useState(null);
  const [applications, setApplications] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [changeRequests, setChangeRequests] = useState([]);

  // Change request form state (for Pengelola)
  const [newRequest, setNewRequest] = useState({
    destination_id: "",
    request_type: "price_change",
    field_name: "price",
    old_value: "",
    new_value: "",
    reason: "",
  });

  useEffect(() => {
    const storedToken = localStorage.getItem("wisatapass_token") || localStorage.getItem("token");
    const storedUserStr = localStorage.getItem("wisatapass_user") || localStorage.getItem("user");

    if (!storedToken || !storedUserStr) {
      router.push("/login");
      return;
    }

    const parsedUser = JSON.parse(storedUserStr);
    setUser(parsedUser);
    setToken(storedToken);

    loadDashboardData(storedToken, parsedUser.role);
  }, []);

  async function loadDashboardData(authToken, role) {
    setLoading(true);
    try {
      const headers = {
        Authorization: `Bearer ${authToken}`,
        Accept: "application/json",
      };

      if (role === "SUPERADMIN") {
        // Admin summary
        const resSum = await fetch(`${API_URL}/admin/platform-summary`, { headers });
        if (resSum.ok) {
          const jsonSum = await resSum.json();
          setSummary(jsonSum);
        }

        // Admin partner applications
        const resApps = await fetch(`${API_URL}/admin/partner-applications`, { headers });
        if (resApps.ok) {
          const jsonApps = await resApps.json();
          setApplications(jsonApps.data || []);
        }

        // Admin payouts
        const resPay = await fetch(`${API_URL}/admin/payouts`, { headers });
        if (resPay.ok) {
          const jsonPay = await resPay.json();
          setPayouts(jsonPay.data || []);
        }

        // Admin change requests
        const resReq = await fetch(`${API_URL}/admin/change-requests`, { headers });
        if (resReq.ok) {
          const jsonReq = await resReq.json();
          setChangeRequests(jsonReq.data || []);
        }
      } else if (role === "PENGELOLA") {
        // Pengelola revenue summary
        const resSum = await fetch(`${API_URL}/pengelola/revenue-summary`, { headers });
        if (resSum.ok) {
          const jsonSum = await resSum.json();
          setSummary(jsonSum);
        }

        // Pengelola payouts
        const resPay = await fetch(`${API_URL}/pengelola/payouts`, { headers });
        if (resPay.ok) {
          const jsonPay = await resPay.json();
          setPayouts(jsonPay.data || []);
        }

        // Pengelola change requests
        const resReq = await fetch(`${API_URL}/pengelola/change-requests`, { headers });
        if (resReq.ok) {
          const jsonReq = await resReq.json();
          setChangeRequests(jsonReq.data || []);
        }
      }
    } catch (err) {
      console.error("Gagal memuat dashboard:", err);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.clear();
    router.push("/login");
  }

  // Admin Approve / Reject Partner Application
  async function handleApproveApplication(id) {
    if (!confirm("Setujui pendaftaran partner ini? (Destinasi akan diaktifkan sebagai Partner)")) return;
    try {
      const res = await fetch(`${API_URL}/admin/partner-applications/${id}/approve`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (res.ok) {
        alert("Pendaftaran Partner Berhasil Disetujui!");
        loadDashboardData(token, user.role);
      }
    } catch (err) {
      alert("Gagal menyetujui pendaftaran.");
    }
  }

  async function handleRejectApplication(id) {
    const reason = prompt("Masukkan alasan penolakan pendaftaran partner:");
    if (!reason) return;
    try {
      const res = await fetch(`${API_URL}/admin/partner-applications/${id}/reject`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ admin_notes: reason }),
      });
      if (res.ok) {
        alert("Pendaftaran Partner Berhasil Ditolak.");
        loadDashboardData(token, user.role);
      }
    } catch (err) {
      alert("Gagal menolak pendaftaran.");
    }
  }

  // Admin Update Payout Status
  async function handleUpdatePayoutStatus(id, newStatus) {
    try {
      const res = await fetch(`${API_URL}/admin/payouts/${id}/status`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        alert(`Status payout diperbarui ke ${newStatus}.`);
        loadDashboardData(token, user.role);
      }
    } catch (err) {
      alert("Gagal memperbarui status payout.");
    }
  }

  const isAdmin = user?.role === "SUPERADMIN";

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      {/* NAVBAR */}
      <header className="border-b border-slate-800 bg-slate-900 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 font-extrabold flex items-center justify-center">
            WP
          </div>
          <div>
            <h1 className="text-lg font-bold text-white leading-tight">WisataPass Dashboard</h1>
            <p className="text-xs text-slate-400">
              Role: <span className="font-bold text-emerald-400">{user?.role}</span> ({user?.name})
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-all border border-slate-700"
        >
          Logout ➔
        </button>
      </header>

      {/* DASHBOARD CONTAINER */}
      <main className="max-w-7xl mx-auto px-8 py-8">
        {/* TABS NAVIGATION */}
        <div className="flex gap-2 border-b border-slate-800 pb-4 mb-8 overflow-x-auto">
          {[
            { id: "overview", label: "📊 Overview" },
            ...(isAdmin ? [{ id: "applications", label: "📋 Pendaftaran Mitra" }] : []),
            { id: "payouts", label: "💳 Settlement / Payout" },
            { id: "change_requests", label: "📝 Pengajuan Perubahan" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? "bg-emerald-600 text-white shadow-lg"
                  : "bg-slate-800 text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            {isAdmin ? (
              /* ADMIN OVERVIEW */
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="p-6 rounded-2xl bg-slate-800 border border-slate-700">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Total Gross Volume</p>
                  <p className="text-3xl font-black text-white">
                    Rp {(summary?.platform_summary?.gross_revenue || 0).toLocaleString("id-ID")}
                  </p>
                  <p className="text-xs text-slate-400 mt-2">Seluruh transaksi tiket terjual</p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-800 border border-emerald-500/30">
                  <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">Komisi Platform (5%)</p>
                  <p className="text-3xl font-black text-emerald-400">
                    Rp {(summary?.platform_summary?.total_platform_fee || 0).toLocaleString("id-ID")}
                  </p>
                  <p className="text-xs text-emerald-400/80 mt-2">Pendapatan bersih WisataPass</p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-800 border border-slate-700">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Hak Mitra (95%)</p>
                  <p className="text-3xl font-black text-white">
                    Rp {(summary?.platform_summary?.total_partner_disbursement || 0).toLocaleString("id-ID")}
                  </p>
                  <p className="text-xs text-slate-400 mt-2">Total payout ke Pengelola</p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-800 border border-slate-700">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Total Tiket Terjual</p>
                  <p className="text-3xl font-black text-white">
                    {summary?.platform_summary?.total_tickets || 0} <span className="text-sm text-slate-400">tiket</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-2">Total tiket terbit</p>
                </div>
              </div>
            ) : (
              /* PENGELOLA OVERVIEW */
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 rounded-2xl bg-slate-800 border border-slate-700">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Total Tiket Terjual</p>
                  <p className="text-3xl font-black text-white">
                    {summary?.summary?.total_tickets || 0} <span className="text-sm text-slate-400 font-normal">tiket</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-2">Tiket terverifikasi</p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-800 border border-emerald-500/30">
                  <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">Pendapatan Net Partner (95%)</p>
                  <p className="text-3xl font-black text-emerald-400">
                    Rp {(summary?.summary?.net_revenue || 0).toLocaleString("id-ID")}
                  </p>
                  <p className="text-xs text-emerald-400/80 mt-2">Setelah dikurangi komisi platform 5%</p>
                </div>

                <div className="p-6 rounded-2xl bg-slate-800 border border-slate-700">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Total Penjualan Gross</p>
                  <p className="text-3xl font-black text-white">
                    Rp {(summary?.summary?.gross_revenue || 0).toLocaleString("id-ID")}
                  </p>
                  <p className="text-xs text-slate-400 mt-2">Nominal transaksi sebelum komisi</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PENDAFTARAN MITRA (ADMIN ONLY) */}
        {activeTab === "applications" && isAdmin && (
          <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-4">
            <h3 className="text-lg font-bold text-white mb-2">Daftar Pengajuan Partner (Mitra Wisata)</h3>
            {applications.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">Belum ada pengajuan pendaftaran partner.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 uppercase text-slate-400 font-bold border-b border-slate-700">
                    <tr>
                      <th className="p-3">Pemohon</th>
                      <th className="p-3">Nama Usaha / Wisata</th>
                      <th className="p-3">Lokasi</th>
                      <th className="p-3">Kontak</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {applications.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-750">
                        <td className="p-3 font-bold text-white">
                          {app.applicant?.name || app.contact_name}
                          <span className="block text-[11px] font-normal text-slate-400">{app.applicant?.email}</span>
                        </td>
                        <td className="p-3">
                          <strong className="text-emerald-400">{app.destination_name}</strong>
                          <span className="block text-slate-400">{app.business_name}</span>
                        </td>
                        <td className="p-3">{app.destination_city}, {app.destination_province}</td>
                        <td className="p-3">{app.contact_phone}</td>
                        <td className="p-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              app.status === "approved"
                                ? "bg-emerald-500/20 text-emerald-400"
                                : app.status === "pending"
                                ? "bg-amber-500/20 text-amber-400"
                                : "bg-rose-500/20 text-rose-400"
                            }`}
                          >
                            {app.status}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-2">
                          {app.status === "pending" && (
                            <>
                              <button
                                onClick={() => handleApproveApplication(app.id)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                              >
                                Approve ✓
                              </button>
                              <button
                                onClick={() => handleRejectApplication(app.id)}
                                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold"
                              >
                                Reject ✕
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PAYOUTS / SETTLEMENT */}
        {activeTab === "payouts" && (
          <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-4">
            <h3 className="text-lg font-bold text-white mb-2">Pencatatan Settlement / Payout Partner</h3>
            {payouts.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">Belum ada data payout settlement.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 uppercase text-slate-400 font-bold border-b border-slate-700">
                    <tr>
                      <th className="p-3">Pengelola / Mitra</th>
                      <th className="p-3">Destinasi</th>
                      <th className="p-3">Nominal Payout</th>
                      <th className="p-3">Catatan</th>
                      <th className="p-3">Status</th>
                      {isAdmin && <th className="p-3 text-right">Proses Status</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {payouts.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3 font-bold text-white">{p.user?.name || `User ID: ${p.user_id}`}</td>
                        <td className="p-3 text-emerald-400 font-semibold">{p.destination?.name || "Semua Destinasi"}</td>
                        <td className="p-3 font-bold text-white">Rp {p.amount?.toLocaleString("id-ID")}</td>
                        <td className="p-3 text-slate-400">{p.notes || "-"}</td>
                        <td className="p-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              p.status === "paid"
                                ? "bg-emerald-500/20 text-emerald-400"
                                : p.status === "processing"
                                ? "bg-blue-500/20 text-blue-400"
                                : p.status === "pending"
                                ? "bg-amber-500/20 text-amber-400"
                                : "bg-rose-500/20 text-rose-400"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        {isAdmin && (
                          <td className="p-3 text-right space-x-1">
                            {p.status === "pending" && (
                              <button
                                onClick={() => handleUpdatePayoutStatus(p.id, "processing")}
                                className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold"
                              >
                                Process
                              </button>
                            )}
                            {(p.status === "pending" || p.status === "processing") && (
                              <button
                                onClick={() => handleUpdatePayoutStatus(p.id, "paid")}
                                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                              >
                                Mark Paid
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CHANGE REQUESTS */}
        {activeTab === "change_requests" && (
          <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-4">
            <h3 className="text-lg font-bold text-white mb-2">Pengajuan Perubahan Data / Harga Wisata</h3>
            {changeRequests.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">Belum ada pengajuan perubahan data.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 uppercase text-slate-400 font-bold border-b border-slate-700">
                    <tr>
                      <th className="p-3">Tipe Perubahan</th>
                      <th className="p-3">Field</th>
                      <th className="p-3">Nilai Lama</th>
                      <th className="p-3">Nilai Baru (Diminta)</th>
                      <th className="p-3">Alasan</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {changeRequests.map((req) => (
                      <tr key={req.id}>
                        <td className="p-3 font-bold text-emerald-400">{req.request_type}</td>
                        <td className="p-3 font-mono">{req.field_name || "-"}</td>
                        <td className="p-3 text-slate-400">{req.old_value || "-"}</td>
                        <td className="p-3 font-bold text-white">{req.new_value || "-"}</td>
                        <td className="p-3 text-slate-400">{req.reason || "-"}</td>
                        <td className="p-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              req.status === "approved"
                                ? "bg-emerald-500/20 text-emerald-400"
                                : req.status === "pending"
                                ? "bg-amber-500/20 text-amber-400"
                                : "bg-rose-500/20 text-rose-400"
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
