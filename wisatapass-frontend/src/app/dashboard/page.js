"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const CATEGORIES = [
  "Alam & Petualangan", "Pantai & Bahari", "Keluarga", "Budaya & Sejarah",
  "Taman & Wahana", "Wisata Edukasi", "Museum", "Curug & Air Terjun",
  "Desa Wisata", "Zoo & Satwa", "Taman Nasional",
];

const PROVINCES = [
  "Jawa Barat", "DKI Jakarta", "Jawa Tengah", "Jawa Timur",
  "Bali", "Banten", "DI Yogyakarta", "Sumatera Utara",
  "Sumatera Selatan", "Sulawesi Selatan", "Kalimantan Timur",
  "Nusa Tenggara Barat", "Nusa Tenggara Timur", "Papua",
];

const EMPTY_DEST_FORM = {
  name: "", province: "Jawa Barat", city: "", category: "Alam & Petualangan",
  description: "", address: "", operating_hours: "08.00 - 17.00 WIB",
  maps_url: "", image_url: "", type: "informasi", status: "aktif",
};

const formatRupiah = (amount) => {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  // Data states
  const [summary, setSummary] = useState(null);
  const [applications, setApplications] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [changeRequests, setChangeRequests] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [pengelolaList, setPengelolaList] = useState([]);
  const [selectedAppDetail, setSelectedAppDetail] = useState(null);

  // Gate Scanner (Pengelola)
  const [scanCode, setScanCode] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [scanLoading, setScanLoading] = useState(false);

  // Change Request Modal (Pengelola)
  const [showReqModal, setShowReqModal] = useState(false);
  const [reqForm, setReqForm] = useState({
    destination_id: "", request_type: "price_change",
    field_name: "description", old_value: "", new_value: "", reason: "",
  });

  // Payout Modal (Admin)
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutForm, setPayoutForm] = useState({ user_id: "", destination_id: "", amount: "", notes: "" });

  // Destination Modal (Admin & Pengelola CRUD)
  const [showDestModal, setShowDestModal] = useState(false);
  const [editingDest, setEditingDest] = useState(null); // null = create, object = edit
  const [destForm, setDestForm] = useState(EMPTY_DEST_FORM);
  const [destSaving, setDestSaving] = useState(false);

  // Delete confirmation
  const [deletingDestId, setDeletingDestId] = useState(null);

  // Package Management Modal (Admin & Pengelola)
  const [managingPackagesDest, setManagingPackagesDest] = useState(null);
  const [packageForm, setPackageForm] = useState({
    title: "", nationality_type: "WNI", day_type: "ALL", price: "", max_per_order: 10, description: ""
  });
  const [editingPackageId, setEditingPackageId] = useState(null);
  const [packageSaving, setPackageSaving] = useState(false);

  useEffect(() => {
    const storedToken = localStorage.getItem("wisatapass_token") || localStorage.getItem("token");
    const storedUserStr = localStorage.getItem("wisatapass_user") || localStorage.getItem("user");
    if (!storedToken || !storedUserStr) { router.push("/login"); return; }
    const parsedUser = JSON.parse(storedUserStr);
    setUser(parsedUser);
    setToken(storedToken);
    loadDashboardData(storedToken, parsedUser.role);
  }, []);

  async function loadDashboardData(authToken, role) {
    setLoading(true);
    try {
      const h = { Authorization: `Bearer ${authToken}`, Accept: "application/json" };
      if (role === "SUPERADMIN") {
        const [resSum, resApps, resPay, resReq, resDest, resPengelola] = await Promise.all([
          fetch(`${API_URL}/admin/platform-summary`, { headers: h }),
          fetch(`${API_URL}/admin/partner-applications`, { headers: h }),
          fetch(`${API_URL}/admin/payouts`, { headers: h }),
          fetch(`${API_URL}/admin/change-requests`, { headers: h }),
          fetch(`${API_URL}/admin/destinations`, { headers: h }),
          fetch(`${API_URL}/admin/pengelola-list`, { headers: h }),
        ]);
        if (resSum.ok) setSummary(await resSum.json());
        if (resApps.ok) setApplications((await resApps.json()).data || []);
        if (resPay.ok) setPayouts((await resPay.json()).data || []);
        if (resReq.ok) setChangeRequests((await resReq.json()).data || []);
        if (resDest.ok) setDestinations((await resDest.json()).data || []);
        if (resPengelola.ok) setPengelolaList((await resPengelola.json()).data || []);
      } else if (role === "PENGELOLA") {
        const [resSum, resPay, resReq, resDest] = await Promise.all([
          fetch(`${API_URL}/pengelola/revenue-summary`, { headers: h }),
          fetch(`${API_URL}/pengelola/payouts`, { headers: h }),
          fetch(`${API_URL}/pengelola/change-requests`, { headers: h }),
          fetch(`${API_URL}/pengelola/destinations`, { headers: h }),
        ]);
        if (resSum.ok) setSummary(await resSum.json());
        if (resPay.ok) setPayouts((await resPay.json()).data || []);
        if (resReq.ok) setChangeRequests((await resReq.json()).data || []);
        if (resDest.ok) {
          const dData = await resDest.json();
          setDestinations(Array.isArray(dData) ? dData : (dData.data || []));
        }
      }
    } catch (err) {
      console.error("Gagal memuat dashboard:", err);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() { localStorage.clear(); router.push("/login"); }

  /* ======= Gate Scanner (Permanent Barcode / Screenshot Friendly) ======= */
  async function handleScanQR(e) {
    e.preventDefault();
    if (!scanCode.trim()) return;
    setScanLoading(true); setScanResult(null);
    try {
      const res = await fetch(`${API_URL}/pengelola/gate/validate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ qr_data: scanCode.trim() }),
      });
      const json = await res.json();
      setScanResult({
        success: res.ok,
        message: json.message || (res.ok ? "Tiket Valid — Silakan Masuk" : "Tiket Tidak Valid"),
        data: json.data || json.ticket,
      });
    } catch {
      setScanResult({ success: false, message: "Gagal terhubung ke server validasi gate." });
    } finally {
      setScanLoading(false);
    }
  }

  /* ======= Change Request ======= */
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
        alert("Pengajuan berhasil dikirim ke Admin!");
        setShowReqModal(false);
        loadDashboardData(token, user.role);
      } else {
        alert(json.message || "Gagal mengajukan perubahan.");
      }
    } catch {
      alert("Terjadi kesalahan sistem.");
    }
  }

  /* ======= Payout ======= */
  async function handleCreatePayout(e) {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/admin/payouts`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(payoutForm),
      });
      const json = await res.json();
      if (res.ok) {
        alert("Settlement/Payout berhasil dicatat!");
        setShowPayoutModal(false);
        setPayoutForm({ user_id: "", destination_id: "", amount: "", notes: "" });
        loadDashboardData(token, user.role);
      } else {
        alert(json.message || "Gagal membuat payout.");
      }
    } catch {
      alert("Terjadi kesalahan sistem.");
    }
  }

  /* ======= Destination Management (Admin & Pengelola) ======= */
  function openCreateDest() {
    setEditingDest(null);
    setDestForm(EMPTY_DEST_FORM);
    setShowDestModal(true);
  }

  function openEditDest(dest) {
    setEditingDest(dest);
    setDestForm({
      name: dest.name || "",
      province: dest.province || "Jawa Barat",
      city: dest.city || "",
      category: dest.category || "Alam & Petualangan",
      description: dest.description || "",
      address: dest.address || "",
      operating_hours: dest.operating_hours || "08.00 - 17.00 WIB",
      maps_url: dest.maps_url || "",
      image_url: dest.image_url || "",
      type: dest.type || "informasi",
      status: dest.status || "aktif",
    });
    setShowDestModal(true);
  }

  async function handleSaveDest(e) {
    e.preventDefault();
    setDestSaving(true);
    try {
      let url = "";
      let method = "";

      if (user.role === "SUPERADMIN") {
        url = editingDest
          ? `${API_URL}/admin/destinations/${editingDest.id}`
          : `${API_URL}/admin/destinations`;
        method = editingDest ? "PUT" : "POST";
      } else {
        // PENGELOLA update their own destination directly
        url = `${API_URL}/pengelola/destinations/${editingDest.id}`;
        method = "PUT";
      }

      const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(destForm),
      });
      const json = await res.json();
      if (res.ok) {
        alert(editingDest ? "Destinasi berhasil diperbarui!" : "Destinasi baru berhasil ditambahkan!");
        setShowDestModal(false);
        loadDashboardData(token, user.role);
      } else {
        alert(json.message || JSON.stringify(json.errors) || "Gagal menyimpan destinasi.");
      }
    } catch {
      alert("Terjadi kesalahan sistem.");
    } finally {
      setDestSaving(false);
    }
  }

  async function handleDeleteDest(id) {
    if (!confirm("Apakah Anda yakin ingin menghapus destinasi ini?")) return;
    try {
      const res = await fetch(`${API_URL}/admin/destinations/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        alert("Destinasi berhasil dihapus.");
        loadDashboardData(token, user.role);
      } else {
        alert("Gagal menghapus destinasi.");
      }
    } catch {
      alert("Terjadi kesalahan sistem.");
    }
  }

  /* ======= Package Management (Admin & Pengelola) ======= */
  async function handleAddPackage(e) {
    e.preventDefault();
    if (!managingPackagesDest) return;
    setPackageSaving(true);
    try {
      let url = "";
      let method = "";

      if (user.role === "SUPERADMIN") {
        url = editingPackageId
          ? `${API_URL}/admin/packages/${editingPackageId}`
          : `${API_URL}/admin/destinations/${managingPackagesDest.id}/packages`;
        method = editingPackageId ? "PUT" : "POST";
      } else {
        // PENGELOLA endpoint
        url = editingPackageId
          ? `${API_URL}/pengelola/packages/${editingPackageId}`
          : `${API_URL}/pengelola/destinations/${managingPackagesDest.id}/packages`;
        method = editingPackageId ? "PUT" : "POST";
      }

      const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(packageForm),
      });
      const json = await res.json();
      if (res.ok) {
        alert(editingPackageId ? "Jenis tiket berhasil diperbarui!" : "Jenis tiket baru berhasil ditambahkan!");
        setPackageForm({ title: "", nationality_type: "WNI", day_type: "ALL", price: "", max_per_order: 10, description: "" });
        setEditingPackageId(null);
        // Refresh destination
        loadDashboardData(token, user.role);
        setManagingPackagesDest(null);
      } else {
        alert(json.message || "Gagal menyimpan jenis tiket.");
      }
    } catch {
      alert("Terjadi kesalahan koneksi.");
    } finally {
      setPackageSaving(false);
    }
  }

  async function handleDeletePackage(pkgId) {
    if (!confirm("Hapus jenis tiket ini?")) return;
    try {
      const url = user.role === "SUPERADMIN"
        ? `${API_URL}/admin/packages/${pkgId}`
        : `${API_URL}/pengelola/packages/${pkgId}`;
      const res = await fetch(url, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        alert("Jenis tiket berhasil dihapus.");
        loadDashboardData(token, user.role);
        setManagingPackagesDest(null);
      } else {
        alert("Gagal menghapus jenis tiket.");
      }
    } catch {
      alert("Terjadi kesalahan sistem.");
    }
  }

  /* ======= Partner Applications Approval ======= */
  async function handleApproveApplication(id) {
    if (!confirm("Setujui pendaftaran partner ini?")) return;
    try {
      const res = await fetch(`${API_URL}/admin/partner-applications/${id}/approve`, {
        method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (res.ok) { alert("Partner berhasil disetujui!"); loadDashboardData(token, user.role); }
    } catch { alert("Gagal menyetujui."); }
  }

  async function handleRejectApplication(id) {
    const reason = prompt("Masukkan alasan penolakan:");
    if (!reason) return;
    try {
      const res = await fetch(`${API_URL}/admin/partner-applications/${id}/reject`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ admin_notes: reason }),
      });
      if (res.ok) { alert("Partner ditolak."); loadDashboardData(token, user.role); }
    } catch { alert("Gagal menolak."); }
  }

  async function handleApproveChangeRequest(id) {
    if (!confirm("Setujui pengajuan perubahan ini? Data akan langsung diperbarui.")) return;
    try {
      const res = await fetch(`${API_URL}/admin/change-requests/${id}/approve`, {
        method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (res.ok) { alert("Perubahan disetujui!"); loadDashboardData(token, user.role); }
    } catch { alert("Gagal menyetujui perubahan."); }
  }

  const isAdmin = user?.role === "SUPERADMIN";

  const TABS = [
    { id: "overview", label: "📊 Ringkasan", show: true },
    { id: "my_destinations", label: "🏖️ Destinasi Saya", show: !isAdmin },
    { id: "destinations", label: "🏖️ Kelola Destinasi", show: isAdmin },
    { id: "applications", label: "📋 Pendaftaran Mitra", show: isAdmin },
    { id: "payouts", label: "💳 Settlement & Komisi", show: true },
    { id: "scanner", label: "📱 Scan QR Gate", show: !isAdmin },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 text-sm font-bold">Memuat Dashboard WisataPass...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800">

      {/* ===== TOPBAR (WHITE THEME) ===== */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-30 px-6 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-sm font-black text-white shadow-md">
            WP
          </div>
          <div>
            <h1 className="text-base font-black text-slate-900 leading-tight">WisataPass Dashboard</h1>
            <p className="text-xs text-slate-500 font-medium">
              <span className="text-emerald-700 font-bold">{user?.role}</span> • {user?.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="text-xs font-bold text-slate-700 hover:text-emerald-700 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-xl transition-all"
          >
            ← Halaman Utama
          </Link>
          <button
            onClick={handleLogout}
            className="text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3.5 py-2 rounded-xl transition-all cursor-pointer"
          >
            Keluar
          </button>
        </div>
      </header>

      {/* ===== NAVIGATION TABS (CLEAN LIGHT PILLS) ===== */}
      <div className="bg-white border-b border-slate-200 px-6 py-2.5 overflow-x-auto">
        <div className="max-w-7xl mx-auto flex items-center gap-2">
          {TABS.filter((t) => t.show).map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ===== MAIN CONTAINER ===== */}
      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* ============================================================== */}
        {/* TAB 1: OVERVIEW */}
        {/* ============================================================== */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-slate-900">
                Selamat Datang, {user?.name}!
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isAdmin
                  ? "Panel administrasi utama platform WisataPass. Kelola destinasi, pantau transaksi, dan setujui kemitraan."
                  : "Panel pengelola destinasi wisata. Edit informasi wisata Anda, kelola jenis tiket, pantau pendapatan dan validasi tiket di loket."}
              </p>
            </div>

            {/* Stat Cards (Grid 2x2 Proporsional) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {isAdmin ? (
                <>
                  <div className="h-full min-h-[160px] p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Destinasi</p>
                      <p className="text-3xl sm:text-4xl font-black text-slate-900 mt-3 tabular-nums">{destinations.length}</p>
                    </div>
                    <span className="text-xs text-emerald-600 font-semibold mt-4 inline-block">Partner &amp; Informasi</span>
                  </div>
                  <div className="h-full min-h-[160px] p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Pendaftaran Mitra Baru</p>
                      <p className="text-3xl sm:text-4xl font-black text-amber-600 mt-3 tabular-nums">
                        {applications.filter(a => (a.status || "").toUpperCase() === "PENDING").length}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 font-medium mt-4 inline-block">Menunggu Persetujuan (ACC)</span>
                  </div>
                  <div className="h-full min-h-[160px] p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Komisi Platform (5%)</p>
                      <p className="text-3xl sm:text-4xl font-black text-emerald-700 mt-3 tabular-nums">
                        {formatRupiah(summary?.platform_summary?.total_platform_fee)}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 font-medium mt-4 inline-block">Pendapatan Bersih Platform</span>
                  </div>
                  <div className="h-full min-h-[160px] p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Transaksi Tiket</p>
                      <p className="text-3xl sm:text-4xl font-black text-blue-700 mt-3 tabular-nums">
                        {formatRupiah(summary?.platform_summary?.gross_revenue)}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 font-medium mt-4 inline-block tabular-nums">{summary?.platform_summary?.total_tickets || 0} Tiket Terjual</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="h-full min-h-[160px] p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Destinasi Saya</p>
                      <p className="text-3xl sm:text-4xl font-black text-slate-900 mt-3 tabular-nums">{destinations.length}</p>
                    </div>
                    <span className="text-xs text-emerald-700 font-bold mt-4 inline-block">Dikelola Mandiri</span>
                  </div>
                  <div className="h-full min-h-[160px] p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Tiket Terjual</p>
                      <p className="text-3xl sm:text-4xl font-black text-emerald-700 mt-3 tabular-nums">
                        {summary?.summary?.total_tickets || 0} Tiket
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 font-medium mt-4 inline-block">1 Orang 1 Barcode</span>
                  </div>
                  <div className="h-full min-h-[160px] p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Bagi Hasil Bersih (95%)</p>
                      <p className="text-3xl sm:text-4xl font-black text-emerald-700 mt-3 tabular-nums">
                        {formatRupiah(summary?.summary?.net_revenue)}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 font-medium mt-4 inline-block">Setelah komisi 5%</span>
                  </div>
                  <div className="h-full min-h-[160px] p-6 sm:p-7 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Payout Diterima</p>
                      <p className="text-3xl sm:text-4xl font-black text-blue-700 mt-3 tabular-nums">
                        {formatRupiah(payouts.filter(p => p.status === "COMPLETED").reduce((a, b) => a + Number(b.amount || 0), 0))}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 font-medium mt-4 inline-block">Dana Ditransfer</span>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 2: DESTINASI SAYA (PENGELOLA EDIT LANGSUNG) */}
        {/* ============================================================== */}
        {activeTab === "my_destinations" && !isAdmin && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Destinasi Wisata Saya</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Sebagai mitra pengelola, Anda dapat langsung mengedit informasi destinasi, fasilitas, foto, serta mengelola jenis tiket.
                </p>
              </div>
            </div>

            {destinations.length === 0 ? (
              <div className="text-center py-16 px-4 rounded-3xl bg-white border border-slate-200">
                <p className="text-base font-bold text-slate-800">Belum ada destinasi yang ditautkan ke akun Anda.</p>
                <p className="text-xs text-slate-500 mt-1">Silakan hubungi Superadmin untuk penautan data wisata Anda.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {destinations.map((dest) => {
                  const pkgs = dest.ticket_packages || dest.ticketPackages || dest.packages || [];
                  return (
                    <div key={dest.id} className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-5">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                        <div className="flex items-start gap-4">
                          <img
                            src={dest.image_url || "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=300"}
                            alt={dest.name}
                            className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-xl font-black text-slate-900">{dest.name}</h3>
                              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                {dest.type === "partner" ? "✓ Partner Aktif" : "Informasi"}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">📍 {dest.city}, {dest.province} • {dest.category}</p>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2 max-w-2xl">{dest.description}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => openEditDest(dest)}
                            className="px-4 py-2 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-all cursor-pointer"
                          >
                            ✏️ Edit Informasi Wisata
                          </button>
                        </div>
                      </div>

                      {/* Detail Tambahan Destinasi */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-400 block mb-0.5">🕒 Jam Buka:</span>
                          <span className="font-bold text-slate-800">{dest.operating_hours || "08.00 - 17.00 WIB"}</span>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-400 block mb-0.5">📍 Alamat Lengkap:</span>
                          <span className="font-bold text-slate-800 truncate block">{dest.address || "Belum diisi"}</span>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-slate-400 block mb-0.5">🗺️ Link Google Maps:</span>
                          {dest.maps_url ? (
                            <a href={dest.maps_url} target="_blank" rel="noreferrer" className="font-bold text-emerald-700 hover:underline">
                              Buka Peta →
                            </a>
                          ) : <span className="text-slate-400">Belum diisi</span>}
                        </div>
                      </div>

                      {/* Kelola Jenis Tiket */}
                      <div className="border-t border-slate-100 pt-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h4 className="text-sm font-black text-slate-900">🎟️ Jenis Tiket Tersedia ({pkgs.length})</h4>
                            <p className="text-xs text-slate-400">Setiap tiket di bawah ini dapat dibeli wisatawan secara satuan / per orang.</p>
                          </div>
                          <button
                            onClick={() => {
                              setManagingPackagesDest(dest);
                              setEditingPackageId(null);
                              setPackageForm({ title: "", nationality_type: "WNI", day_type: "ALL", price: "", max_per_order: 10, description: "" });
                            }}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all cursor-pointer shadow-xs"
                          >
                            + Tambah Jenis Tiket
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {pkgs.map((pkg) => (
                            <div key={pkg.id} className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all flex items-center justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <h5 className="font-bold text-sm text-slate-900">{pkg.title}</h5>
                                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                    {pkg.nationality_type || "WNI"}
                                  </span>
                                </div>
                                <p className="text-xs font-black text-emerald-700 mt-1">
                                  Rp {pkg.price?.toLocaleString("id-ID")} <span className="text-slate-400 font-normal">/ orang</span>
                                </p>
                                {pkg.description && <p className="text-[11px] text-slate-500 mt-0.5">{pkg.description}</p>}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => {
                                    setManagingPackagesDest(dest);
                                    setEditingPackageId(pkg.id);
                                    setPackageForm({
                                      title: pkg.title,
                                      nationality_type: pkg.nationality_type || "WNI",
                                      day_type: pkg.day_type || "ALL",
                                      price: pkg.price,
                                      max_per_order: pkg.max_per_order || 10,
                                      description: pkg.description || "",
                                    });
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeletePackage(pkg.id)}
                                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer"
                                >
                                  Hapus
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: KELOLA DESTINASI (SUPERADMIN CRUD) */}
        {/* ============================================================== */}
        {activeTab === "destinations" && isAdmin && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Kelola Katalog Destinasi</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Tambah, perbarui, dan hapus destinasi wisata di seluruh Indonesia.
                </p>
              </div>
              <button
                onClick={openCreateDest}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0"
              >
                + Tambah Destinasi
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-4">Destinasi</th>
                      <th className="px-5 py-4">Lokasi</th>
                      <th className="px-5 py-4">Kategori</th>
                      <th className="px-5 py-4">Tipe & Status</th>
                      <th className="px-5 py-4">Paket Tiket</th>
                      <th className="px-5 py-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {destinations.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-4 font-bold text-slate-900 flex items-center gap-3">
                          <img
                            src={d.image_url || "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=100"}
                            alt={d.name}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <p className="font-extrabold text-slate-900">{d.name}</p>
                            <p className="text-[11px] text-slate-400 font-normal">
                              Pengelola: {d.pengelola?.name || "WisataPass"}
                            </p>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {d.city}, {d.province}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold">
                            {d.category}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="space-y-1">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                              d.type === "partner" ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                            }`}>
                              {d.type === "partner" ? "Partner" : "Informasi"}
                            </span>
                            <div>
                              <span className="text-[10px] text-slate-400 font-medium">Status: {d.status}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <button
                            onClick={() => {
                              setManagingPackagesDest(d);
                              setEditingPackageId(null);
                              setPackageForm({ title: "", nationality_type: "WNI", day_type: "ALL", price: "", max_per_order: 10, description: "" });
                            }}
                            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                          >
                            {(d.packages || d.ticket_packages || []).length} Jenis Tiket →
                          </button>
                        </td>
                        <td className="px-5 py-4 text-right space-x-2">
                          <button
                            onClick={() => openEditDest(d)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteDest(d.id)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 4: PENDAFTARAN MITRA (SUPERADMIN) */}
        {/* ============================================================== */}
        {activeTab === "applications" && isAdmin && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Pengajuan Kemitraan Wisata</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Tinjau pendaftaran dari pengelola destinasi wisata yang ingin bergabung ke WisataPass.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-4">Destinasi & Pemohon</th>
                      <th className="px-5 py-4">Kontak</th>
                      <th className="px-5 py-4">Alamat</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {applications.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                          Belum ada pengajuan pendaftaran mitra yang masuk.
                        </td>
                      </tr>
                    ) : (
                      applications.map((app) => {
                        const statusUpper = (app.status || "").toUpperCase();
                        const isPending = statusUpper === "PENDING";
                        const isApproved = statusUpper === "APPROVED";
                        const isRejected = statusUpper === "REJECTED";

                        return (
                          <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-5 py-4">
                              <p className="font-extrabold text-slate-900 text-sm">{app.destination_name}</p>
                              <p className="text-slate-500 text-[11px] mt-0.5">
                                {app.contact_name || app.pic_name || app.applicant?.name || "-"} 
                                <span className="text-slate-400"> • {app.business_name || app.company_name || "Usaha Mandiri"}</span>
                              </p>
                              <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                {app.destination_category || "Wisata"}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-slate-600">
                              <p className="font-semibold text-slate-800">{app.contact_email || app.pic_email || app.applicant?.email || "-"}</p>
                              <p className="text-slate-500 font-mono text-[11px]">{app.contact_phone || app.pic_phone || app.applicant?.phone || "-"}</p>
                            </td>
                            <td className="px-5 py-4 text-slate-600 max-w-xs">
                              <p className="truncate text-slate-800 font-medium">{app.business_address || app.address || "-"}</p>
                              <p className="text-slate-400 text-[11px]">{app.destination_city || app.city || "-"}, {app.destination_province || app.province || "-"}</p>
                            </td>
                            <td className="px-5 py-4">
                              <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold tracking-wide uppercase ${
                                isApproved ? "bg-emerald-100 text-emerald-800 border border-emerald-200" :
                                isRejected ? "bg-rose-100 text-rose-800 border border-rose-200" :
                                "bg-amber-100 text-amber-800 border border-amber-200 animate-pulse"
                              }`}>
                                {isApproved ? "✓ TELAH DI-ACC" : isRejected ? "✕ DITOLAK" : "⏳ MENUNGGU ACC"}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedAppDetail(app)}
                                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
                                >
                                  👁️ Detail
                                </button>
                                {isPending && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleApproveApplication(app.id)}
                                      className="px-3.5 py-1.5 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                                      title="ACC dan Setujui Kemitraan Wisata ini"
                                    >
                                      <span>✓</span> ACC Wisata
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRejectApplication(app.id)}
                                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all cursor-pointer active:scale-95"
                                    >
                                      Tolak
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 5: SETTLEMENT & KOMISI */}
        {/* ============================================================== */}
        {activeTab === "payouts" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Settlement & Pembagian Hasil</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {isAdmin
                    ? "Kelola pencairan dana kepada mitra pengelola (95% bagi hasil mitra, 5% komisi platform)."
                    : "Riwayat penyaluran dana penjualan tiket ke rekening destinasi Anda."}
                </p>
              </div>
              {isAdmin && (
                <button
                  onClick={() => setShowPayoutModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0"
                >
                  + Buat Settlement
                </button>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-4">No. Referensi</th>
                      <th className="px-5 py-4">Destinasi</th>
                      <th className="px-5 py-4">Jumlah Transfer</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Tanggal</th>
                      <th className="px-5 py-4">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payouts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                          Belum ada data transaksi settlement.
                        </td>
                      </tr>
                    ) : (
                      payouts.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-4 font-mono font-bold text-slate-800">{p.reference_number}</td>
                          <td className="px-5 py-4 font-bold text-slate-900">{p.destination?.name || "-"}</td>
                          <td className="px-5 py-4 font-black text-emerald-700 tabular-nums">
                            {formatRupiah(p.amount)}
                          </td>
                          <td className="px-5 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              p.status === "COMPLETED" ? "bg-emerald-100 text-emerald-800" :
                              p.status === "PROCESSING" ? "bg-amber-100 text-amber-800" :
                              "bg-slate-100 text-slate-700"
                            }`}>
                              {p.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-slate-500">
                            {new Date(p.created_at).toLocaleDateString("id-ID")}
                          </td>
                          <td className="px-5 py-4 text-slate-500">{p.notes || "-"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 6: PENGAJUAN PERUBAHAN DATA */}
        {/* ============================================================== */}
        {activeTab === "change_requests" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Pengajuan Perubahan Data</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Log pengajuan perubahan data destinasi dan persetujuan resmi.
                </p>
              </div>
              {!isAdmin && (
                <button
                  onClick={() => setShowReqModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0"
                >
                  + Ajukan Perubahan Baru
                </button>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-4">Destinasi</th>
                      <th className="px-5 py-4">Tipe Perubahan</th>
                      <th className="px-5 py-4">Nilai Baru</th>
                      <th className="px-5 py-4">Alasan</th>
                      <th className="px-5 py-4">Status</th>
                      {isAdmin && <th className="px-5 py-4 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {changeRequests.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                          Belum ada pengajuan perubahan data.
                        </td>
                      </tr>
                    ) : (
                      changeRequests.map((cr) => (
                        <tr key={cr.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-4 font-bold text-slate-900">{cr.destination?.name || "-"}</td>
                          <td className="px-5 py-4 font-semibold text-slate-700">{cr.request_type}</td>
                          <td className="px-5 py-4 text-emerald-800 font-mono">{cr.new_value}</td>
                          <td className="px-5 py-4 text-slate-500">{cr.reason || "-"}</td>
                          <td className="px-5 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              cr.status === "APPROVED" ? "bg-emerald-100 text-emerald-800" :
                              cr.status === "REJECTED" ? "bg-rose-100 text-rose-800" :
                              "bg-amber-100 text-amber-800"
                            }`}>
                              {cr.status}
                            </span>
                          </td>
                          {isAdmin && (
                            <td className="px-5 py-4 text-right space-x-2">
                              {cr.status === "PENDING" && (
                                <button
                                  onClick={() => handleApproveChangeRequest(cr.id)}
                                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all cursor-pointer"
                                >
                                  Setujui
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 7: SCANNER LOKET GATE (PENGELOLA) */}
        {/* ============================================================== */}
        {activeTab === "scanner" && !isAdmin && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold mb-2">
                <span>📱</span> Scanner Loket Pintu Masuk
              </div>
              <h2 className="text-2xl font-black text-slate-900">Validasi Tiket Pengunjung</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Scan atau masukkan kode tiket/barcode permanen untuk mengizinkan pengunjung masuk.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-5">
              <form onSubmit={handleScanQR} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Kode Tiket / Data Barcode (Bisa dari Screenshot)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: WISA-ABCD-1234 atau data QR"
                    value={scanCode}
                    onChange={(e) => setScanCode(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-2xl text-sm font-mono border border-slate-300 focus:border-emerald-600 outline-none transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  disabled={scanLoading}
                  className="w-full py-4 rounded-2xl font-black text-white text-sm bg-emerald-600 hover:bg-emerald-700 transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  {scanLoading ? "⏳ Memeriksa Validitas Tiket..." : "✅ Validasi Barcode Tiket Masuk"}
                </button>
              </form>

              {scanResult && (
                <div className={`p-5 rounded-2xl border text-left space-y-2 animate-in fade-in ${
                  scanResult.success
                    ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                    : "bg-rose-50 border-rose-300 text-rose-950"
                }`}>
                  <div className="flex items-center gap-2 font-black text-base">
                    <span>{scanResult.success ? "✅" : "❌"}</span>
                    <span>{scanResult.message}</span>
                  </div>

                  {scanResult.data && (
                    <div className="text-xs space-y-1 pt-2 border-t border-emerald-200">
                      <p>Kode Tiket: <strong>{scanResult.data.ticket_code}</strong></p>
                      <p>Nama Pengunjung: <strong>{scanResult.data.visitor_name}</strong></p>
                      <p>Destinasi: <strong>{scanResult.data.destination_name}</strong></p>
                      <p>Tanggal Berlaku: <strong>{scanResult.data.valid_date}</strong></p>
                    </div>
                  )}
                </div>
              )}

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-slate-500 text-xs leading-relaxed space-y-1">
                <p className="font-bold text-slate-700">💡 Informasi Scanner Loket:</p>
                <p>• Barcode bersifat permanen sehingga tangkapan layar (screenshot) sah digunakan pengunjung.</p>
                <p>• Setiap tiket hanya dapat digunakan 1 kali (Layer 6: Cegah reuse).</p>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ============================================================== */}
      {/* MODAL 1: DESTINASI CRUD (ADMIN & PENGELOLA) */}
      {/* ============================================================== */}
      {showDestModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setShowDestModal(false); }}
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-3xl bg-white text-slate-900 shadow-2xl">
            <button
              onClick={() => setShowDestModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 font-bold flex items-center justify-center transition-all"
            >
              ✕
            </button>

            <h3 className="text-xl font-black text-slate-900 mb-1">
              {editingDest ? `Edit Destinasi: ${editingDest.name}` : "Tambah Destinasi Baru"}
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Lengkapi informasi profil destinasi wisata.
            </p>

            <form onSubmit={handleSaveDest} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Destinasi *</label>
                <input
                  type="text"
                  required
                  value={destForm.name}
                  onChange={(e) => setDestForm({ ...destForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Provinsi *</label>
                  <select
                    value={destForm.province}
                    onChange={(e) => setDestForm({ ...destForm, province: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                  >
                    {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kota / Kabupaten *</label>
                  <input
                    type="text"
                    required
                    value={destForm.city}
                    onChange={(e) => setDestForm({ ...destForm, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kategori *</label>
                  <select
                    value={destForm.category}
                    onChange={(e) => setDestForm({ ...destForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                {isAdmin && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tipe Destinasi *</label>
                    <select
                      value={destForm.type}
                      onChange={(e) => setDestForm({ ...destForm, type: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                    >
                      <option value="informasi">Wisata Informasi (Katalog)</option>
                      <option value="partner">Partner Official (E-Ticketing)</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi Lengkap</label>
                <textarea
                  rows={3}
                  value={destForm.description}
                  onChange={(e) => setDestForm({ ...destForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Jam Operasional</label>
                  <input
                    type="text"
                    value={destForm.operating_hours}
                    onChange={(e) => setDestForm({ ...destForm, operating_hours: e.target.value })}
                    placeholder="Contoh: 08.00 - 17.00 WIB"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">URL Google Maps</label>
                  <input
                    type="url"
                    value={destForm.maps_url}
                    onChange={(e) => setDestForm({ ...destForm, maps_url: e.target.value })}
                    placeholder="https://maps.google.com/..."
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">URL Foto Sampul</label>
                <input
                  type="url"
                  value={destForm.image_url}
                  onChange={(e) => setDestForm({ ...destForm, image_url: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Fisik</label>
                <input
                  type="text"
                  value={destForm.address}
                  onChange={(e) => setDestForm({ ...destForm, address: e.target.value })}
                  placeholder="Jl. Raya Wisata No. 123"
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowDestModal(false)}
                  className="flex-1 py-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={destSaving}
                  className="flex-1 py-3 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {destSaving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: TICKET PACKAGE MANAGEMENT (ADMIN & PENGELOLA) */}
      {/* ============================================================== */}
      {managingPackagesDest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setManagingPackagesDest(null); }}
        >
          <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-3xl bg-white text-slate-900 shadow-2xl">
            <button
              onClick={() => setManagingPackagesDest(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 font-bold flex items-center justify-center transition-all"
            >
              ✕
            </button>

            <h3 className="text-xl font-black text-slate-900 mb-1">
              Kelola Jenis Tiket: {managingPackagesDest.name}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Setiap jenis tiket yang aktif akan langsung muncul di katalog wisatawan dengan kuantitas selector [-] 0 [+].
            </p>

            {/* Daftar Paket Tiket yang Sudah Ada */}
            {(() => {
              const existingPkgs = managingPackagesDest.ticket_packages || managingPackagesDest.ticketPackages || managingPackagesDest.packages || [];
              return existingPkgs.length > 0 ? (
                <div className="mb-5 space-y-2">
                  <p className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                    Daftar Jenis Tiket ({existingPkgs.length})
                  </p>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {existingPkgs.map((pkg) => (
                      <div
                        key={pkg.id}
                        className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                          editingPackageId === pkg.id
                            ? "bg-amber-50 border-amber-300"
                            : "bg-slate-50 border-slate-200"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">{pkg.title}</p>
                          <p className="text-[11px] text-slate-500">
                            Rp {Number(pkg.price || 0).toLocaleString("id-ID")} • {pkg.nationality_type || "WNI"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPackageId(pkg.id);
                              setPackageForm({
                                title: pkg.title || "",
                                nationality_type: pkg.nationality_type || "WNI",
                                day_type: pkg.day_type || "ALL",
                                price: pkg.price || "",
                                max_per_order: pkg.max_per_order || 10,
                                description: pkg.description || "",
                              });
                            }}
                            className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 cursor-pointer"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePackage(pkg.id)}
                            className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer"
                          >
                            🗑️ Hapus
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null;
            })()}

            <form onSubmit={handleAddPackage} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Jenis Tiket *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Tiket Dewasa (WNI), Tiket Anak-anak, Tiket WNA"
                  value={packageForm.title}
                  onChange={(e) => setPackageForm({ ...packageForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kewarganegaraan *</label>
                  <select
                    value={packageForm.nationality_type}
                    onChange={(e) => setPackageForm({ ...packageForm, nationality_type: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                  >
                    <option value="WNI">WNI (Domestik)</option>
                    <option value="WNA">WNA (Mancanegara)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Harga Satuan (Rp / Orang) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    placeholder="Contoh: 150000"
                    value={packageForm.price}
                    onChange={(e) => setPackageForm({ ...packageForm, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi & Ketentuan</label>
                <input
                  type="text"
                  placeholder="Contoh: Termasuk asuransi & akses wahana utama"
                  value={packageForm.description}
                  onChange={(e) => setPackageForm({ ...packageForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setManagingPackagesDest(null)}
                  className="flex-1 py-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={packageSaving}
                  className="flex-1 py-3 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {packageSaving ? "Menyimpan..." : (editingPackageId ? "Perbarui Jenis Tiket" : "Tambahkan Jenis Tiket")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: PENGAJUAN PERUBAHAN RESMI (PENGELOLA) */}
      {/* ============================================================== */}
      {showReqModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setShowReqModal(false); }}
        >
          <div className="relative w-full max-w-lg p-6 sm:p-8 rounded-3xl bg-white text-slate-900 shadow-2xl">
            <button
              onClick={() => setShowReqModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 font-bold flex items-center justify-center transition-all"
            >
              ✕
            </button>

            <h3 className="text-xl font-black text-slate-900 mb-1">Pengajuan Perubahan ke Admin</h3>
            <p className="text-xs text-slate-500 mb-5">
              Kirim permohonan resmi untuk perubahan kebijakan atau data destinasi.
            </p>

            <form onSubmit={handleCreateChangeRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pilih Destinasi *</label>
                <select
                  value={reqForm.destination_id}
                  onChange={(e) => setReqForm({ ...reqForm, destination_id: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                >
                  {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipe Pengajuan *</label>
                  <select
                    value={reqForm.request_type}
                    onChange={(e) => setReqForm({ ...reqForm, request_type: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                  >
                    <option value="price_change">Perubahan Harga Tiket</option>
                    <option value="data_update">Pembaruan Informasi</option>
                    <option value="status_change">Perubahan Status</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Bidang / Field *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.field_name}
                    onChange={(e) => setReqForm({ ...reqForm, field_name: e.target.value })}
                    placeholder="Contoh: price / description"
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nilai Baru yang Diajukan *</label>
                <input
                  type="text"
                  required
                  value={reqForm.new_value}
                  onChange={(e) => setReqForm({ ...reqForm, new_value: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Alasan Pengajuan *</label>
                <textarea
                  rows={2}
                  required
                  value={reqForm.reason}
                  onChange={(e) => setReqForm({ ...reqForm, reason: e.target.value })}
                  placeholder="Jelaskan alasan perubahan..."
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowReqModal(false)}
                  className="flex-1 py-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-sm cursor-pointer"
                >
                  Kirim Pengajuan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: PAYOUT SETTLEMENT (SUPERADMIN) */}
      {/* ============================================================== */}
      {showPayoutModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setShowPayoutModal(false); }}
        >
          <div className="relative w-full max-w-lg p-6 sm:p-8 rounded-3xl bg-white text-slate-900 shadow-2xl">
            <button
              onClick={() => setShowPayoutModal(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 font-bold flex items-center justify-center transition-all"
            >
              ✕
            </button>

            <h3 className="text-xl font-black text-slate-900 mb-1">Buat Settlement / Payout Mitra</h3>
            <p className="text-xs text-slate-500 mb-5">
              Catat penyaluran dana bagi hasil penjualan tiket ke rekening mitra pengelola.
            </p>

            <form onSubmit={handleCreatePayout} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pilih Mitra Pengelola *</label>
                <select
                  required
                  value={payoutForm.user_id}
                  onChange={(e) => setPayoutForm({ ...payoutForm, user_id: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                >
                  <option value="">-- Pilih Pengelola --</option>
                  {pengelolaList.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.email})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pilih Destinasi *</label>
                <select
                  required
                  value={payoutForm.destination_id}
                  onChange={(e) => setPayoutForm({ ...payoutForm, destination_id: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                >
                  <option value="">-- Pilih Destinasi --</option>
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nominal Transfer (Rp) *</label>
                <input
                  type="number"
                  required
                  min={10000}
                  placeholder="Contoh: 5000000"
                  value={payoutForm.amount}
                  onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Catatan / No. Bukti Transfer</label>
                <input
                  type="text"
                  placeholder="Contoh: Transfer BCA Ref #88219"
                  value={payoutForm.notes}
                  onChange={(e) => setPayoutForm({ ...payoutForm, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-300 focus:border-emerald-600 outline-none"
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowPayoutModal(false)}
                  className="flex-1 py-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-sm cursor-pointer"
                >
                  Simpan Settlement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail & ACC Pengajuan Kemitraan */}
      {selectedAppDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
        >
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 w-full max-w-lg shadow-2xl text-slate-800 animate-fade-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  Pendaftaran Mitra
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">Detail Pengajuan Destinasi</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppDetail(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Info Destinasi */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-sm text-slate-900">{selectedAppDetail.destination_name}</h4>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                    {selectedAppDetail.destination_category || "Wisata"}
                  </span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {selectedAppDetail.destination_description || "Tidak ada deskripsi yang disertakan."}
                </p>
                <p className="text-[11px] text-slate-500 font-medium">
                  📍 Lokasi: {selectedAppDetail.destination_city || "-"}, {selectedAppDetail.destination_province || "-"}
                </p>
              </div>

              {/* Data Pemohon & Usaha */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Kontak PIC / Penanggung Jawab</span>
                  <p className="font-bold text-slate-900">{selectedAppDetail.contact_name || selectedAppDetail.applicant?.name || "-"}</p>
                  <p className="text-slate-600">{selectedAppDetail.contact_email || selectedAppDetail.applicant?.email || "-"}</p>
                  <p className="text-slate-500 font-mono text-[11px]">{selectedAppDetail.contact_phone || selectedAppDetail.applicant?.phone || "-"}</p>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Perusahaan / Badan Usaha</span>
                  <p className="font-bold text-slate-900">{selectedAppDetail.business_name || "-"}</p>
                  <p className="text-slate-600 text-[11px]">{selectedAppDetail.business_address || "-"}</p>
                </div>
              </div>

              {/* Tautan & Status */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
                <div>
                  <span className="font-bold text-slate-500">Status Pengajuan: </span>
                  <span className={`font-black uppercase ${
                    (selectedAppDetail.status || "").toUpperCase() === "APPROVED" ? "text-emerald-700" :
                    (selectedAppDetail.status || "").toUpperCase() === "REJECTED" ? "text-rose-700" :
                    "text-amber-600"
                  }`}>
                    {selectedAppDetail.status}
                  </span>
                </div>
                {selectedAppDetail.website_url && (
                  <a
                    href={selectedAppDetail.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-700 font-bold hover:underline"
                  >
                    🌐 Kunjungi Website →
                  </a>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedAppDetail(null)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  Tutup
                </button>
                {(selectedAppDetail.status || "").toUpperCase() === "PENDING" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        handleRejectApplication(selectedAppDetail.id);
                        setSelectedAppDetail(null);
                      }}
                      className="flex-1 py-2.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer"
                    >
                      ✕ Tolak
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleApproveApplication(selectedAppDetail.id);
                        setSelectedAppDetail(null);
                      }}
                      className="flex-2 py-2.5 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 shadow-md cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>✓</span> ACC & Terbitkan Wisata
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
