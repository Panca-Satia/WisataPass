"use client";

export default function DestinationCard({ destination, onClick }) {
  const remaining = destination.slots?.[0]
    ? destination.slots[0].total_quota - destination.slots[0].booked_quota
    : null;

  const stockPercent = destination.slots?.[0]
    ? (destination.slots[0].booked_quota / destination.slots[0].total_quota) * 100
    : 0;

  const stockColor = stockPercent > 80 ? "#ef4444" : stockPercent > 50 ? "#f59e0b" : "#10b981";

  const minPrice = destination.packages?.length
    ? Math.min(...destination.packages.map((p) => p.price))
    : 0;

  return (
    <div
      id={`dest-card-${destination.id}`}
      className="group rounded-2xl overflow-hidden cursor-pointer transition-all duration-300"
      style={{
        background: "#1e293b",
        border: "1px solid #334155",
        boxShadow: "0 4px 24px rgba(0,0,0,0.3)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.boxShadow = "0 12px 40px rgba(16,185,129,0.2)";
        e.currentTarget.style.borderColor = "rgba(16,185,129,0.4)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 4px 24px rgba(0,0,0,0.3)";
        e.currentTarget.style.borderColor = "#334155";
      }}
      onClick={onClick}
    >
      {/* Image */}
      <div className="relative h-52 overflow-hidden">
        <img
          src={destination.image}
          alt={destination.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(15,23,42,0.8) 0%, transparent 60%)" }} />

        {/* Category Badge */}
        <div
          className="absolute top-3 left-3 text-xs font-semibold px-3 py-1.5 rounded-full"
          style={{ background: "rgba(15,23,42,0.85)", color: "#10b981", backdropFilter: "blur(8px)", border: "1px solid rgba(16,185,129,0.3)" }}
        >
          {destination.category}
        </div>

        {/* Rating */}
        <div
          className="absolute top-3 right-3 flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-full"
          style={{ background: "rgba(15,23,42,0.85)", color: "#fbbf24", backdropFilter: "blur(8px)" }}
        >
          ★ {destination.rating}
        </div>

        {/* Location overlay */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1 text-xs text-white">
          <svg className="w-3.5 h-3.5 text-emerald-400" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
          </svg>
          {destination.city}, {destination.province}
        </div>
      </div>

      {/* Body */}
      <div className="p-5">
        <h3 className="text-white font-bold text-lg mb-1 leading-tight">{destination.name}</h3>
        <p className="text-sm text-slate-400 mb-4 line-clamp-2">{destination.description}</p>

        {/* Stock Bar */}
        {remaining !== null && (
          <div className="mb-4">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Ketersediaan Tiket</span>
              <span className="font-semibold" style={{ color: stockColor }}>{remaining} tersisa</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "#0f172a" }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${stockPercent}%`, background: stockColor }}
              />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 mb-0.5">Mulai dari</p>
            <p className="text-xl font-extrabold" style={{ color: "#10b981" }}>
              Rp{minPrice.toLocaleString("id-ID")}
            </p>
          </div>
          <div
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all"
            style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
          >
            Pesan Tiket →
          </div>
        </div>
      </div>
    </div>
  );
}
