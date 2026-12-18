"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

export default function WisataPassAssistant({ destinations = [], onSelectDestination }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Halo! 👋 Saya WisataPass Assistant. Ada yang bisa saya bantu untuk rencana liburan Anda di Indonesia? Cari destinasi, info tiket, atau rekomendasi sesuai budget!",
      chips: [
        "🏖️ Rekomendasi Pantai",
        "🏔️ Wisata Alam Sejuk",
        "💰 Budget Murah (< Rp 50rb)",
        "🎟️ Cara Pesan Tiket",
        "📲 Konsep 1 Orang 1 QR",
        "🎫 Cek Tiket Saya",
      ],
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  function handleSend(userText = null) {
    const query = (userText || input).trim();
    if (!query) return;

    // Add user message
    const newMessages = [...messages, { sender: "user", text: query }];
    setMessages(newMessages);
    if (!userText) setInput("");
    setIsTyping(true);

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
    fetch(`${apiUrl}/chatbot`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ message: query }),
    })
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (ok && json.reply) {
          setMessages([...newMessages, { sender: "bot", text: json.reply }]);
        } else {
          const errMsg = json.detail || json.message || "Maaf, Asisten AI belum merespons.";
          setMessages([...newMessages, { sender: "bot", text: `⚠️ ${errMsg}` }]);
        }
      })
      .catch(() => {
        const botResponse = processQuery(query, destinations);
        setMessages([...newMessages, botResponse]);
      })
      .finally(() => {
        setIsTyping(false);
      });
  }

  function processQuery(query, destList) {
    const q = query.toLowerCase();

    // 1. Info Konsep 1 Orang 1 QR / Barcode
    if (q.includes("qr") || q.includes("barcode") || q.includes("1 orang") || q.includes("satu orang")) {
      return {
        sender: "bot",
        text: "💡 **Konsep 1 Orang = 1 Tiket = 1 Dynamic QR Code di WisataPass:**\n\n• Setiap lembar tiket memiliki **QR Code & Ticket Code unik** tersendiri.\n• Jika Anda memesan 2 Tiket Anak dan 1 Tiket Dewasa, sistem menerbitkan **3 E-Ticket QR Code** terpisah.\n• QR Code dilengkapi fitur keamanan **anti-screenshot dinamis** yang berotasi otomatis setiap 30 detik untuk validasi di pintu masuk (gate).",
        chips: ["🎟️ Cara Pesan Tiket", "🏖️ Rekomendasi Pantai", "🎫 Cek Tiket Saya"],
      };
    }

    // 2. Cara Pesan Tiket
    if (q.includes("cara pesan") || q.includes("cara beli") || q.includes("pemesanan") || q.includes("pesan tiket")) {
      return {
        sender: "bot",
        text: "📝 **Panduan Mudah Memesan Tiket di WisataPass:**\n\n1. Pilih destinasi bertanda hijau **'✓ Partner'**.\n2. Klik **'Pesan Tiket'** untuk membuka detail.\n3. Pada bagian **'Pilih Jenis Tiket'**, atur jumlah tiket per kategori (Anak, Dewasa, WNA) dengan tombol **[-] [+]**.\n4. Masuk dengan **Akun Google** Anda (1-klik cepat tanpa ribet).\n5. Lanjutkan pembayaran dan E-Ticket QR Code langsung terbit di halaman **Tiket Saya**!",
        chips: ["📲 Konsep 1 Orang 1 QR", "💰 Budget Murah (< Rp 50rb)", "🎫 Cek Tiket Saya"],
      };
    }

    // 3. Tiket Saya / Cek Pesanan
    if (q.includes("tiket saya") || q.includes("cek tiket") || q.includes("pesanan saya") || q.includes("status pesanan")) {
      return {
        sender: "bot",
        text: "🎫 Anda dapat melihat semua tiket aktif, riwayat kunjungan, dan menampilkan Dynamic QR Code langsung di menu **Tiket Saya** di navigasi atas atau klik tombol di bawah:",
        link: { url: "/my-tickets", label: "Buka Halaman Tiket Saya →" },
        chips: ["📲 Konsep 1 Orang 1 QR", "🏖️ Rekomendasi Pantai", "🏔️ Wisata Alam Sejuk"],
      };
    }

    // 4. Filter Budget Murah
    if (q.includes("murah") || q.includes("budget") || q.includes("50") || q.includes("hemat") || q.includes("gratis")) {
      const cheapDests = destList.filter((d) => {
        const pkgs = d.ticket_packages || d.ticketPackages || d.packages || [];
        const minPrice = d.price_from || (pkgs.length ? Math.min(...pkgs.map((p) => p.price)) : 999999);
        return minPrice <= 50000 || d.type === "informasi";
      }).slice(0, 4);

      return {
        sender: "bot",
        text: `💰 Ini dia rekomendasi wisata ramah kantong (mulai dari gratis / di bawah Rp 50.000 per orang):`,
        cards: cheapDests,
        chips: ["🏔️ Wisata Alam Sejuk", "🎟️ Cara Pesan Tiket", "🏖️ Rekomendasi Pantai"],
      };
    }

    // 5. Pantai / Bahari
    if (q.includes("pantai") || q.includes("laut") || q.includes("bahari") || q.includes("pulau")) {
      const beachDests = destList.filter(
        (d) => d.category?.toLowerCase().includes("pantai") || d.name.toLowerCase().includes("pantai")
      ).slice(0, 4);

      return {
        sender: "bot",
        text: `🏖️ Rekomendasi destinasi wisata pantai terindah untuk Anda:`,
        cards: beachDests,
        chips: ["💰 Budget Murah (< Rp 50rb)", "🏔️ Wisata Alam Sejuk", "🎟️ Cara Pesan Tiket"],
      };
    }

    // 6. Alam / Gunung / Curug
    if (q.includes("alam") || q.includes("gunung") || q.includes("curug") || q.includes("air terjun") || q.includes("danau")) {
      const natureDests = destList.filter(
        (d) => d.category?.toLowerCase().includes("alam") || d.name.toLowerCase().includes("curug") || d.name.toLowerCase().includes("gunung")
      ).slice(0, 4);

      return {
        sender: "bot",
        text: `🏔️ Nikmati udara sejuk dan panorama asri di destinasi wisata alam berikut:`,
        cards: natureDests,
        chips: ["🏖️ Rekomendasi Pantai", "💰 Budget Murah (< Rp 50rb)", "🎟️ Cara Pesan Tiket"],
      };
    }

    // 7. Edukasi / Zoo / Keluarga / Wahana
    if (q.includes("keluarga") || q.includes("anak") || q.includes("zoo") || q.includes("hewan") || q.includes("edukasi") || q.includes("hiburan")) {
      const familyDests = destList.filter(
        (d) => d.category?.toLowerCase().includes("zoo") ||
               d.category?.toLowerCase().includes("edukasi") ||
               d.category?.toLowerCase().includes("taman hiburan") ||
               d.category?.toLowerCase().includes("keluarga")
      ).slice(0, 4);

      return {
        sender: "bot",
        text: `🦁 Pilihan tepat untuk liburan seru dan edukatif bersama keluarga & buah hati:`,
        cards: familyDests,
        chips: ["🎟️ Cara Pesan Tiket", "📲 Konsep 1 Orang 1 QR", "🏖️ Rekomendasi Pantai"],
      };
    }

    // 8. Berdasarkan Wilayah / Provinsi
    const provinces = ["bali", "jawa barat", "jawa tengah", "jawa timur", "dki jakarta", "yogyakarta", "sumatera utara", "lombok", "ntb"];
    const matchedProv = provinces.find((p) => q.includes(p));
    if (matchedProv) {
      const provDests = destList.filter(
        (d) => d.province?.toLowerCase().includes(matchedProv) || d.city?.toLowerCase().includes(matchedProv)
      ).slice(0, 4);

      return {
        sender: "bot",
        text: `📍 Rekomendasi tempat wisata menarik di wilayah **${matchedProv.toUpperCase()}**:`,
        cards: provDests,
        chips: ["🎟️ Cara Pesan Tiket", "💰 Budget Murah (< Rp 50rb)", "🏖️ Rekomendasi Pantai"],
      };
    }

    // 9. General text search match
    const searchMatches = destList.filter(
      (d) => d.name.toLowerCase().includes(q) ||
             d.city.toLowerCase().includes(q) ||
             d.province.toLowerCase().includes(q) ||
             d.description?.toLowerCase().includes(q)
    ).slice(0, 4);

    if (searchMatches.length > 0) {
      return {
        sender: "bot",
        text: `🔍 Ditemukan ${searchMatches.length} tempat wisata yang cocok dengan pencarian Anda "${query}":`,
        cards: searchMatches,
        chips: ["🎟️ Cara Pesan Tiket", "📲 Konsep 1 Orang 1 QR", "💰 Budget Murah (< Rp 50rb)"],
      };
    }

    // Fallback response
    return {
      sender: "bot",
      text: `Saya mengerti Anda menanyakan tentang "${query}". Untuk menemukan destinasi impian, Anda bisa menggunakan pencarian di atas atau memilih opsi rekomendasi berikut:`,
      chips: [
        "🏖️ Rekomendasi Pantai",
        "🏔️ Wisata Alam Sejuk",
        "💰 Budget Murah (< Rp 50rb)",
        "🎟️ Cara Pesan Tiket",
        "📲 Konsep 1 Orang 1 QR",
      ],
    };
  }

  return (
    <>
      {/* Floating Action Button */}
      <button
        id="btn-chatbot-toggle"
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-full font-bold text-white shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95"
        style={{
          background: "linear-gradient(135deg, #087f5b 0%, #0ca678 100%)",
          boxShadow: "0 8px 30px rgba(8, 127, 91, 0.4)",
        }}
        aria-label="Tanya Asisten WisataPass"
      >
        <div className="relative">
          <span className="text-xl">🤖</span>
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-300 rounded-full animate-ping" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full" />
        </div>
        <span className="text-xs tracking-wide hidden sm:inline-block">Tanya WisataPass</span>
      </button>

      {/* Chatbot Window */}
      {isOpen && (
        <div
          className="fixed bottom-20 right-4 sm:right-6 z-50 w-[92vw] sm:w-[380px] h-[520px] max-h-[85vh] rounded-3xl bg-white flex flex-col overflow-hidden border border-slate-200"
          style={{
            boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
            animation: "fadeInUp 0.25s ease-out",
          }}
        >
          {/* Header */}
          <div
            className="px-5 py-4 text-white flex items-center justify-between shrink-0"
            style={{ background: "linear-gradient(135deg, #087f5b 0%, #0ca678 100%)" }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-xl shadow-inner">
                🤖
              </div>
              <div>
                <h3 className="font-extrabold text-sm leading-tight">WisataPass Assistant</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                  <span className="text-[11px] text-emerald-100 font-medium">Online · Asisten Cerdas</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full bg-black/15 hover:bg-black/25 flex items-center justify-center text-white text-sm font-bold transition-colors"
            >
              ✕
            </button>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`p-3.5 rounded-2xl max-w-[85%] leading-relaxed ${
                    m.sender === "user"
                      ? "bg-[#087f5b] text-white rounded-br-none shadow-md font-medium"
                      : "bg-white text-slate-800 border border-slate-200/80 rounded-bl-none shadow-sm"
                  }`}
                  style={{ whiteSpace: "pre-line" }}
                >
                  {m.text}

                  {/* External / Internal Link Button */}
                  {m.link && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100">
                      <Link
                        href={m.link.url}
                        onClick={() => setIsOpen(false)}
                        className="inline-block px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700 transition-colors shadow"
                      >
                        {m.link.label}
                      </Link>
                    </div>
                  )}

                  {/* Destination Recommendation Cards */}
                  {m.cards && m.cards.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {m.cards.map((dest) => (
                        <div
                          key={dest.id}
                          className="bg-slate-50 hover:bg-emerald-50/50 p-2.5 rounded-xl border border-slate-200 transition-colors flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-900 truncate text-xs">{dest.name}</p>
                            <p className="text-[10px] text-slate-500 truncate">📍 {dest.city}, {dest.province}</p>
                            <span className="text-[10px] font-bold text-amber-500">⭐ {dest.rating}</span>
                          </div>
                          <button
                            onClick={() => {
                              setIsOpen(false);
                              if (onSelectDestination) onSelectDestination(dest);
                            }}
                            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold transition-colors shadow-sm"
                          >
                            Buka Detail →
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Suggestion Chips */}
                {m.chips && (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-w-[95%]">
                    {m.chips.map((chip, cIdx) => (
                      <button
                        key={cIdx}
                        onClick={() => handleSend(chip)}
                        className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 hover:border-emerald-400 transition-all shadow-2xs"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-1.5 p-3 rounded-2xl bg-white border border-slate-200 w-fit text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              placeholder="Tanya rekomendasi, tiket, dll..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-xl text-xs bg-slate-100 border border-transparent focus:border-emerald-500 focus:bg-white outline-none transition-all text-slate-800"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="w-9 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white flex items-center justify-center font-bold text-sm transition-colors shrink-0 shadow"
            >
              ➤
            </button>
          </form>
        </div>
      )}
    </>
  );
}
