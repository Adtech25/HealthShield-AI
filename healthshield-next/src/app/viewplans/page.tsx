"use client";

import React, { useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ShieldCheck,
  AlertTriangle,
  Building2,
  Clock,
  SlidersHorizontal,
  X,
  Sparkles,
  Scale,
} from "lucide-react";
import { CATALOG, DEFAULT_PROFILE, rankPlans } from "@/lib/engine";
import { fmtCover, fmtINR } from "@/lib/format";
import type { HealthProfile, RankedPlan, RiderId } from "@/lib/types";

type FilterChip = "all" | "zero_trap" | "no_room" | "fast_ped" | "senior";
type SortKey = "score" | "cost" | "csr" | "hosp";

const COVER_OPTIONS = [5, 10, 15, 20, 25, 50, 100];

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
  const [consumables, setConsumables] = useState(true);
  const [filter, setFilter] = useState<FilterChip>("all");
  const [sortBy, setSortBy] = useState<SortKey>("score");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  const profile: HealthProfile = useMemo(
    () => ({ ...initialProfile, city, coverL }),
    [initialProfile, city, coverL]
  );

  const riders: RiderId[] = useMemo(
    () => (consumables ? ["consumables"] : []),
    [consumables]
  );

  const ranked = useMemo(() => rankPlans(profile, riders), [profile, riders]);

  const filtered = useMemo(() => {
    let list = [...ranked];
    if (filter === "zero_trap") list = list.filter((i) => i.trapsCount === 0);
    if (filter === "no_room") list = list.filter((i) => i.plan.roomRentCap === "none");
    if (filter === "fast_ped") list = list.filter((i) => i.calc.effectivePedYrs <= 2);
    if (filter === "senior") {
      list = list.filter((i) => i.plan.seniorScore >= 85 && i.plan.coPayPct === 0);
    }

    if (sortBy === "cost") list.sort((a, b) => a.calc.yearly - b.calc.yearly);
    else if (sortBy === "csr") list.sort((a, b) => b.plan.csr - a.plan.csr);
    else if (sortBy === "hosp") list.sort((a, b) => b.plan.hospitals - a.plan.hospitals);
    else list.sort((a, b) => b.score - a.score);

    return list;
  }, [ranked, filter, sortBy]);

  const comparedItems: RankedPlan[] = useMemo(
    () => compareIds.map((id) => ranked.find((r) => r.plan.id === id)).filter(Boolean) as RankedPlan[],
    [compareIds, ranked]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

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

        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 flex-wrap text-xs">
          <div className="flex items-center gap-3">
            <Link
              href="/?view=dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5CFD6] text-[#97144D] font-bold hover:bg-[#FDF2F4] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Advisor Dashboard
            </Link>
            <span className="hidden sm:inline text-[#4B5563] font-semibold">
              {profile.name ? `Curated for ${profile.name} · ` : ""}
              {memberLabel} · Age {profile.age} · {city}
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

      <main className="max-w-[1160px] mx-auto px-4 sm:px-6 py-6 pb-28">
        {/* Page Heading + Profile Controls */}
        <div className="bg-white border border-[#E6EAF2] rounded-2xl p-5 shadow-sm mb-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1F181B] tracking-tight">
                {filtered.length} Best Health Insurance Plans for {city}
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                Ranked live by FY 2024–25 Claim Settlement Ratio, zero-trap clauses, hospital network &amp; cost.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-9 rounded-lg border border-[#D8DCE5] bg-[#F8FAFC] px-3 text-xs font-bold text-[#1F181B] outline-none focus:border-[#C41634]"
                aria-label="City"
              >
                {CATALOG.cities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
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
              <button
                type="button"
                onClick={() => setConsumables((v) => !v)}
                className={`h-9 px-3 rounded-lg text-xs font-bold border transition ${
                  consumables
                    ? "bg-[#FFF1F2] border-[#C41634] text-[#9A1128]"
                    : "bg-white border-[#D8DCE5] text-[#475569]"
                }`}
              >
                {consumables ? "✓ Consumables On" : "+ Consumables"}
              </button>
            </div>
          </div>

          {/* Filter Chips & Sort */}
          <div className="mt-4 pt-4 border-t border-[#EEF2F6] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#64748B] mr-1">
                <SlidersHorizontal className="w-3.5 h-3.5" /> Filter:
              </span>
              {(
                [
                  ["all", "All 10 Plans"],
                  ["zero_trap", "Zero Traps"],
                  ["no_room", "No Room Cap"],
                  ["fast_ped", "Fast PED (≤2 yr)"],
                  ["senior", "Senior Friendly"],
                ] as [FilterChip, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                    filter === id
                      ? "bg-[#C41634] text-white border-[#C41634] shadow-sm"
                      : "bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:border-[#C41634]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-8 rounded-lg border border-[#D8DCE5] bg-white px-2.5 text-xs font-bold text-[#1F181B] outline-none focus:border-[#C41634]"
              aria-label="Sort plans"
            >
              <option value="score">Sort: Best Match Score</option>
              <option value="cost">Sort: Lowest Premium</option>
              <option value="csr">Sort: Highest CSR %</option>
              <option value="hosp">Sort: Most Hospitals</option>
            </select>
          </div>
        </div>

        {/* Plans List */}
        {filtered.length === 0 ? (
          <div className="bg-white border border-[#E6EAF2] rounded-2xl p-10 text-center">
            <p className="text-sm font-bold text-[#475569]">No plans match this filter.</p>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="mt-3 px-4 py-2 rounded-lg bg-[#C41634] text-white text-xs font-bold"
            >
              Show all 10 plans
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((item, idx) => {
              const pl = item.plan;
              const isCompared = compareIds.includes(pl.id);
              const isTop = idx === 0 && filter === "all" && sortBy === "score";
              const roomBad = pl.roomRentCap !== "none";

              return (
                <article
                  key={pl.id}
                  className={`bg-white rounded-2xl p-5 border transition shadow-sm hover:shadow-md flex flex-col justify-between ${
                    isTop
                      ? "border-[#C41634] ring-1 ring-[#C41634]/20"
                      : "border-[#E6EAF2]"
                  }`}
                >
                  <div>
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="w-11 h-11 rounded-xl text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-sm"
                          style={{ background: pl.color }}
                        >
                          {pl.short}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-[#64748B]">{pl.insurer}</span>
                            {isTop ? (
                              <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#0D6B57] border border-[#A7F3D0] text-[10px] font-extrabold">
                                #1 Best Match
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-[10px] font-bold">
                                #{idx + 1}
                              </span>
                            )}
                          </div>
                          <h2 className="text-base font-extrabold text-[#1F181B] leading-snug mt-0.5">
                            {pl.name}
                          </h2>
                          <p className="text-[11.5px] text-[#64748B] mt-0.5 line-clamp-1">
                            {pl.tagline}
                          </p>
                        </div>
                      </div>
                      <div className="text-center px-2.5 py-1.5 rounded-xl bg-[#FFF6F7] border border-[#F2CED5] shrink-0">
                        <div className="font-mono text-sm font-black text-[#C41634]">
                          {item.score}
                        </div>
                        <div className="text-[9px] font-bold text-[#9A1128] uppercase">
                          Score
                        </div>
                      </div>
                    </div>

                    {/* Price Row */}
                    <div className="mt-4 p-3 rounded-xl bg-[#F8FAFC] border border-[#EEF2F6] flex items-center justify-between gap-3">
                      <div>
                        <div className="font-mono text-lg font-black text-[#1F181B]">
                          {fmtINR(item.calc.yearly)}
                          <span className="text-xs font-semibold text-[#64748B]"> / yr*</span>
                        </div>
                        <div className="text-[11px] font-semibold text-[#64748B]">
                          {fmtINR(item.calc.monthly)} / month · {fmtCover(coverL)} Cover
                          {pl.bonusDay1Mult > 1 ? ` (${fmtCover(coverL * pl.bonusDay1Mult)} Day-1)` : ""}
                        </div>
                      </div>
                      <div className="text-right text-[11px]">
                        <div className="font-bold text-[#0D6B57]">
                          PED:{" "}
                          {item.calc.effectivePedYrs === 0
                            ? "0 Days*"
                            : `${item.calc.effectivePedYrs} yr`}
                        </div>
                        <div className="text-[#64748B] font-semibold">
                          {item.calc.hasActiveConsumables ? "Consumables ✓" : "Consumables OOP"}
                        </div>
                      </div>
                    </div>

                    {/* 4 KPI Tiles */}
                    <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                      <div className="p-2 rounded-lg bg-[#F9FAFB] border border-[#EEF2F6]">
                        <div className="text-[9.5px] font-bold text-[#64748B] uppercase">CSR</div>
                        <div className="font-mono text-xs font-extrabold text-[#0D6B57] mt-0.5">
                          {pl.csr}%
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-[#F9FAFB] border border-[#EEF2F6]">
                        <div className="text-[9.5px] font-bold text-[#64748B] uppercase flex items-center justify-center gap-0.5">
                          <Building2 className="w-2.5 h-2.5" /> Hosp
                        </div>
                        <div className="font-mono text-xs font-extrabold text-[#1F181B] mt-0.5">
                          {(pl.hospitals / 1000).toFixed(1)}k+
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-[#F9FAFB] border border-[#EEF2F6]">
                        <div className="text-[9.5px] font-bold text-[#64748B] uppercase">Room</div>
                        <div
                          className={`text-[11px] font-extrabold mt-0.5 ${
                            roomBad ? "text-[#C83328]" : "text-[#0D6B57]"
                          }`}
                        >
                          {roomBad ? "AC Cap" : "Any Room"}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-[#F9FAFB] border border-[#EEF2F6]">
                        <div className="text-[9.5px] font-bold text-[#64748B] uppercase flex items-center justify-center gap-0.5">
                          <Clock className="w-2.5 h-2.5" /> Claim
                        </div>
                        <div className="font-mono text-xs font-extrabold text-[#1F181B] mt-0.5">
                          {pl.claimTimeMin}m
                        </div>
                      </div>
                    </div>

                    {/* Flags */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pl.greenFlags.slice(0, 3).map((g) => (
                        <span
                          key={g}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#0D6B57] text-[10.5px] font-bold"
                        >
                          <ShieldCheck className="w-3 h-3" /> {g}
                        </span>
                      ))}
                      {pl.redFlags.slice(0, 2).map((r) => (
                        <span
                          key={r}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C] text-[10.5px] font-bold"
                        >
                          <AlertTriangle className="w-3 h-3" /> {r}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3.5 border-t border-[#EEF2F6] flex items-center justify-between gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => toggleCompare(pl.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition ${
                        isCompared
                          ? "bg-[#0F172A] text-white border-[#0F172A]"
                          : "bg-white text-[#334155] border-[#D8DCE5] hover:border-[#0F172A]"
                      }`}
                    >
                      {isCompared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
                      {isCompared ? "Added" : "Compare"}
                    </button>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/?view=dashboard&step=simulator&plan=${encodeURIComponent(pl.id)}`}
                        className="px-3 py-2 rounded-lg bg-[#ECFDF5] text-[#0D6B57] border border-[#A7F3D0] text-xs font-bold hover:bg-[#D1FAE5] transition"
                      >
                        Bill Sim
                      </Link>
                      <Link
                        href={`/?customize=${encodeURIComponent(pl.id)}`}
                        className="px-4 py-2 rounded-lg bg-[#C41634] text-white text-xs font-extrabold hover:bg-[#A8112B] shadow-sm transition"
                      >
                        Customize &amp; Buy
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <p className="mt-6 text-center text-[11px] text-[#64748B]">
          CSR, ICR, solvency &amp; hospital counts reflect FY 2024–25 IRDAI/public disclosure benchmarks. Base premiums are illustrative estimates — verify live insurer quotes before purchase.
        </p>
      </main>

      {/* Compare Bar (only visible when plans are selected) */}
      {comparedItems.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-[#0F172A] text-white px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 max-w-[95vw]">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Scale className="w-4 h-4 text-[#FBBF24]" />
            {comparedItems.length}/3 Selected:
          </div>
          <div className="hidden sm:flex items-center gap-1.5">
            {comparedItems.map((i) => (
              <span
                key={i.plan.id}
                className="px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-bold"
              >
                {i.plan.insurer.split(" ")[0]}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowCompare(true)}
            className="px-3.5 py-1.5 rounded-lg bg-[#C41634] hover:bg-[#E11D48] text-xs font-extrabold transition"
          >
            Compare Now
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className="p-1 text-white/70 hover:text-white"
            aria-label="Clear compare"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Side-by-side Compare Modal */}
      {showCompare && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCompare(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-[920px] w-full max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="px-5 py-4 border-b border-[#EEF2F6] flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-base font-extrabold text-[#1F181B]">
                Side-by-Side Plan Comparison ({fmtCover(coverL)})
              </h2>
              <button
                type="button"
                onClick={() => setShowCompare(false)}
                className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center text-[#475569] hover:bg-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-x-auto">
              <table className="w-full text-xs border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-left">
                    <th className="py-2.5 pr-4 text-[#64748B] font-bold">Feature</th>
                    {comparedItems.map((i) => (
                      <th key={i.plan.id} className="py-2.5 px-3 font-extrabold text-[#1F181B]">
                        {i.plan.insurer}
                        <div className="text-[11px] font-semibold text-[#64748B]">
                          {i.plan.name}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {[
                    ["Match Score", (i: RankedPlan) => `${i.score}/100`],
                    ["Annual Premium*", (i: RankedPlan) => fmtINR(i.calc.yearly)],
                    ["Claim Ratio (CSR)", (i: RankedPlan) => `${i.plan.csr}%`],
                    ["Cashless Hospitals", (i: RankedPlan) => `${i.plan.hospitals.toLocaleString("en-IN")}+`],
                    ["Room Rent Cap", (i: RankedPlan) => i.plan.roomRent],
                    ["Consumables", (i: RankedPlan) => (i.calc.hasActiveConsumables ? "Covered ✓" : "Out-of-Pocket")],
                    ["Co-pay", (i: RankedPlan) => (i.plan.coPayPct === 0 ? "0% (Nil)" : `${i.plan.coPayPct}%`)],
                    ["PED Wait", (i: RankedPlan) => (i.calc.effectivePedYrs === 0 ? "0 Days*" : `${i.calc.effectivePedYrs} yr`)],
                    ["Restore", (i: RankedPlan) => i.plan.restore],
                    ["Post-Hosp", (i: RankedPlan) => `${i.plan.postHospDays} days`],
                  ].map(([label, getter]) => (
                    <tr key={label as string}>
                      <td className="py-2.5 pr-4 font-bold text-[#475569]">{label as string}</td>
                      {comparedItems.map((i) => (
                        <td key={i.plan.id} className="py-2.5 px-3 font-semibold text-[#1F181B]">
                          {(getter as (x: RankedPlan) => string)(i)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td className="py-3 pr-4" />
                    {comparedItems.map((i) => (
                      <td key={i.plan.id} className="py-3 px-3">
                        <Link
                          href={`/?customize=${encodeURIComponent(i.plan.id)}`}
                          className="inline-block px-3 py-1.5 rounded-lg bg-[#C41634] text-white font-bold hover:bg-[#A8112B]"
                        >
                          Customize →
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ViewPlansPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center text-sm font-bold text-[#64748B]">
          Loading ranked health plans…
        </div>
      }
    >
      <ViewPlansInner />
    </Suspense>
  );
}
