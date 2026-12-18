"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "894164657505-fcdeecupee56ebt27bts7lfdfrbqvea9.apps.googleusercontent.com";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Tab: "customer" (Google Login) | "staff" (Mitra & Admin Email/Password)
  const initialRole = searchParams.get("role") === "staff" ? "staff" : "customer";
  const [activeTab, setActiveTab] = useState(initialRole);

  // Google & Email Login state for Customer
  const [customerMode, setCustomerMode] = useState("login"); // "login" | "register"
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const [customerForm, setCustomerForm] = useState({ email: "", password: "" });
  const [showCustomerPassword, setShowCustomerPassword] = useState(false);

  // Staff Login state
  const [staffForm, setStaffForm] = useState({ email: "admin@wisatapass.id", password: "password" });
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffError, setStaffError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Forgot Password Modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1: email, 2: 6-digit OTP, 3: new password
  const [forgotEmail, setForgotEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [showForgotPass, setShowForgotPass] = useState(false);
  const [showForgotConfirmPass, setShowForgotConfirmPass] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMsg, setForgotMsg] = useState("");
  const [forgotError, setForgotError] = useState("");

  useEffect(() => {
    if (searchParams.get("role") === "staff") {
      setActiveTab("staff");
    }
  }, [searchParams]);

  // Load Google Identity Services Script
  useEffect(() => {
    if (typeof window !== "undefined") {
      const scriptId = "google-gsi-script";
      if (!document.getElementById(scriptId)) {
        const script = document.createElement("script");
        script.id = scriptId;
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        document.body.appendChild(script);
      }
    }
  }, []);

  // Handle Customer Google Sign-In with backend API
  async function handleGoogleLogin(name, email, avatar = null, googleId = null) {
    setGoogleError("");
    setGoogleLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/google-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name,
          email: email,
          google_id: googleId || `google_${email.replace(/[^a-zA-Z0-9]/g, "_")}`,
          avatar_url: avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=087f5b&color=fff&size=150`,
        }),
      });

      const json = await res.json();

      if (res.ok && json.data) {
        const user = json.data.user;
        const token = json.data.token;

        localStorage.setItem("wisatapass_token", token);
        localStorage.setItem("wisatapass_user", JSON.stringify(user));
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));

        router.push("/");
      } else {
        setGoogleError(json.message || "Gagal masuk dengan Google.");
      }
    } catch (err) {
      setGoogleError("Gagal terhubung ke server autentikasi.");
    } finally {
      setGoogleLoading(false);
    }
  }

  // Trigger Google Account Chooser Popup (Google OAuth 2.0)
  function triggerGooglePopup() {
    setGoogleError("");

    if (typeof window !== "undefined" && window.google?.accounts?.oauth2) {
      setGoogleLoading(true);
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: "openid profile email",
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            setGoogleLoading(false);
            if (tokenResponse.error !== "popup_closed_by_user") {
              setGoogleError("Login Google gagal atau dibatalkan.");
            }
            return;
          }

          try {
            const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
              headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
            });
            const googleUser = await userRes.json();

            if (googleUser && googleUser.email) {
              await handleGoogleLogin(
                googleUser.name || googleUser.email.split("@")[0],
                googleUser.email,
                googleUser.picture,
                googleUser.sub
              );
            } else {
              setGoogleError("Gagal memperoleh data akun dari Google.");
              setGoogleLoading(false);
            }
          } catch (err) {
            setGoogleError("Gagal mengambil profil akun Google.");
            setGoogleLoading(false);
          }
        },
      });

      client.requestAccessToken();
    } else {
      setGoogleError("Layanan Google Sign-In sedang memuat. Silakan klik lagi dalam 1-2 detik.");
    }
  }

  // Handle Customer Email & Password Login
  async function handleCustomerEmailLogin(e) {
    e.preventDefault();
    setGoogleError("");
    setGoogleLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customerForm),
      });
      const json = await res.json();
      if (json.status === "success" || res.ok) {
        const loggedUser = json.data?.user || json.user;
        const token = json.data?.token || json.token;
        localStorage.setItem("wisatapass_token", token);
        localStorage.setItem("wisatapass_user", JSON.stringify(loggedUser));
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(loggedUser));
        router.push(loggedUser?.role === "CUSTOMER" ? "/" : "/dashboard");
      } else {
        setGoogleError(json.message || "Email atau password salah.");
      }
    } catch {
      setGoogleError("Gagal terhubung ke server autentikasi.");
    } finally {
      setGoogleLoading(false);
    }
  }

  // Handle Customer Email & Password Registration
  async function handleCustomerRegister(e) {
    e.preventDefault();
    setGoogleError("");
    setGoogleLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(customerForm),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        const loggedUser = json.data.user;
        const token = json.data.token;
        localStorage.setItem("wisatapass_token", token);
        localStorage.setItem("wisatapass_user", JSON.stringify(loggedUser));
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(loggedUser));
        router.push("/");
      } else {
        const errDetail = json.errors ? Object.values(json.errors).flat().join(" ") : "";
        setGoogleError(errDetail || json.message || "Gagal membuat akun.");
      }
    } catch {
      setGoogleError("Gagal terhubung ke server autentikasi.");
    } finally {
      setGoogleLoading(false);
    }
  }

  // Handle Staff / Admin Login
  async function handleStaffLogin(e) {
    e.preventDefault();
    setStaffError("");
    setStaffLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(staffForm),
      });

      const json = await res.json();

      if (json.status === "success" || res.ok) {
        const user = json.data?.user || json.user;
        const token = json.data?.token || json.token;

        localStorage.setItem("wisatapass_token", token);
        localStorage.setItem("wisatapass_user", JSON.stringify(user));
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));

        router.push("/dashboard");
      } else {
        setStaffError(json.message || "Kredensial login tidak valid. Pastikan email dan password benar.");
      }
    } catch {
      setStaffError("Gagal terhubung ke server Laravel API (http://localhost:8000).");
    } finally {
      setStaffLoading(false);
    }
  }

  async function handleSendOtp(e) {
    e.preventDefault();
    setForgotError("");
    setForgotMsg("");
    setForgotLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const json = await res.json();
      if (res.ok) {
        setForgotMsg(json.message || "Kode verifikasi telah dikirim ke email Anda.");
        setOtpDigits(["", "", "", "", "", ""]);
        setForgotStep(2);
      } else {
        setForgotError(json.message || "Gagal mengirim kode verifikasi.");
      }
    } catch {
      setForgotError("Gagal terhubung ke server.");
    } finally {
      setForgotLoading(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setForgotError("");
    setForgotMsg("");
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError("Konfirmasi password tidak cocok.");
      return;
    }
    const otpCode = otpDigits.join("");
    setForgotLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotEmail,
          otp: otpCode,
          password: forgotNewPassword,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        alert(json.message || "Password berhasil diubah! Silakan login.");
        setShowForgotModal(false);
        setForgotStep(1);
        setOtpDigits(["", "", "", "", "", ""]);
        setForgotNewPassword("");
        setForgotConfirmPassword("");
      } else {
        setForgotError(json.message || "Gagal mereset password.");
      }
    } catch {
      setForgotError("Gagal terhubung ke server.");
    } finally {
      setForgotLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 py-8 sm:p-8 text-slate-800 antialiased selection:bg-slate-200">
      
      {/* Top Simple Back to Home Navigation */}
      <div className="w-full max-w-sm mb-3 flex justify-between items-center text-xs text-slate-500 px-1">
        <Link href="/" className="inline-flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-900 transition-colors">
          <span>←</span> Kembali ke Beranda
        </Link>
        <span className="font-bold text-slate-400">WisataPass</span>
      </div>

      {/* Main Simple Rounded White Card */}
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/60 border border-slate-100 relative">
        
        {/* Top Centered Icon Badge (Arrow entering door) */}
        <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/80 shadow-xs flex items-center justify-center mx-auto mb-4 text-slate-700">
          <svg className="w-5 h-5 translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
          </svg>
        </div>

        {/* Title & Subtitle */}
        <div className="text-center mb-6">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {activeTab === "customer"
              ? customerMode === "register"
                ? "Daftar ke WisataPass"
                : "Sign in to WisataPass"
              : "Sign in with email"}
          </h1>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed max-w-[280px] mx-auto">
            {activeTab === "customer"
              ? customerMode === "register"
                ? "Buat akun baru dengan email atau Google untuk mulai memesan tiket wisata."
                : "Masuk dengan email atau akun Google untuk memesan tiket dan melihat e-ticket Anda."
              : "Masuk untuk mengelola destinasi wisata, tiket, validasi QR, dan transaksi."}
          </p>
        </div>

        {/* Tab Toggle (Pengunjung vs Mitra/Admin) */}
        <div className="flex bg-slate-100 p-1 rounded-2xl mb-5 text-xs font-bold border border-slate-200/60">
          <button
            type="button"
            onClick={() => { setActiveTab("customer"); setGoogleError(""); setStaffError(""); }}
            className={`flex-1 py-2 rounded-xl transition-all cursor-pointer ${
              activeTab === "customer"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Pengunjung
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab("staff"); setGoogleError(""); setStaffError(""); }}
            className={`flex-1 py-2 rounded-xl transition-all cursor-pointer ${
              activeTab === "staff"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Mitra / Admin
          </button>
        </div>

        {/* ================= TAB 1: PENGUNJUNG (EMAIL & GOOGLE LOGIN) ================= */}
        {activeTab === "customer" && (
          <div className="space-y-4">
            {googleError && (
              <div className="p-3 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200">
                {googleError}
              </div>
            )}

            <form onSubmit={customerMode === "login" ? handleCustomerEmailLogin : handleCustomerRegister} className="space-y-3">
              <div className="flex items-center px-3.5 py-3 rounded-2xl bg-slate-50 border border-slate-200/80 focus-within:border-slate-400 focus-within:bg-white transition-all">
                <svg className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                </svg>
                <input
                  type="email"
                  required
                  value={customerForm.email}
                  onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                  placeholder="Email"
                  className="w-full text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none bg-transparent font-medium"
                />
              </div>

              <div className="flex items-center px-3.5 py-3 rounded-2xl bg-slate-50 border border-slate-200/80 focus-within:border-slate-400 focus-within:bg-white transition-all">
                <svg className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                </svg>
                <input
                  type={showCustomerPassword ? "text" : "password"}
                  required
                  minLength={customerMode === "register" ? 6 : undefined}
                  value={customerForm.password}
                  onChange={(e) => setCustomerForm({ ...customerForm, password: e.target.value })}
                  placeholder={customerMode === "register" ? "Password (min. 6 karakter)" : "Password"}
                  className="w-full text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none bg-transparent font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowCustomerPassword(!showCustomerPassword)}
                  className="text-slate-400 hover:text-slate-600 ml-1 p-0.5"
                  title={showCustomerPassword ? "Sembunyikan" : "Tampilkan"}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {showCustomerPassword ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    )}
                  </svg>
                </button>
              </div>

              {customerMode === "login" && (
                <div className="text-right pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(customerForm.email || "");
                      setForgotStep(1);
                      setForgotError("");
                      setForgotMsg("");
                      setOtpDigits(["", "", "", "", "", ""]);
                      setShowForgotModal(true);
                    }}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Lupa password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={googleLoading}
                className="w-full py-3.5 rounded-2xl font-bold text-white text-xs sm:text-sm bg-slate-900 hover:bg-slate-800 active:scale-98 transition-all shadow-md shadow-slate-900/10 cursor-pointer disabled:opacity-50"
              >
                {googleLoading
                  ? "Memproses..."
                  : customerMode === "login"
                  ? "Masuk"
                  : "Buat Akun"}
              </button>
            </form>

            <div className="flex items-center gap-3 py-1">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-medium text-slate-400">atau</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* Primary Google Login Button */}
            <button
              type="button"
              disabled={googleLoading}
              onClick={triggerGooglePopup}
              className="w-full py-3.5 px-4 rounded-2xl font-bold text-xs sm:text-sm text-slate-800 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-3 cursor-pointer active:scale-98 disabled:opacity-50"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>
                {googleLoading
                  ? "Menghubungkan..."
                  : customerMode === "login"
                  ? "Masuk dengan Google"
                  : "Daftar dengan Google"}
              </span>
            </button>

            <p className="text-xs text-center text-slate-500 pt-1">
              {customerMode === "login" ? (
                <>
                  Belum punya akun?{" "}
                  <button
                    type="button"
                    onClick={() => { setCustomerMode("register"); setGoogleError(""); }}
                    className="font-bold text-slate-900 hover:underline cursor-pointer"
                  >
                    Daftar
                  </button>
                </>
              ) : (
                <>
                  Sudah punya akun?{" "}
                  <button
                    type="button"
                    onClick={() => { setCustomerMode("login"); setGoogleError(""); }}
                    className="font-bold text-slate-900 hover:underline cursor-pointer"
                  >
                    Masuk
                  </button>
                </>
              )}
            </p>
          </div>
        )}

        {/* ================= TAB 2: MITRA & ADMIN ================= */}
        {activeTab === "staff" && (
          <div>
            {staffError && (
              <div className="p-3 rounded-xl text-xs font-semibold text-rose-700 mb-3.5 bg-rose-50 border border-rose-200">
                {staffError}
              </div>
            )}

            <form onSubmit={handleStaffLogin} className="space-y-3">
              {/* Email Input */}
              <div className="flex items-center px-3.5 py-3 rounded-2xl bg-slate-50 border border-slate-200/80 focus-within:border-slate-400 focus-within:bg-white transition-all">
                <svg className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                </svg>
                <input
                  type="email"
                  required
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  placeholder="Email"
                  className="w-full text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none bg-transparent font-medium"
                />
              </div>

              {/* Password Input */}
              <div className="flex items-center px-3.5 py-3 rounded-2xl bg-slate-50 border border-slate-200/80 focus-within:border-slate-400 focus-within:bg-white transition-all">
                <svg className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                </svg>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  placeholder="Password"
                  className="w-full text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none bg-transparent font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-600 ml-1 p-0.5"
                  title={showPassword ? "Sembunyikan" : "Tampilkan"}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {showPassword ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    )}
                  </svg>
                </button>
              </div>

              <div className="text-right pb-1">
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(staffForm.email || "");
                    setForgotStep(1);
                    setForgotError("");
                    setForgotMsg("");
                    setOtpDigits(["", "", "", "", "", ""]);
                    setShowForgotModal(true);
                  }}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Lupa password?
                </button>
              </div>

              {/* Submit Button (Dark rounded Get Started style) */}
              <button
                type="submit"
                disabled={staffLoading}
                className="w-full py-3.5 rounded-2xl font-bold text-white text-xs sm:text-sm bg-slate-900 hover:bg-slate-800 active:scale-98 transition-all shadow-md shadow-slate-900/10 cursor-pointer disabled:opacity-50"
              >
                {staffLoading ? "Memverifikasi..." : "Get Started"}
              </button>
            </form>

            {/* Quick Demo Staff Logins (Hanya Admin & Borobudur) */}
            <div className="mt-4 pt-3 border-t border-slate-100 text-center">
              <p className="font-bold text-slate-400 text-[10px] uppercase tracking-wider mb-2">
                Pilih Akun Demo:
              </p>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setStaffForm({ email: "admin@wisatapass.id", password: "password" })}
                  className="py-2 px-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold border border-slate-200 text-center transition-all cursor-pointer truncate"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => setStaffForm({ email: "pengelola@borobudur.id", password: "password" })}
                  className="py-2 px-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold border border-slate-200 text-center transition-all cursor-pointer truncate"
                >
                  Borobudur
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer Partner Registration Link (Hanya saat tab Mitra / Admin aktif) */}
        {activeTab === "staff" && (
          <div className="mt-5 text-center text-xs text-slate-500">
            Belum punya akun mitra?{" "}
            <Link href="/daftar-partner" className="font-bold text-slate-900 hover:underline">
              Daftar Sekarang
            </Link>
          </div>
        )}

      </div>

      {/* Modal Lupa Password (3-Step UI/UX WisataPass) */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={(e) => { if (e.target === e.currentTarget) setShowForgotModal(false); }}
        >
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 relative">
            {/* Top Back Header */}
            <div className="flex items-center justify-between mb-6">
              <button
                type="button"
                onClick={() => {
                  if (forgotStep > 1) {
                    setForgotStep(forgotStep - 1);
                    setForgotError("");
                    setForgotMsg("");
                  } else {
                    setShowForgotModal(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#087f5b] hover:text-[#066b4c] cursor-pointer"
              >
                <span>‹</span>
                <span>Lupa Password</span>
              </button>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 text-xs font-bold flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Centered Illustration Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center relative">
                <div className="w-11 h-14 rounded-xl bg-[#087f5b] text-white flex items-center justify-center shadow-md">
                  {forgotStep === 1 ? (
                    <span className="text-xs font-mono font-bold tracking-widest">***</span>
                  ) : forgotStep === 2 ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                    </svg>
                  )}
                </div>
                <span className="absolute -top-1 right-1 text-emerald-500 text-xs">✦</span>
                <span className="absolute bottom-1 -left-1 text-emerald-400 text-[10px]">✦</span>
              </div>
            </div>

            {/* Step Title & Description */}
            <div className="mb-5">
              <p className="text-xs font-bold text-slate-800">
                {forgotStep === 1
                  ? "Masukkan email yang terdaftar."
                  : forgotStep === 2
                  ? "Masukkan kode verifikasi."
                  : "Masukkan password baru."}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                {forgotStep === 1
                  ? "Kami akan mengirimkan kode verifikasi 6 digit ke email Anda."
                  : forgotStep === 2
                  ? `Kode verifikasi telah dikirim ke ${forgotEmail}.`
                  : "Buat password baru minimal 8 karakter untuk akun WisataPass Anda."}
              </p>
            </div>

            {forgotError && (
              <div className="p-2.5 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 mb-3">
                {forgotError}
              </div>
            )}
            {forgotMsg && forgotStep === 2 && (
              <div className="p-2.5 rounded-xl text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 mb-3">
                {forgotMsg}
              </div>
            )}

            {/* STEP 1: EMAIL */}
            {forgotStep === 1 && (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="flex items-center border-b-2 border-slate-200 focus-within:border-[#087f5b] py-2 transition-colors">
                  <svg className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                  </svg>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="contoh@gmail.com"
                    className="w-full text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none bg-transparent"
                  />
                </div>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full py-3 rounded-xl font-bold text-white text-xs sm:text-sm bg-[#087f5b] hover:bg-[#066b4c] cursor-pointer disabled:opacity-50 transition-all shadow-sm"
                >
                  {forgotLoading ? "Mengirim..." : "Lanjut"}
                </button>
              </form>
            )}

            {/* STEP 2: 6-DIGIT OTP BOXES */}
            {forgotStep === 2 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setForgotError("");
                  if (otpDigits.join("").length !== 6) {
                    setForgotError("Lengkapi 6 digit kode verifikasi.");
                    return;
                  }
                  setForgotStep(3);
                }}
                className="space-y-5"
              >
                <div className="flex items-center justify-between gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`otp-box-${idx}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "");
                        const next = [...otpDigits];
                        next[idx] = val;
                        setOtpDigits(next);
                        if (val && idx < 5) {
                          document.getElementById(`otp-box-${idx + 1}`)?.focus();
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
                          document.getElementById(`otp-box-${idx - 1}`)?.focus();
                        }
                      }}
                      className="w-10 h-12 text-center text-base font-black text-slate-900 bg-slate-100 border border-slate-200 rounded-xl focus:border-[#087f5b] focus:bg-white outline-none transition-all"
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl font-bold text-white text-xs sm:text-sm bg-[#087f5b] hover:bg-[#066b4c] cursor-pointer transition-all shadow-sm"
                >
                  Verifikasi
                </button>
              </form>
            )}

            {/* STEP 3: NEW PASSWORD & CONFIRM */}
            {forgotStep === 3 && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="flex items-center border-b-2 border-slate-200 focus-within:border-[#087f5b] py-2 transition-colors">
                  <svg className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                  </svg>
                  <input
                    type={showForgotPass ? "text" : "password"}
                    required
                    minLength={8}
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    placeholder="Password Baru"
                    className="w-full text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowForgotPass(!showForgotPass)}
                    className="text-slate-400 hover:text-slate-600 ml-1 cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </button>
                </div>

                <div className="flex items-center border-b-2 border-slate-200 focus-within:border-[#087f5b] py-2 transition-colors">
                  <svg className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                  </svg>
                  <input
                    type={showForgotConfirmPass ? "text" : "password"}
                    required
                    minLength={8}
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    placeholder="Ulangi Password Baru"
                    className="w-full text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowForgotConfirmPass(!showForgotConfirmPass)}
                    className="text-slate-400 hover:text-slate-600 ml-1 cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full py-3 rounded-xl font-bold text-white text-xs sm:text-sm bg-[#087f5b] hover:bg-[#066b4c] cursor-pointer disabled:opacity-50 transition-all shadow-sm"
                >
                  {forgotLoading ? "Menyimpan..." : "Ubah Password"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white flex items-center justify-center text-slate-500 font-bold">Memuat WisataPass...</div>}>
      <LoginContent />
    </Suspense>
  );
}
