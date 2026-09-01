"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "admin@wisatapass.id", password: "password123" });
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

      if (json.status === "success") {
        localStorage.setItem("wisatapass_token", json.data.token);
        localStorage.setItem("wisatapass_user", JSON.stringify(json.data.user));
        localStorage.setItem("wisatapass_tenant", JSON.stringify(json.data.tenant));

        router.push("/dashboard");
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
      className="min-h-screen flex items-center justify-center p-6"
      style={{
        background: "radial-gradient(circle at top, #1e3a5f 0%, #0f172a 100%)",
      }}
    >
      <div
        className="w-full max-w-md p-8 rounded-3xl"
        style={{
          background: "rgba(30, 41, 59, 0.7)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          backdropFilter: "blur(16px)",
          boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
        }}
      >
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
            style={{ background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.3)" }}
          >
            <span className="text-2xl font-black text-emerald-400">WP</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white">Login Pengelola Wisata</h1>
          <p className="text-sm text-slate-400 mt-1">Masuk ke Dashboard WisataPass Tenant Admin</p>
        </div>

        {error && (
          <div className="p-4 rounded-xl text-xs font-semibold text-red-300 mb-6" style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.3)" }}>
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
              className="w-full px-4 py-3.5 rounded-xl text-white text-sm outline-none transition-all"
              style={{ background: "#0f172a", border: "1px solid #334155" }}
              placeholder="admin@wisatapass.id"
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
              className="w-full px-4 py-3.5 rounded-xl text-white text-sm outline-none transition-all"
              style={{ background: "#0f172a", border: "1px solid #334155" }}
              placeholder="••••••••"
            />
          </div>

          <button
            id="btn-login-submit"
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-xl font-bold text-white text-base transition-all shadow-lg"
            style={{
              background: loading ? "#334155" : "linear-gradient(135deg, #10b981, #059669)",
              boxShadow: "0 10px 30px rgba(16,185,129,0.3)",
            }}
          >
            {loading ? "Memverifikasi..." : "Masuk ke Dashboard →"}
          </button>
        </form>

        <div className="mt-8 text-center text-xs text-slate-500">
          Demo Admin: <code className="text-emerald-400">admin@wisatapass.id</code> (pass: <code className="text-emerald-400">password123</code>)
        </div>
      </div>
    </div>
  );
}
