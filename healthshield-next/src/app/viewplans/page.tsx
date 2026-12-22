"use client";

import React, { useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  Building2,
  Clock,
  Sparkles,
  Search,
  CheckCircle2,
  Receipt,
  SlidersHorizontal,
  HeartPulse,
  Dumbbell,
  Stethoscope,
  Shield,
  Scale,
  X,
} from "lucide-react";
import { CATALOG, DEFAULT_PROFILE, rankPlans } from "@/lib/engine";
import { fmtCover, fmtINR } from "@/lib/format";
import type { HealthProfile, RiderId } from "@/lib/types";

const COVER_OPTIONS = [5, 10, 15, 20, 25, 50, 100];
const ABHI_PLAN_ID = "abhi-activone";

interface AbhiVariant {
  id: string;
  family: string;
  shortCode: string;
  color: string;
  variants: string[];
  defaultVariant: string;
  siRange: string;
  bestFor: string;
  standout: string;
  highlights: string[];
  roomRent: string;
  reload: string;
  healthReturns: string;
  maternity: string;
  day1Chronic: boolean;
  priceMult: number;
  scoreOffset: number;
  icon: "shield-check" | "dumbbell" | "stethoscope" | "shield";
}

const ABHI_PLAN_FAMILIES: AbhiVariant[] = [
  {
    id: "abhi-activ-one",
    family: "Activ One",
    shortCode: "A1",
    color: "#C41634",
    variants: ["MAX", "MAX+", "NXT", "VYTL", "SAVR", "VIP", "VIP+"],
    defaultVariant: "MAX",
    siRange: "₹5 Lakh – ₹6 Crore",
    bestFor: "Individuals and families seeking zero-capping comprehensive cover",
    standout:
      "Up to 100% HealthReturns™, no capping on room rent or hospitalization expenses, unlimited Super Reload, and Day 1 chronic cover in VYTL.",
    highlights: [
      "Up to 100% HealthReturns™ cashback",
      "No room-rent / ICU / hospitalization capping",
      "Unlimited Super Reload of Sum Insured",
      "Claim Protect covers non-payable consumables",
      "Day 1 chronic cover available in VYTL variant",
    ],
    roomRent: "No Limit (Any Room)",
    reload: "Unlimited Super Reload",
    healthReturns: "Up to 100%",
    maternity: "Available in VIP / VIP+ / add-on",
    day1Chronic: true,
    priceMult: 1.0,
    scoreOffset: 0,
    icon: "shield-check",
  },
  {
    id: "abhi-activ-fit",
    family: "Activ Fit",
    shortCode: "AF",
    color: "#0D6B57",
    variants: ["Plus", "Preferred"],
    defaultVariant: "Plus",
    siRange: "₹5 Lakh – ₹1 Crore",
    bestFor: "Young adults (especially ages 25–35) and fitness enthusiasts",
    standout:
      "\"10-50-100\" structure: 10% upfront good-health discount, up to 50% HealthReturns™, 100% unlimited refill, plus maternity cover in Preferred.",
    highlights: [
      "10% upfront good-health discount",
      "Up to 50% HealthReturns™ rewards",
      "100% unlimited Sum Insured refill",
      "Maternity cover built into Preferred variant",
      "Binge/lifestyle rewards for active young adults",
    ],
    roomRent: "Single Private / No Cap (variant)",
    reload: "100% Unlimited Refill",
    healthReturns: "Up to 50%",
    maternity: "Included in Preferred",
    day1Chronic: false,
    priceMult: 0.86,
    scoreOffset: -2,
    icon: "dumbbell",
  },
  {
    id: "abhi-activ-health-platinum",
    family: "Activ Health Platinum",
    shortCode: "AH",
    color: "#1E3A8A",
    variants: ["Essential", "Enhanced", "Premiere"],
    defaultVariant: "Enhanced",
    siRange: "₹2 Lakh – ₹2 Crore",
    bestFor: "People managing lifestyle conditions or seeking holistic care",
    standout:
      "Dedicated Health Coach, Chronic Management Program (Day 1 cover for diabetes, hypertension, asthma, cholesterol), and dental/OPD benefits.",
    highlights: [
      "Dedicated Health Coach & wellness guidance",
      "Day 1 Chronic Mgmt (Diabetes, BP, Asthma, Cholesterol)",
      "Dental & OPD benefits included by variant",
      "Up to 100% HealthReturns™ (Enhanced/Premiere)",
      "Wide Sum Insured entry starting ₹2 Lakh",
    ],
    roomRent: "Any Room (Enhanced/Premiere)",
    reload: "Up to 100% Reload",
    healthReturns: "Up to 100%",
    maternity: "Optional / Premiere variant",
    day1Chronic: true,
    priceMult: 1.08,
    scoreOffset: -1,
    icon: "stethoscope",
  },
  {
    id: "abhi-activ-assure",
    family: "Activ Assure",
    shortCode: "AA",
    color: "#7C2D12",
    variants: ["Diamond"],
    defaultVariant: "Diamond",
    siRange: "₹2 Lakh – ₹2 Crore",
    bestFor: "Traditional family hospitalization protection",
    standout:
      "Reload of sum insured up to 150% (max ₹50 lakh) and flexible room rent categories based on budget.",
    highlights: [
      "Reload of Sum Insured up to 150% (max ₹50L)",
      "Flexible room-rent categories to suit budget",
      "Budget-friendly traditional family floater",
      "Super No-Claim Bonus (up to 50% / 100% options)",
      "Entry cover starting from ₹2 Lakh",
    ],
    roomRent: "Flexible by chosen category",
    reload: "Up to 150% (max ₹50L)",
    healthReturns: "Optional (via rider)",
    maternity: "Not included in base",
    day1Chronic: false,
    priceMult: 0.78,
    scoreOffset: -5,
    icon: "shield",
  },
];

