"use client";

export default function DestinationCard({ destination, onClick }) {
  const isPartner = destination.type === "partner";
  const packageList = destination.ticket_packages || destination.ticketPackages || destination.packages || [];
  const minPrice = destination.price_from || (packageList.length
    ? Math.min(...packageList.map((p) => p.price))
    : 0);

  return (
    <div
      id={`dest-card-${destination.id}`}
      onClick={onClick}
      className="bg-white rounded-xl overflow-hidden cursor-pointer transition-all duration-200 hover:-translate-y-1.5"
      style={{
        boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
        border: "1px solid #edf2f7",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = isPartner
          ? "0 10px 25px rgba(8,127,91,0.15)"
          : "0 10px 25px rgba(30,64,175,0.15)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,0.06)";
      }}
    >
      {/* Card Image */}
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        <img
          src={destination.image_url || destination.image}
          alt={destination.name}
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
        />

        {/* Badge Category */}
        <div
          className="absolute top-3 left-3 text-xs font-bold px-3 py-1 rounded-full text-slate-800"
          style={{ background: "rgba(255,255,255,0.9)", backdropFilter: "blur(4px)" }}
        >
          {destination.category}
        </div>

        {/* Badge Type (Informasi vs Partner) */}
        <div
          className={`absolute top-3 right-3 text-xs font-extrabold px-2.5 py-1 rounded-full shadow-sm text-white ${
            isPartner ? "bg-emerald-600" : "bg-blue-600"
          }`}
        >
          {isPartner ? "✓ Partner" : "ℹ Informasi"}
        </div>
      </div>

      {/* Card Content */}
      <div className="p-4">
        <h3 className="font-bold text-base text-slate-800 mb-1 line-clamp-1">
          {destination.name}
        </h3>

        <div className="text-xs text-slate-500 mb-2 flex items-center gap-1">
          📍 {destination.city}, {destination.province}
        </div>

        <div className="text-xs font-bold text-amber-500 mb-3 flex items-center gap-1">
          ⭐ {destination.rating} <span className="text-slate-400 font-normal">({destination.reviews_count?.toLocaleString("id-ID")} ulasan)</span>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block">
              {isPartner ? "Mulai dari" : "Tarif Estimasi"}
            </span>
            <span
              className="text-base font-extrabold"
              style={{ color: isPartner ? "#087f5b" : "#1e40af" }}
            >
              {isPartner
                ? minPrice > 0
                  ? `Rp ${minPrice.toLocaleString("id-ID")} / org`
                  : "Harga Tiket Ready"
                : "Informasi Katalog"}
            </span>
          </div>

          <button
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold text-white transition-colors ${
              isPartner ? "bg-emerald-600 hover:bg-emerald-700" : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {isPartner ? "Pesan Tiket" : "Lihat Informasi"}
          </button>
        </div>
      </div>
    </div>
  );
}
