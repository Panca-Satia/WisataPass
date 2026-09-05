"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "admin@wisatapass.id", password: "password" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const json = await res.json();

      if (json.status === "success" || res.ok) {
        const user = json.data?.user || json.user;
        const token = json.data?.token || json.token;

        localStorage.setItem("wisatapass_token", token);
        localStorage.setItem("wisatapass_user", JSON.stringify(user));
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));

        if (user?.role === "CUSTOMER") {
          router.push("/my-tickets");
        } else {
          router.push("/dashboard");
        }
      } else {
        setError(json.message || "Login gagal, periksa email dan password.");
      }
    } catch (err) {
      setError("Gagal terhubung ke server Laravel API (http://localhost:8000).");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-6 relative"
      style={{
        background: "radial-gradient(circle at top, #1e3a5f 0%, #0f172a 100%)",
      }}
    >
      {/* Top Left Navigation Back Button */}
      <div className="absolute top-6 left-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-200 hover:text-white transition-all bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 backdrop-blur-md shadow-lg"
        >
          ← Kembali ke Beranda Katalog
        </Link>
      </div>

      <div
        className="w-full max-w-md p-8 rounded-3xl relative mt-8"
        style={{
          background: "rgba(30, 41, 59, 0.75)",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          backdropFilter: "blur(16px)",
          boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
        }}
      >
        {/* Back Link inside Card */}
        <div className="mb-6 flex justify-between items-center">
          <Link
            href="/"
            className="text-xs font-bold text-emerald-400 hover:underline flex items-center gap-1"
          >
            ← Kembali
          </Link>
          <span className="text-[11px] font-semibold text-slate-400">WisataPass Auth</span>
        </div>

        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-3"
            style={{ background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.3)" }}
          >
            <span className="text-2xl font-black text-emerald-400">WP</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white">Masuk Akun WisataPass</h1>
          <p className="text-sm text-slate-400 mt-1">Masuk untuk Customer, Pengelola Wisata, & Admin</p>
        </div>

        {error && (
          <div className="p-4 rounded-xl text-xs font-semibold text-red-300 mb-6 bg-red-500/20 border border-red-500/30">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Email Akun</label>
            <input
              id="input-login-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-4 py-3.5 rounded-xl text-white text-sm outline-none transition-all focus:border-emerald-500"
              style={{ background: "#0f172a", border: "1px solid #334155" }}
              placeholder="email@wisatapass.id"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Password</label>
            <input
              id="input-login-password"
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-4 py-3.5 rounded-xl text-white text-sm outline-none transition-all focus:border-emerald-500"
              style={{ background: "#0f172a", border: "1px solid #334155" }}
              placeholder="••••••••"
            />
          </div>

          <button
            id="btn-login-submit"
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-xl font-bold text-white text-base transition-all shadow-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 cursor-pointer"
            style={{
              boxShadow: "0 10px 30px rgba(16,185,129,0.3)",
            }}
          >
            {loading ? "Memverifikasi..." : "Masuk Sekarang →"}
          </button>
        </form>

        {/* Demo Quick Accounts */}
        <div className="mt-8 pt-6 border-t border-slate-700/60 text-xs text-slate-400 space-y-2">
          <p className="font-bold text-slate-300 text-center mb-2">Pilih Akun Demo Instant:</p>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <button
              onClick={() => setForm({ email: "admin@wisatapass.id", password: "password" })}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold border border-slate-700 text-center"
            >
              Admin
            </button>
            <button
              onClick={() => setForm({ email: "pengelola@tamansafari.id", password: "password" })}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold border border-slate-700 text-center"
            >
              Pengelola
            </button>
            <button
              onClick={() => setForm({ email: "budi@gmail.com", password: "password" })}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold border border-slate-700 text-center"
            >
              Customer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