function FamilyIcon({ type }: { type: AbhiVariant["icon"] }) {
  if (type === "dumbbell") return <Dumbbell className="w-5 h-5" />;
  if (type === "stethoscope") return <Stethoscope className="w-5 h-5" />;
  if (type === "shield") return <Shield className="w-5 h-5" />;
  return <HeartPulse className="w-5 h-5" />;
}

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
  const [query, setQuery] = useState("");
  const [familyFilter, setFamilyFilter] = useState<string>("all");
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({
    "abhi-activ-one": "MAX",
    "abhi-activ-fit": "Plus",
    "abhi-activ-health-platinum": "Enhanced",
    "abhi-activ-assure": "Diamond",
  });
  const [showCompare, setShowCompare] = useState(false);

  const profile: HealthProfile = useMemo(
    () => ({ ...initialProfile, city, coverL, age }),
    [initialProfile, city, coverL, age]
  );

  const riders: RiderId[] = useMemo(
    () => (consumables ? ["consumables"] : []),
    [consumables]
  );

  const abhiBase = useMemo(() => {
    const ranked = rankPlans(profile, riders);
    return (
      ranked.find((r) => r.plan.id === ABHI_PLAN_ID) ||
      ranked.find((r) => /aditya birla/i.test(r.plan.insurer)) ||
      ranked[0]
    );
  }, [profile, riders]);

  const filteredFamilies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ABHI_PLAN_FAMILIES.filter((f) => {
      if (familyFilter !== "all" && f.id !== familyFilter) return false;
      if (!q) return true;
      const hay = [
        f.family,
        f.variants.join(" "),
        f.siRange,
        f.bestFor,
        f.standout,
        f.highlights.join(" "),
        f.maternity,
        f.roomRent,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query, familyFilter]);

  if (!abhiBase) return null;
  const basePlan = abhiBase.plan;
  const baseYearly = abhiBase.calc.yearly;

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
              Back to Advisor
            </Link>
            <span className="hidden sm:inline text-[#4B5563] font-semibold">
              {profile.name ? `Curated for ${profile.name} · ` : ""}
              {memberLabel} · Age {age} · {city}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#0D6B57] border border-[#A7F3D0] font-mono text-[10.5px] font-bold">
              IRDAI FY 2024–25 · CSR {basePlan.csr}%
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

      <main className="max-w-[1160px] mx-auto px-4 sm:px-6 py-6 pb-16">
        {/* Heading, Search & Live Controls */}
        <div className="bg-white border border-[#E6EAF2] rounded-2xl p-5 shadow-sm mb-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF1F2] text-[#C41634] border border-[#FECDD3] text-[10.5px] font-extrabold uppercase tracking-wider mb-1.5">
                Aditya Birla Health Insurance · 4 Plan Families · 13 Variants
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1F181B] tracking-tight">
                {filteredFamilies.length} Aditya Birla Plan{filteredFamilies.length > 1 ? "s" : ""} for {city}
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                FY 2024–25 insurer benchmarks: <b>{basePlan.csr}% CSR</b> · <b>{basePlan.hospitals.toLocaleString("en-IN")}+ cashless hospitals</b> · <b>{basePlan.solvency}× solvency</b> · <b>{basePlan.icr}% ICR</b>.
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

          {/* Search Bar + Family Pills + Compare All */}
          <div className="mt-4 pt-4 border-t border-[#EEF2F6] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search plan, variant or feature (e.g. VYTL, maternity, chronic, fitness…)"
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#D8DCE5] bg-[#F8FAFC] text-xs font-semibold text-[#1F181B] outline-none focus:bg-white focus:border-[#C41634]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#64748B]">
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </span>
              <button
                type="button"
                onClick={() => setFamilyFilter("all")}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                  familyFilter === "all"
                    ? "bg-[#C41634] text-white border-[#C41634]"
                    : "bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:border-[#C41634]"
                }`}
              >
                All 4 Families
              </button>
              {ABHI_PLAN_FAMILIES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFamilyFilter(f.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                    familyFilter === f.id
                      ? "bg-[#C41634] text-white border-[#C41634]"
                      : "bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:border-[#C41634]"
                  }`}
                >
                  {f.family}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowCompare(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0F172A] text-white text-xs font-bold hover:bg-[#1E293B] transition"
              >
                <Scale className="w-3.5 h-3.5" />
                Compare All 4
              </button>
            </div>
          </div>
        </div>

        {/* Plan Family Cards Grid */}
        {filteredFamilies.length === 0 ? (
          <div className="bg-white border border-[#E6EAF2] rounded-2xl p-10 text-center">
            <p className="text-sm font-bold text-[#475569]">
              No Aditya Birla plan matched &ldquo;{query}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFamilyFilter("all");
              }}
              className="mt-3 px-4 py-2 rounded-lg bg-[#C41634] text-white text-xs font-bold"
            >
              Show all 4 plan families
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredFamilies.map((f, idx) => {
              const estYearly = Math.round((baseYearly * f.priceMult) / 100) * 100;
              const estMonthly = Math.round(estYearly / 12);
              const score = Math.min(99, Math.max(60, abhiBase.score + f.scoreOffset));
              const activeVar = selectedVariants[f.id] || f.defaultVariant;

              return (
                <article
                  key={f.id}
                  className={`bg-white rounded-2xl p-5 border shadow-sm hover:shadow-md transition flex flex-col justify-between ${
                    idx === 0 && familyFilter === "all" && !query
                      ? "border-[#C41634] ring-1 ring-[#C41634]/20"
                      : "border-[#E6EAF2]"
                  }`}
                >
                  <div>
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="w-12 h-12 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm"
                          style={{ background: f.color }}
                        >
                          <FamilyIcon type={f.icon} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-bold text-[#64748B]">
                              Aditya Birla Health
                            </span>
                            {f.id === "abhi-activ-one" && (
                              <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#0D6B57] border border-[#A7F3D0] text-[10px] font-extrabold">
                                Flagship · Best Match
                              </span>
                            )}
                            {f.day1Chronic && (
                              <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] text-[10px] font-bold">
                                Day-1 Chronic Option
                              </span>
                            )}
                          </div>
                          <h2 className="text-lg font-black text-[#1F181B] mt-0.5">
                            {f.family} <span className="text-[#C41634]">{activeVar}</span>
                          </h2>
                          <p className="text-[11.5px] font-semibold text-[#64748B] mt-0.5">
                            Sum Insured: <b className="text-[#1F181B]">{f.siRange}</b>
                          </p>
                        </div>
                      </div>

                      <div className="text-center px-2.5 py-1.5 rounded-xl bg-[#FFF6F7] border border-[#F2CED5] shrink-0">
                        <div className="font-mono text-sm font-black text-[#C41634]">{score}</div>
                        <div className="text-[9px] font-bold text-[#9A1128] uppercase">Score</div>
                      </div>
                    </div>

                    {/* Interactive Variant Selector Pills */}
                    <div className="mt-3.5">
                      <div className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider mb-1.5">
                        Key Variants ({f.variants.length}):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {f.variants.map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() =>
                              setSelectedVariants((prev) => ({ ...prev, [f.id]: v }))
                            }
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                              activeVar === v
                                ? "text-white border-transparent shadow-sm"
                                : "bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:border-[#C41634]"
                            }`}
                            style={activeVar === v ? { background: f.color } : undefined}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Price Strip */}
                    <div className="mt-3.5 p-3 rounded-xl bg-[#F8FAFC] border border-[#EEF2F6] flex items-center justify-between gap-3">
                      <div>
                        <div className="font-mono text-lg font-black text-[#1F181B]">
                          {fmtINR(estYearly)}
                          <span className="text-xs font-semibold text-[#64748B]"> / yr*</span>
                        </div>
                        <div className="text-[11px] font-semibold text-[#64748B]">
                          {fmtINR(estMonthly)} / mo · {fmtCover(coverL)} Cover · {memberLabel}
                        </div>
                      </div>
                      <div className="text-right text-[11px]">
                        <div className="font-bold text-[#0D6B57]">CSR {basePlan.csr}%</div>
                        <div className="text-[#64748B] font-semibold">
                          Just ₹{Math.round(estYearly / 365).toLocaleString("en-IN")}/day
                        </div>
                      </div>
                    </div>

                    {/* Best For & Standout */}
                    <p className="mt-3 text-xs text-[#334155] leading-relaxed">
                      <b>Best suited for:</b> {f.bestFor}
                    </p>
                    <p className="mt-1.5 text-xs text-[#475569] leading-relaxed bg-[#FAFBFD] border border-[#EEF2F6] rounded-lg p-2.5">
                      {f.standout}
                    </p>

                    {/* Key Specs */}
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded-lg bg-[#F9FAFB] border border-[#EEF2F6]">
                        <span className="text-[#64748B] font-bold block text-[9.5px] uppercase">
                          Room Rent
                        </span>
                        <span className="font-bold text-[#1F181B]">{f.roomRent}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-[#F9FAFB] border border-[#EEF2F6]">
                        <span className="text-[#64748B] font-bold block text-[9.5px] uppercase">
                          Reload / Refill
                        </span>
                        <span className="font-bold text-[#0D6B57]">{f.reload}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-[#F9FAFB] border border-[#EEF2F6]">
                        <span className="text-[#64748B] font-bold block text-[9.5px] uppercase">
                          HealthReturns™
                        </span>
                        <span className="font-bold text-[#1F181B]">{f.healthReturns}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-[#F9FAFB] border border-[#EEF2F6]">
                        <span className="text-[#64748B] font-bold block text-[9.5px] uppercase">
                          Maternity
                        </span>
                        <span className="font-bold text-[#1F181B]">{f.maternity}</span>
                      </div>
                    </div>

                    {/* Highlights */}
                    <ul className="mt-3 space-y-1 text-[11.5px] text-[#334155]">
                      {f.highlights.slice(0, 3).map((h) => (
                        <li key={h} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3.5 border-t border-[#EEF2F6] flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-3 text-[10.5px] font-bold text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3 h-3" /> {basePlan.hospitals.toLocaleString("en-IN")}+ Hosp
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {basePlan.claimTimeMin}m avg
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/?view=dashboard&step=simulator&plan=${ABHI_PLAN_ID}`}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#ECFDF5] text-[#0D6B57] border border-[#A7F3D0] text-xs font-bold hover:bg-[#D1FAE5] transition"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        Bill Sim
                      </Link>
                      <Link
                        href={`/?customize=${ABHI_PLAN_ID}`}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#C41634] text-white text-xs font-extrabold hover:bg-[#A8112B] shadow-sm transition"
                      >
                        Customize {activeVar} →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Quick Matrix Summary Table */}
        <section className="mt-6 bg-white border border-[#E6EAF2] rounded-2xl p-5 shadow-sm overflow-x-auto">
          <h2 className="text-base font-extrabold text-[#1F181B] flex items-center gap-2 mb-3">
            <ShieldCheck className="w-4 h-4 text-[#C41634]" />
            Aditya Birla Plan Family Comparison Matrix
          </h2>
          <table className="w-full text-xs border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b-2 border-[#E2E8F0] text-left text-[#475569]">
                <th className="py-2.5 pr-4 font-extrabold">Plan Family</th>
                <th className="py-2.5 px-3 font-extrabold">Key Variants</th>
                <th className="py-2.5 px-3 font-extrabold">Sum Insured Range</th>
                <th className="py-2.5 px-3 font-extrabold">Best Suited For</th>
                <th className="py-2.5 pl-3 font-extrabold">Standout Features</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {ABHI_PLAN_FAMILIES.map((f) => (
                <tr key={f.id} className="hover:bg-[#FAFBFD]">
                  <td className="py-3 pr-4 font-extrabold text-[#C41634] whitespace-nowrap">
                    {f.family}
                  </td>
                  <td className="py-3 px-3 font-semibold text-[#1F181B]">
                    {f.variants.join(", ")}
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-[#1F181B] whitespace-nowrap">
                    {f.siRange}
                  </td>
                  <td className="py-3 px-3 text-[#334155]">{f.bestFor}</td>
                  <td className="py-3 pl-3 text-[#475569]">{f.standout}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <p className="mt-6 text-center text-[11px] text-[#64748B] leading-relaxed">
          <b>Disclaimer:</b> AarogyaMax Capital is an independent health insurance advisory tool and is not affiliated with Aditya Birla Health Insurance. Company ratios ({basePlan.csr}% CSR, {basePlan.icr}% ICR, {basePlan.solvency}× solvency, {basePlan.hospitals.toLocaleString("en-IN")}+ hospitals) reflect FY 2024–25 IRDAI/public disclosures. Variant-level premiums are illustrative prototype estimates — verify official brochures &amp; live quotes before purchasing.
        </p>
      </main>

      {/* Side-by-side Compare Modal */}
      {showCompare && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCompare(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-[960px] w-full max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="px-5 py-4 border-b border-[#EEF2F6] flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-base font-extrabold text-[#1F181B]">
                Compare All 4 Aditya Birla Plan Families ({fmtCover(coverL)})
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
              <table className="w-full text-xs border-collapse min-w-[660px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-left">
                    <th className="py-2.5 pr-4 text-[#64748B] font-bold">Feature</th>
                    {ABHI_PLAN_FAMILIES.map((f) => (
                      <th key={f.id} className="py-2.5 px-3 font-extrabold text-[#1F181B]">
                        {f.family}
                        <div className="text-[10.5px] font-semibold text-[#C41634]">
                          {selectedVariants[f.id] || f.defaultVariant}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {[
                    ["Variants", (f: AbhiVariant) => f.variants.join(", ")],
                    ["Sum Insured", (f: AbhiVariant) => f.siRange],
                    [
                      "Est. Premium / yr*",
                      (f: AbhiVariant) => fmtINR(Math.round((baseYearly * f.priceMult) / 100) * 100),
                    ],
                    ["Room Rent", (f: AbhiVariant) => f.roomRent],
                    ["Reload / Refill", (f: AbhiVariant) => f.reload],
                    ["HealthReturns™", (f: AbhiVariant) => f.healthReturns],
                    ["Maternity", (f: AbhiVariant) => f.maternity],
                    ["Day-1 Chronic", (f: AbhiVariant) => (f.day1Chronic ? "Available ✓" : "Standard Wait")],
                  ].map(([label, getter]) => (
                    <tr key={label as string}>
                      <td className="py-2.5 pr-4 font-bold text-[#475569]">{label as string}</td>
                      {ABHI_PLAN_FAMILIES.map((f) => (
                        <td key={f.id} className="py-2.5 px-3 font-semibold text-[#1F181B]">
                          {(getter as (x: AbhiVariant) => string)(f)}
                        </td>
                      ))}
                    </tr>
                  ))}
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
          Loading Aditya Birla Health Insurance plans…
        </div>
      }
    >
      <ViewPlansInner />
    </Suspense>
  );
}
