"use client";

import React, { useMemo, useState } from "react";
import { ExternalLink, MapPin, Navigation, Search, Star } from "lucide-react";
import { CATALOG } from "@/lib/engine";

interface Props {
  initialInsurer: string;
}

// Approximate coordinates for flagship hospitals (for instant client-side PIN distance sort!)
const HOSPITAL_COORDS: Record<string, [number, number]> = {
  "Medanta – The Medicity": [28.4396, 77.0405],
  "Max Super Speciality Hospital": [28.5276, 77.2116],
  "Apollo Indraprastha": [28.5403, 77.2830],
  "Fortis Memorial Research Institute": [28.4589, 77.0725],
  "Kokilaben Dhirubhai Ambani Hospital": [19.1310, 72.8256],
  "Lilavati Hospital & Research Centre": [19.0510, 72.8286],
  "Hinduja Hospital": [19.0342, 72.8384],
  "Nanavati Max Super Speciality": [19.0956, 72.8404],
  "Manipal Hospital": [12.9592, 77.6480],
  "Apollo Hospital Bannerghatta": [12.8959, 77.5985],
  "Narayana Health City": [12.8099, 77.6948],
  "AIG Hospitals": [17.4437, 78.3666],
  "Yashoda Hospitals": [17.4258, 78.4581],
  "Apollo Hospitals Greams Road": [13.0631, 80.2516],
  "MIOT International": [13.0211, 80.1864],
  "Ruby Hall Clinic": [18.5335, 73.8768],
  "Sahyadri Super Speciality": [18.5150, 73.8415],
  "AMRI / Manipal Hospitals": [22.5112, 88.3646],
  "Zydus Hospitals": [23.0588, 72.5162],
  "Fortis Escorts Hospital": [26.8470, 75.8037],
  "Medanta Hospital Lucknow": [26.7922, 80.9859]
};

// Indian 3-digit PIN prefix -> approximate lat/lng center
const PIN_PREFIX_COORDS: Record<string, { label: string; coords: [number, number] }> = {
  "110": { label: "New Delhi", coords: [28.6139, 77.2090] },
  "122": { label: "Gurugram", coords: [28.4595, 77.0266] },
  "121": { label: "Faridabad", coords: [28.4089, 77.3178] },
  "201": { label: "Noida / Ghaziabad", coords: [28.5355, 77.3910] },
  "400": { label: "Mumbai", coords: [19.0760, 72.8777] },
  "401": { label: "Mumbai Suburbs", coords: [19.2183, 72.9781] },
  "560": { label: "Bengaluru", coords: [12.9716, 77.5946] },
  "500": { label: "Hyderabad", coords: [17.3850, 78.4867] },
  "600": { label: "Chennai", coords: [13.0827, 80.2707] },
  "411": { label: "Pune", coords: [18.5204, 73.8567] },
  "700": { label: "Kolkata", coords: [22.5726, 88.3639] },
  "380": { label: "Ahmedabad", coords: [23.0225, 72.5714] },
  "302": { label: "Jaipur", coords: [26.9124, 75.7873] },
  "226": { label: "Lucknow", coords: [26.8467, 80.9462] }
};

