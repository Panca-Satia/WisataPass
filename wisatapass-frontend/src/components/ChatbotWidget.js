"use client";

import { useState, useRef, useEffect } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      text: "Halo! Saya Asisten WisataPass AI. Ada yang bisa saya bantu seputar destinasi wisata Indonesia, cara pesan tiket, atau E-Ticket?",
      isUser: false,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  async function handleSend(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { text: trimmed, isUser: true }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/chatbot`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ message: trimmed }),
      });

      const json = await res.json();
      if (res.ok && json.reply) {
        setMessages((prev) => [...prev, { text: json.reply, isUser: false }]);
      } else {
        setMessages((prev) => [
          ...prev,
          { text: json.message || "Maaf, saya belum bisa menjawab saat ini.", isUser: false },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { text: "Gagal terhubung ke server Asisten AI.", isUser: false },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-3 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[500px]">
          {/* Header */}
          <div className="bg-[#087f5b] text-white px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm">
                ✨
              </div>
              <div>
                <h4 className="text-xs font-black tracking-wide">Asisten WisataPass AI</h4>
                <p className="text-[10px] text-emerald-100">Powered by Gemini AI</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-slate-50 min-h-[260px] max-h-[340px]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.isUser
                      ? "bg-[#087f5b] text-white rounded-br-sm"
                      : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-xs"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs text-slate-400 italic">
                  Sedang mengetik...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanya seputar wisata..."
              className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none focus:border-[#087f5b]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-3.5 py-2 rounded-xl bg-[#087f5b] hover:bg-[#066b4c] text-white text-xs font-bold disabled:opacity-40 cursor-pointer transition-all"
            >
              Kirim
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="ml-auto flex items-center gap-2 px-4 py-3 rounded-full bg-[#087f5b] hover:bg-[#066b4c] text-white font-bold text-xs shadow-xl shadow-emerald-900/20 cursor-pointer transition-all active:scale-95"
      >
        <span className="text-base">💬</span>
        <span>{isOpen ? "Tutup Chat" : "Tanya Wisata AI"}</span>
      </button>
    </div>
  );
}
