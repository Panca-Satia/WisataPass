"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview"); // overview | applications | payouts | change_requests | scanner | destinations

  // Data states
  const [summary, setSummary] = useState(null);
  const [applications, setApplications] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [changeRequests, setChangeRequests] = useState([]);
  const [destinations, setDestinations] = useState([]);

  // Gate Scanner state (for Pengelola)
  const [scanCode, setScanCode] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [scanLoading, setScanLoading] = useState(false);

  // New Change Request Form state (for Pengelola)
  const [showReqModal, setShowReqModal] = useState(false);
  const [reqForm, setReqForm] = useState({
    destination_id: "",
    request_type: "price_change",
    field_name: "description",
    old_value: "",
    new_value: "",
    reason: "",
  });

  // New Payout Form state (for Admin)
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutForm, setPayoutForm] = useState({
    user_id: "",
    amount: "",
    notes: "",
  });

  // New Destination Form state (for Admin)
  const [showDestModal, setShowDestModal] = useState(false);
  const [destForm, setDestForm] = useState({
    name: "",
    province: "Jawa Barat",
    city: "Bogor",
    category: "Alam & Petualangan",
    description: "",
    address: "",
    operating_hours: "08.00 - 17.00 WIB",
    type: "informasi",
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
        if (resSum.ok) setSummary(await resSum.json());

        // Admin partner applications
        const resApps = await fetch(`${API_URL}/admin/partner-applications`, { headers });
        if (resApps.ok) setApplications((await resApps.json()).data || []);

        // Admin payouts
        const resPay = await fetch(`${API_URL}/admin/payouts`, { headers });
        if (resPay.ok) setPayouts((await resPay.json()).data || []);

        // Admin change requests
        const resReq = await fetch(`${API_URL}/admin/change-requests`, { headers });
        if (resReq.ok) setChangeRequests((await resReq.json()).data || []);

        // Admin destinations
        const resDest = await fetch(`${API_URL}/admin/destinations`, { headers });
        if (resDest.ok) setDestinations((await resDest.json()).data || []);
      } else if (role === "PENGELOLA") {
        // Pengelola revenue summary
        const resSum = await fetch(`${API_URL}/pengelola/revenue-summary`, { headers });
        if (resSum.ok) setSummary(await resSum.json());

        // Pengelola payouts
        const resPay = await fetch(`${API_URL}/pengelola/payouts`, { headers });
        if (resPay.ok) setPayouts((await resPay.json()).data || []);

        // Pengelola change requests
        const resReq = await fetch(`${API_URL}/pengelola/change-requests`, { headers });
        if (resReq.ok) setChangeRequests((await resReq.json()).data || []);

        // Public destinations to pick destination_id
        const resDest = await fetch(`${API_URL}/destinations`);
        if (resDest.ok) setDestinations((await resDest.json()).data || []);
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

  // Gate Scanner Validation
  async function handleScanQR(e) {
    e.preventDefault();
    if (!scanCode.trim()) return;
    setScanLoading(true);
    setScanResult(null);

    try {
      const res = await fetch(`${API_URL}/pengelola/gate/validate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ qr_payload: scanCode.trim() }),
      });

      const json = await res.json();
      setScanResult({
        success: res.ok,
        message: json.message || (res.ok ? "Tiket Valid & Berhasil Digunakan." : "Tiket Tidak Valid."),
        data: json.data || json.ticket,
      });
    } catch (err) {
      setScanResult({ success: false, message: "Gagal terhubung ke server validasi QR." });
    } finally {
      setScanLoading(false);
    }
  }

  // Submit New Change Request (Pengelola)
  async function handleCreateChangeRequest(e) {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/pengelola/change-requests`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(reqForm),
      });

      const json = await res.json();
      if (res.ok) {
        alert("Pengajuan perubahan data berhasil dikirim ke Admin!");
        setShowReqModal(false);
        loadDashboardData(token, user.role);
      } else {
        alert(json.message || "Gagal mengajukan perubahan.");
      }
    } catch (err) {
      alert("Terjadi kesalahan sistem.");
    }
  }

  // Admin Create New Payout
  async function handleCreatePayout(e) {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/admin/payouts`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(payoutForm),
      });
      if (res.ok) {
        alert("Pencatatan Settlement Payout Berhasil Dibuat!");
        setShowPayoutModal(false);
        loadDashboardData(token, user.role);
      } else {
        alert("Gagal membuat payout.");
      }
    } catch (err) {
      alert("Terjadi kesalahan.");
    }
  }

  // Admin Create New Destination
  async function handleCreateDestination(e) {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/admin/destinations`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(destForm),
      });
      if (res.ok) {
        alert("Destinasi Wisata Baru Berhasil Ditambahkan!");
        setShowDestModal(false);
        loadDashboardData(token, user.role);
      } else {
        alert("Gagal menambahkan destinasi.");
      }
    } catch (err) {
      alert("Terjadi kesalahan.");
    }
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

  // Admin Approve / Reject Change Request
  async function handleApproveChangeRequest(id) {
    if (!confirm("Setujui pengajuan perubahan ini? Data destinasi akan langsung diperbarui.")) return;
    try {
      const res = await fetch(`${API_URL}/admin/change-requests/${id}/approve`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (res.ok) {
        alert("Pengajuan perubahan disetujui dan data destinasi telah diperbarui!");
        loadDashboardData(token, user.role);
      }
    } catch (err) {
      alert("Gagal menyetujui perubahan.");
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

        <div className="flex items-center gap-4">
          <a
            href="/"
            className="text-xs font-bold text-slate-300 hover:text-white bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-700"
          >
            ← Ke Beranda Catalog
          </a>
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-all border border-slate-700"
          >
            Logout ➔
          </button>
        </div>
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
            ...(!isAdmin ? [{ id: "scanner", label: "📱 Scan QR Tiket (Gate)" }] : []),
            ...(isAdmin ? [{ id: "destinations", label: "🏖️ Kelola Destinasi" }] : []),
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
                      <tr key={app.id}>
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
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Pencatatan Settlement / Payout Partner</h3>
              {isAdmin && (
                <button
                  onClick={() => setShowPayoutModal(true)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700"
                >
                  + Buat Payout Baru
                </button>
              )}
            </div>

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
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Pengajuan Perubahan Data / Harga Wisata</h3>
              {!isAdmin && (
                <button
                  onClick={() => setShowReqModal(true)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700"
                >
                  + Ajukan Perubahan Baru
                </button>
              )}
            </div>

            {changeRequests.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">Belum ada pengajuan perubahan data.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 uppercase text-slate-400 font-bold border-b border-slate-700">
                    <tr>
                      <th className="p-3">Destinasi</th>
                      <th className="p-3">Tipe Perubahan</th>
                      <th className="p-3">Field</th>
                      <th className="p-3">Nilai Lama</th>
                      <th className="p-3">Nilai Baru (Diminta)</th>
                      <th className="p-3">Alasan</th>
                      <th className="p-3">Status</th>
                      {isAdmin && <th className="p-3 text-right">Aksi Admin</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {changeRequests.map((req) => (
                      <tr key={req.id}>
                        <td className="p-3 font-bold text-white">{req.destination?.name || "Wisata Partner"}</td>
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
                        {isAdmin && (
                          <td className="p-3 text-right space-x-1">
                            {req.status === "pending" && (
                              <button
                                onClick={() => handleApproveChangeRequest(req.id)}
                                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                              >
                                Approve & Update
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

        {/* TAB 5: SCANNER QR CODE (PENGELOLA GATE OFFICER) */}
        {activeTab === "scanner" && !isAdmin && (
          <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 max-w-xl mx-auto space-y-6">
            <div className="text-center">
              <span className="text-3xl">📱</span>
              <h3 className="text-xl font-bold text-white mt-2">Scan & Validasi QR Ticket</h3>
              <p className="text-xs text-slate-400 mt-1">
                Masukkan payload HMAC QR Code atau Kode Tiket (WISA-XXXX-XXXX) untuk validasi di pintu masuk (Gate).
              </p>
            </div>

            <form onSubmit={handleScanQR} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Kode Tiket / QR Payload *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: WISA-XXXX-XXXX atau JSON Payload"
                  value={scanCode}
                  onChange={(e) => setScanCode(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-sm bg-slate-900 border border-slate-700 text-white outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={scanLoading}
                className="w-full py-3.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 transition-all shadow"
              >
                {scanLoading ? "Memvalidasi Tiket..." : "Periksa & Scan Validasi QR Tiket →"}
              </button>
            </form>

            {scanResult && (
              <div
                className={`p-4 rounded-xl border text-sm leading-relaxed ${
                  scanResult.success
                    ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                    : "bg-rose-500/10 border-rose-500/40 text-rose-300"
                }`}
              >
                <p className="font-bold text-base mb-1">
                  {scanResult.success ? "✅ VALIDASI BERHASIL" : "❌ VALIDASI DITOLAK"}
                </p>
                <p>{scanResult.message}</p>
                {scanResult.data && (
                  <div className="mt-3 pt-3 border-t border-slate-700/60 text-xs space-y-1 text-slate-200">
                    <p>Kode Tiket: <strong className="font-mono">{scanResult.data.ticket_code}</strong></p>
                    <p>Pengunjung: <strong>{scanResult.data.visitor_name}</strong></p>
                    <p>Status Baru: <strong className="text-emerald-400">USED (SUDAH DIGUNAKAN)</strong></p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: KELOLA DESTINASI (ADMIN ONLY) */}
        {activeTab === "destinations" && isAdmin && (
          <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Kelola Seluruh Destinasi Wisata</h3>
              <button
                onClick={() => setShowDestModal(true)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700"
              >
                + Tambah Wisata Informasi Baru
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900 uppercase text-slate-400 font-bold border-b border-slate-700">
                  <tr>
                    <th className="p-3">Nama Wisata</th>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">Lokasi</th>
                    <th className="p-3">Tipe</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {destinations.map((d) => (
                    <tr key={d.id}>
                      <td className="p-3 font-bold text-white">{d.name}</td>
                      <td className="p-3 text-slate-400">{d.category}</td>
                      <td className="p-3">{d.city}, {d.province}</td>
                      <td className="p-3 font-bold">
                        <span className={d.type === "partner" ? "text-emerald-400" : "text-blue-400"}>
                          {d.type === "partner" ? "✓ Partner" : "ℹ Informasi"}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-emerald-400">{d.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* MODAL: AJUKAN PERUBAHAN DATA (PENGELOLA) */}
      {showReqModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-800 p-6 rounded-2xl max-w-md w-full border border-slate-700 text-white space-y-4">
            <h3 className="text-lg font-bold">Ajukan Perubahan Data / Harga Wisata</h3>
            <form onSubmit={handleCreateChangeRequest} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Destinasi Wisata *</label>
                <select
                  required
                  value={reqForm.destination_id}
                  onChange={(e) => setReqForm({ ...reqForm, destination_id: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                >
                  <option value="">-- Pilih Destinasi Anda --</option>
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold mb-1">Tipe Perubahan *</label>
                <select
                  value={reqForm.request_type}
                  onChange={(e) => setReqForm({ ...reqForm, request_type: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                >
                  <option value="price_change">Perubahan Harga Tiket</option>
                  <option value="info_update">Perubahan Info/Deskripsi/Jam Buka</option>
                  <option value="status_change">Perubahan Status Operasional</option>
                </select>
              </div>

              <div>
                <label className="block font-bold mb-1">Nama Field yang Diubah *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: description / price / operating_hours"
                  value={reqForm.field_name}
                  onChange={(e) => setReqForm({ ...reqForm, field_name: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Nilai Baru yang Diminta *</label>
                <textarea
                  rows="2"
                  required
                  placeholder="Masukkan data/harga baru"
                  value={reqForm.new_value}
                  onChange={(e) => setReqForm({ ...reqForm, new_value: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Alasan Perubahan *</label>
                <textarea
                  rows="2"
                  required
                  placeholder="Jelaskan alasan pengajuan perubahan"
                  value={reqForm.reason}
                  onChange={(e) => setReqForm({ ...reqForm, reason: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReqModal(false)}
                  className="flex-1 py-2.5 rounded-lg bg-slate-700 text-slate-300 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg bg-emerald-600 text-white font-bold"
                >
                  Kirim Pengajuan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BUAT PAYOUT (ADMIN) */}
      {showPayoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-800 p-6 rounded-2xl max-w-md w-full border border-slate-700 text-white space-y-4">
            <h3 className="text-lg font-bold">Buat Pencatatan Payout Settlement Baru</h3>
            <form onSubmit={handleCreatePayout} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">ID User Pengelola (Mitra) *</label>
                <input
                  type="text"
                  required
                  placeholder="ID User Pengelola"
                  value={payoutForm.user_id}
                  onChange={(e) => setPayoutForm({ ...payoutForm, user_id: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Nominal Payout (Rp) *</label>
                <input
                  type="number"
                  required
                  placeholder="100000"
                  value={payoutForm.amount}
                  onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Catatan Payout</label>
                <input
                  type="text"
                  placeholder="Contoh: Settlement Agustus 2026"
                  value={payoutForm.notes}
                  onChange={(e) => setPayoutForm({ ...payoutForm, notes: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPayoutModal(false)}
                  className="flex-1 py-2.5 rounded-lg bg-slate-700 text-slate-300 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg bg-emerald-600 text-white font-bold"
                >
                  Simpan Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH WISATA (ADMIN) */}
      {showDestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-800 p-6 rounded-2xl max-w-md w-full border border-slate-700 text-white space-y-4">
            <h3 className="text-lg font-bold">Tambah Wisata Informasi Baru</h3>
            <form onSubmit={handleCreateDestination} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Nama Tempat Wisata *</label>
                <input
                  type="text"
                  required
                  placeholder="Nama Tempat Wisata"
                  value={destForm.name}
                  onChange={(e) => setDestForm({ ...destForm, name: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">Provinsi *</label>
                  <input
                    type="text"
                    required
                    value={destForm.province}
                    onChange={(e) => setDestForm({ ...destForm, province: e.target.value })}
                    className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Kota *</label>
                  <input
                    type="text"
                    required
                    value={destForm.city}
                    onChange={(e) => setDestForm({ ...destForm, city: e.target.value })}
                    className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Kategori *</label>
                <input
                  type="text"
                  required
                  value={destForm.category}
                  onChange={(e) => setDestForm({ ...destForm, category: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Deskripsi Wisata</label>
                <textarea
                  rows="2"
                  value={destForm.description}
                  onChange={(e) => setDestForm({ ...destForm, description: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDestModal(false)}
                  className="flex-1 py-2.5 rounded-lg bg-slate-700 text-slate-300 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg bg-emerald-600 text-white font-bold"
                >
                  Simpan Wisata
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