function haversineKm(a: [number, number], b: [number, number]): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * sinDLon * sinDLon;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function HospitalsView({ initialInsurer }: Props) {
  const [city, setCity] = useState("All");
  const [query, setQuery] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [insurer, setInsurer] = useState(initialInsurer || "All");

  const cities = ["All", ...CATALOG.cities.map((c) => c.name)];
  const cleanPin = pinCode.replace(/\D/g, "").slice(0, 6);
  const pinMatch = cleanPin.length >= 3 ? PIN_PREFIX_COORDS[cleanPin.slice(0, 3)] : undefined;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = CATALOG.hospitals
      .filter((h) => {
        if (!pinMatch && city !== "All" && h.city !== city) return false;
        if (insurer !== "All" && !h.plans.includes(insurer)) return false;
        if (q && !`${h.name} ${h.city} ${h.area} ${h.type}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .map((h) => {
        const coords = HOSPITAL_COORDS[h.name];
        const distKm = pinMatch && coords ? Math.round(haversineKm(pinMatch.coords, coords) * 10) / 10 : null;
        return { ...h, distKm };
      });

    if (pinMatch) {
      filtered.sort((a, b) => (a.distKm ?? 9999) - (b.distKm ?? 9999));
    }
    return filtered;
  }, [city, insurer, query, pinMatch]);

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
          Provider Directory · PIN-Code Distance Sort
        </div>
        <h2 className="mt-0.5 text-[16px] font-bold text-[#0F172A]">Flagship Cashless Hospitals</h2>
        <p className="mt-0.5 text-[12px] text-[#64748B]">
          Enter your 6-digit PIN code (e.g. <b>122001</b>, <b>400053</b>, <b>560017</b>) to sort nearest hospitals with Google Maps directions.
        </p>

        <div className="mt-3.5 grid grid-cols-1 md:grid-cols-[180px_1fr_1fr] gap-2.5">
          <div className="relative">
            <Navigation className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#0F766E]" />
            <input
              type="text"
              inputMode="numeric"
              value={cleanPin}
              onChange={(e) => setPinCode(e.target.value)}
              placeholder="PIN code (e.g. 110017)"
              className="font-mono-num w-full rounded-lg border border-[#D1D5DB] pl-9 pr-3 py-2 text-[12px] font-semibold outline-none focus:border-[#0F766E]"
            />
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#94A3B8]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hospital, area, or speciality..."
              className="w-full rounded-lg border border-[#D1D5DB] pl-9 pr-3 py-2 text-[12px] outline-none focus:border-[#0F766E]"
            />
          </div>
          <select
            value={insurer}
            onChange={(e) => setInsurer(e.target.value)}
            className="rounded-lg border border-[#D1D5DB] px-3 py-2 text-[12px] font-medium outline-none focus:border-[#0F766E]"
          >
            <option value="All">All Insurers ({CATALOG.plans.length})</option>
            {CATALOG.plans.map((pl) => (
              <option key={pl.id} value={pl.id}>
                {pl.insurer} — {pl.name} ({pl.hospitals.toLocaleString("en-IN")}+)
              </option>
            ))}
          </select>
        </div>

        {cleanPin.length >= 3 && (
          <div className="mt-2.5 flex items-center justify-between text-[11.5px]">
            {pinMatch ? (
              <span className="rounded-md border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-1 font-medium text-[#0F766E]">
                Sorting nearest to <b>{pinMatch.label} ({cleanPin})</b> — approximate straight-line distance
              </span>
            ) : (
              <span className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-[#B45309]">
                PIN prefix {cleanPin.slice(0, 3)} not in demo table yet — try 110, 122, 201, 400, 560, 500, 600, 411, 700, 380, 302, or 226.
              </span>
            )}
            <button
              type="button"
              onClick={() => setPinCode("")}
              className="text-[11px] font-semibold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              Clear PIN
            </button>
          </div>
        )}

        {!pinMatch && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {cities.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCity(c)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                  city === c
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#E5E7EB] bg-white text-[#475569] hover:border-[#0F172A]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="text-[11.5px] font-medium text-[#64748B]">
        Showing <b className="text-[#0F172A]">{list.length}</b> flagship hospitals
        {pinMatch && " (sorted nearest first)"}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {list.map((h) => {
          const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${h.name}, ${h.area}, ${h.city}`)}`;
          return (
            <div key={h.name} className="rounded-xl border border-[#E5E7EB] bg-white p-4 flex flex-col gap-2.5 hover:border-[#CBD5E1] transition">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[13.5px] font-bold text-[#0F172A]">{h.name}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-[#64748B]">
                    <MapPin className="h-3 w-3" /> {h.area}, {h.city} · {h.type}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-1.5 py-0.5 font-mono-num text-[10.5px] font-semibold text-[#047857]">
                    <Star className="h-2.5 w-2.5 fill-current" /> {h.rating}
                  </span>
                  {h.distKm !== null && (
                    <span className="font-mono-num rounded-md bg-[#F0FDFA] border border-[#99F6E4] px-1.5 py-0.5 text-[10px] font-bold text-[#0F766E]">
                      ~{h.distKm} km
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                <span>
                  Cashless under <b className="text-[#0F172A]">{h.plans.length} / 10</b> plans
                </span>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline"
                >
                  Directions <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="flex flex-wrap gap-1">
                {h.plans.map((pid) => {
                  const pl = CATALOG.plans.find((x) => x.id === pid);
                  return pl ? (
                    <span
                      key={pid}
                      className="rounded px-1.5 py-0.5 text-[9.5px] font-semibold text-white"
                      style={{ backgroundColor: pl.color }}
                    >
                      {pl.short}
                    </span>
                  ) : null;
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
