"use client";

import React, { useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  Building2,
  Clock,
  Sparkles,
  CheckCircle2,
  FileText,
  Receipt,
} from "lucide-react";
import { CATALOG, DEFAULT_PROFILE, rankPlans } from "@/lib/engine";
import { fmtCover, fmtINR } from "@/lib/format";
import type { HealthProfile, RiderId } from "@/lib/types";

const COVER_OPTIONS = [5, 10, 15, 20, 25, 50, 100];
const ABHI_PLAN_ID = "abhi-activone";

function ViewPlansInner() {
  const sp = useSearchParams();

  const initialProfile: HealthProfile = useMemo(() => {
    const cityParam = sp.get("city");
    const validCity = CATALOG.cities.some((c) => c.name === cityParam)
      ? (cityParam as string)
      : DEFAULT_PROFILE.city;
    const coverParam = Number(sp.get("cover"));
    const validCover = COVER_OPTIONS.includes(coverParam) ? coverParam : 15;
    const age = Math.min(80, Math.max(18, Number(sp.get("age")) || 30));
    const adults = Math.min(2, Math.max(1, Number(sp.get("adults")) || 1));
    const kids = Math.min(3, Math.max(0, Number(sp.get("kids")) || 0));
    const parents = Math.min(2, Math.max(0, Number(sp.get("parents")) || 0));
    const parentAge = Math.min(85, Math.max(45, Number(sp.get("parentAge")) || 62));
    return {
      ...DEFAULT_PROFILE,
      name: sp.get("name") || "",
      city: validCity,
      age,
      adults,
      kids,
      parents,
      parentAge,
      coverL: validCover,
    };
  }, [sp]);

  const [city, setCity] = useState(initialProfile.city);
  const [coverL, setCoverL] = useState(initialProfile.coverL);
  const [age, setAge] = useState(initialProfile.age);
  const [consumables, setConsumables] = useState(true);

  const profile: HealthProfile = useMemo(
    () => ({ ...initialProfile, city, coverL, age }),
    [initialProfile, city, coverL, age]
  );

  const riders: RiderId[] = useMemo(
    () => (consumables ? ["consumables"] : []),
    [consumables]
  );

  const abhiItem = useMemo(() => {
    const ranked = rankPlans(profile, riders);
    return (
      ranked.find((r) => r.plan.id === ABHI_PLAN_ID) ||
      ranked.find((r) => /aditya birla/i.test(r.plan.insurer)) ||
      ranked[0]
    );
  }, [profile, riders]);

  if (!abhiItem) return null;
  const pl = abhiItem.plan;
  const c = abhiItem.calc;

  const memberLabel = `${profile.adults} Adult${profile.adults > 1 ? "s" : ""}${
    profile.kids ? ` · ${profile.kids} Kid${profile.kids > 1 ? "s" : ""}` : ""
  }${profile.parents ? ` · ${profile.parents} Parent${profile.parents > 1 ? "s" : ""}` : ""}`;

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-[#1F181B]">
      {/* Brand Topbar matching AarogyaMax Capital */}
      <header className="bg-white border-b border-[#E6EAF2] sticky top-0 z-30">
        <div className="flex items-stretch h-[54px]">
          <Link href="/" className="flex items-center gap-2.5 px-5 bg-white shrink-0 no-underline">
            <svg width="34" height="34" viewBox="0 0 64 64" className="rounded-[7px] shadow-sm shrink-0">
              <defs>
                <linearGradient id="vpG" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#D97706" />
                  <stop offset="50%" stopColor="#C41634" />
                  <stop offset="100%" stopColor="#8B0E24" />
                </linearGradient>
              </defs>
              <rect width="64" height="64" rx="12" fill="url(#vpG)" />
              <path
                d="M32 10L50 18V32C50 43.2 42.3 51.6 32 55C21.7 51.6 14 43.2 14 32V18L32 10Z"
                fill="#FFFFFF"
                fillOpacity="0.16"
                stroke="#FCD34D"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M23 32H28L31 25L34.5 38L37.5 32H41"
                stroke="#FFFFFF"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
            <div className="flex flex-col leading-none">
              <span className="text-[9.5px] font-extrabold text-[#B8163A] tracking-[0.08em] uppercase">
                AarogyaMax
              </span>
              <span className="text-[16px] font-black text-[#C41634] tracking-[0.03em] uppercase mt-[1px]">
                Capital
              </span>
              <span className="h-[2px] rounded bg-gradient-to-r from-[#F59E0B] to-[#FBBF24] my-[2px]" />
              <span className="text-[7.5px] font-extrabold text-[#9A1128] tracking-[0.12em] uppercase">
                Health Insurance
              </span>
            </div>
          </Link>
          <div
            className="flex-1 bg-gradient-to-r from-[#C41634] to-[#A8112B]"
            style={{ clipPath: "polygon(16px 0, 100% 0, 100% 100%, 0 100%)" }}
          />
        </div>

        <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 flex-wrap text-xs">
          <div className="flex items-center gap-3">
            <Link
              href="/?view=dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5CFD6] text-[#97144D] font-bold hover:bg-[#FDF2F4] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Advisor
            </Link>
            <span className="hidden sm:inline text-[#4B5563] font-semibold">
              {profile.name ? `Curated for ${profile.name} · ` : ""}
              {memberLabel} · Age {age} · {city}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#0D6B57] border border-[#A7F3D0] font-mono text-[10.5px] font-bold">
              IRDAI FY 2024–25
            </span>
            <Link
              href="/enterprise"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F172A] text-white font-bold hover:bg-[#1E293B] transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Studio
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-[1040px] mx-auto px-4 sm:px-6 py-6 pb-16">
        {/* Heading & Live Controls */}
        <div className="bg-white border border-[#E6EAF2] rounded-2xl p-5 shadow-sm mb-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF1F2] text-[#C41634] border border-[#FECDD3] text-[10.5px] font-extrabold uppercase tracking-wider mb-1.5">
                Aditya Birla Health Insurance
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1F181B] tracking-tight">
                {pl.name} — Plan Overview for {city}
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                {pl.tagline}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-9 rounded-lg border border-[#D8DCE5] bg-[#F8FAFC] px-3 text-xs font-bold text-[#1F181B] outline-none focus:border-[#C41634]"
                aria-label="City"
              >
                {CATALOG.cities.map((ct) => (
                  <option key={ct.name} value={ct.name}>
                    {ct.name}
                  </option>
                ))}
              </select>
              <select
                value={coverL}
                onChange={(e) => setCoverL(Number(e.target.value))}
                className="h-9 rounded-lg border border-[#D8DCE5] bg-[#F8FAFC] px-3 text-xs font-bold text-[#1F181B] outline-none focus:border-[#C41634]"
                aria-label="Sum Insured"
              >
                {COVER_OPTIONS.map((l) => (
                  <option key={l} value={l}>
                    Cover: {fmtCover(l)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={18}
                max={80}
                value={age}
                onChange={(e) => setAge(Math.min(80, Math.max(18, Number(e.target.value) || 30)))}
                className="h-9 w-20 rounded-lg border border-[#D8DCE5] bg-[#F8FAFC] px-2.5 text-xs font-bold text-[#1F181B] outline-none focus:border-[#C41634] font-mono"
                aria-label="Age"
                title="Eldest Adult Age"
              />
              <button
                type="button"
                onClick={() => setConsumables((v) => !v)}
                className={`h-9 px-3 rounded-lg text-xs font-bold border transition ${
                  consumables
                    ? "bg-[#FFF1F2] border-[#C41634] text-[#9A1128]"
                    : "bg-white border-[#D8DCE5] text-[#475569]"
                }`}
              >
                {consumables ? "✓ Claim Protect On" : "+ Claim Protect"}
              </button>
            </div>
          </div>
        </div>

        {/* Main Featured Single Plan Card */}
        <article className="bg-white rounded-2xl p-6 border border-[#C41634]/35 ring-1 ring-[#C41634]/15 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                className="w-14 h-14 rounded-2xl text-white font-black text-sm flex items-center justify-center shrink-0 shadow-sm"
                style={{ background: pl.color }}
              >
                {pl.short}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-[#C41634] uppercase tracking-wide">
                    {pl.insurer} Health Insurance
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#0D6B57] border border-[#A7F3D0] text-[10.5px] font-extrabold">
                    Zero Room-Rent Cap
                  </span>
                </div>
                <h2 className="text-2xl font-black text-[#1F181B] mt-0.5">{pl.name}</h2>
                <p className="text-xs text-[#64748B] mt-1">
                  <b>Best for:</b> {pl.bestFor}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-center">
              <div className="text-center px-3.5 py-2 rounded-xl bg-[#FFF6F7] border border-[#F2CED5]">
                <div className="font-mono text-xl font-black text-[#C41634]">
                  {abhiItem.score}
                  <span className="text-xs text-[#9A1128]">/100</span>
                </div>
                <div className="text-[9.5px] font-bold text-[#9A1128] uppercase">Match Score</div>
              </div>
            </div>
          </div>

          {/* Premium + CTA Strip */}
          <div className="mt-5 p-4 rounded-2xl bg-gradient-to-r from-[#FFF6F7] to-[#F8FAFC] border border-[#F2CED5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold text-[#64748B] uppercase tracking-wide">
                Estimated Premium ({memberLabel} · {fmtCover(coverL)})
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-mono text-2xl sm:text-3xl font-black text-[#1F181B]">
                  {fmtINR(c.yearly)}
                </span>
                <span className="text-xs font-bold text-[#64748B]">/ year*</span>
              </div>
              <div className="text-xs font-semibold text-[#0D6B57] mt-0.5">
                {fmtINR(c.monthly)} / month · Just ₹{Math.round(c.yearly / 365).toLocaleString("en-IN")} / day
                {pl.bonusDay1Mult > 1 ? ` · ${fmtCover(coverL * pl.bonusDay1Mult)} Day-1 Cover` : ""}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/?view=dashboard&step=simulator&plan=${encodeURIComponent(pl.id)}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ECFDF5] text-[#0D6B57] border border-[#A7F3D0] text-xs font-extrabold hover:bg-[#D1FAE5] transition"
              >
                <Receipt className="w-4 h-4" />
                Simulate Bill
              </Link>
              <Link
                href={`/?customize=${encodeURIComponent(pl.id)}`}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#C41634] text-white text-sm font-extrabold hover:bg-[#A8112B] shadow-md transition"
              >
                Customize &amp; Buy →
              </Link>
            </div>
          </div>

          {/* 4 Core KPI Tiles */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#EEF2F6]">
              <div className="text-[10px] font-bold text-[#64748B] uppercase">Claim Ratio (CSR)</div>
              <div className="font-mono text-lg font-black text-[#0D6B57] mt-1">{pl.csr}%</div>
              <div className="text-[10px] text-[#64748B]">FY 2024–25</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#EEF2F6]">
              <div className="text-[10px] font-bold text-[#64748B] uppercase flex items-center justify-center gap-1">
                <Building2 className="w-3 h-3" /> Cashless Network
              </div>
              <div className="font-mono text-lg font-black text-[#1F181B] mt-1">
                {pl.hospitals.toLocaleString("en-IN")}+
              </div>
              <div className="text-[10px] text-[#64748B]">Hospitals pan-India</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#EEF2F6]">
              <div className="text-[10px] font-bold text-[#64748B] uppercase">Room Rent Cap</div>
              <div className="text-lg font-black text-[#0D6B57] mt-1">
                {pl.roomRentCap === "none" ? "No Limit" : "Capped"}
              </div>
              <div className="text-[10px] text-[#64748B]">{pl.roomRent}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#EEF2F6]">
              <div className="text-[10px] font-bold text-[#64748B] uppercase flex items-center justify-center gap-1">
                <Clock className="w-3 h-3" /> Avg Approval
              </div>
              <div className="font-mono text-lg font-black text-[#1F181B] mt-1">
                {pl.claimTimeMin} min
              </div>
              <div className="text-[10px] text-[#64748B]">Solvency {pl.solvency}× · ICR {pl.icr}%</div>
            </div>
          </div>

          {/* Green & Red Clause Flags */}
          <div className="mt-4 flex flex-wrap gap-2">
            {pl.greenFlags.map((g) => (
              <span
                key={g}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#0D6B57] border border-[#A7F3D0] text-xs font-bold"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> {g}
              </span>
            ))}
            {pl.redFlags.map((r) => (
              <span
                key={r}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-xs font-bold"
              >
                <AlertTriangle className="w-3.5 h-3.5" /> {r}
              </span>
            ))}
          </div>

          {/* Pros & Watchouts */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0]">
              <h3 className="text-sm font-extrabold text-[#0D6B57] flex items-center gap-1.5 mb-2.5">
                <CheckCircle2 className="w-4 h-4" /> Why It Stands Out
              </h3>
              <ul className="space-y-2 text-xs text-[#1F2937] leading-relaxed">
                {pl.pros.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="text-[#059669] font-black mt-0.5">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A]">
              <h3 className="text-sm font-extrabold text-[#92400E] flex items-center gap-1.5 mb-2.5">
                <AlertTriangle className="w-4 h-4" /> Things to Check Before Buying
              </h3>
              <ul className="space-y-2 text-xs text-[#1F2937] leading-relaxed">
                {pl.cons.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="text-[#D97706] font-black mt-0.5">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Complete Policy Benefits Breakdown */}
          <div className="mt-6">
            <h3 className="text-sm font-extrabold text-[#1F181B] flex items-center gap-1.5 mb-3">
              <FileText className="w-4 h-4 text-[#C41634]" /> Detailed Benefits &amp; Policy Clauses
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {[
                ["Consumables (Non-Payables)", pl.consumablesNote],
                ["Restoration Benefit", pl.restore],
                ["Super Credit / Bonus", pl.bonus],
                ["Pre / Post Hospitalisation", `${pl.preHospDays} days Pre · ${pl.postHospDays} days Post`],
                ["Co-payment Clause", pl.coPayNote],
                ["PED Waiting Period", c.effectivePedYrs === 0 ? "0 Days* (with waiver rider)" : `${c.effectivePedYrs} years (reducible via rider)`],
                ["Modern Treatments", pl.modernTreatments],
                ["Maternity Cover", pl.maternity],
                ["AYUSH Cover", pl.ayushLimit],
                ["Annual Health Checkup", pl.healthCheckup],
                ["Day-Care Procedures", pl.dayCare],
                ["Ambulance Cover", pl.ambulance],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="p-3 rounded-xl bg-[#F8FAFC] border border-[#EEF2F6] flex flex-col gap-0.5"
                >
                  <span className="text-[10.5px] font-bold text-[#64748B] uppercase tracking-wide">
                    {k}
                  </span>
                  <span className="font-semibold text-[#1F181B]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </article>

        <p className="mt-6 text-center text-[11px] text-[#64748B] leading-relaxed">
          <b>Disclaimer:</b> AarogyaMax Capital is an independent health insurance advisory tool and is not affiliated with Aditya Birla Health Insurance. CSR, ICR, solvency &amp; hospital counts reflect FY 2024–25 IRDAI/public disclosures. Premiums shown are illustrative estimates — verify live official quotes &amp; brochures before purchasing.
        </p>
      </main>
    </div>
  );
}

export default function ViewPlansPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center text-sm font-bold text-[#64748B]">
          Loading Aditya Birla Health Insurance plan…
        </div>
      }
    >
      <ViewPlansInner />
    </Suspense>
  );
}
