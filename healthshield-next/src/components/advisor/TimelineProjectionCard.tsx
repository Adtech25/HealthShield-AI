"use client";

import React, { useMemo, useState } from "react";
import { CalendarClock, TrendingUp } from "lucide-react";
import { calcPlanPremium } from "@/lib/engine";
import { fmtCompact, fmtINR } from "@/lib/format";
import type { HealthProfile, RankedPlan, RiderId } from "@/lib/types";

interface Props {
  profile: HealthProfile;
  riders: RiderId[];
  ranked: RankedPlan[];
}

export function TimelineProjectionCard({ profile, riders, ranked }: Props) {
  const [selectedPlanId, setSelectedPlanId] = useState(ranked[0]?.plan.id || "hdfc-optima");
  const selected = ranked.find((r) => r.plan.id === selectedPlanId) || ranked[0];
  const pl = selected.plan;
  const effectivePed = selected.calc.effectivePedYrs;

  const milestones = [
    {
      label: "Day 1",
      title: "Accidental Hospitalisation",
      status: "Active immediately",
      pct: 100,
      tone: "bg-[#0F766E]",
      note: "Road accidents & trauma covered from policy start date."
    },
    {
      label: `Day ${pl.initialWaitDays}`,
      title: "Acute Illnesses (Fever, Dengue, ICU)",
      status: "After 30 days",
      pct: 94,
      tone: "bg-[#0D9488]",
      note: "Standard IRDAI initial waiting period across all fresh plans."
    },
    {
      label: pl.specificWaitYears === 0 ? "Day 31*" : `${pl.specificWaitYears} Yr${pl.specificWaitYears > 1 ? "s" : ""}`,
      title: "Specific Diseases (Hernia, Cataract, Kidney Stones)",
      status: pl.specificWaitYears === 0 ? "No extra wait*" : `${pl.specificWaitYears}-year wait`,
      pct: pl.specificWaitYears === 0 ? 92 : 66,
      tone: pl.specificWaitYears === 0 ? "bg-[#047857]" : "bg-[#D97706]",
      note: "Standard slow-developing surgical conditions list."
    },
    {
      label: effectivePed === 0 ? "Day 31*" : `${effectivePed} Yr${effectivePed > 1 ? "s" : ""}`,
      title: "Pre-Existing Diseases (BP, Diabetes, Asthma)",
      status: effectivePed <= 1 ? "Fast-tracked!" : `${effectivePed}-year wait`,
      pct: effectivePed === 0 ? 90 : effectivePed === 1 ? 80 : 50,
      tone: effectivePed <= 1 ? "bg-[#047857]" : "bg-[#B45309]",
      note: riders.includes("ped1") ? "Reduced to 1 yr via PED Wait Reduction rider." : "Reduces to 1 yr if you enable PED Wait → 1 yr add-on."
    },
    {
      label: pl.maternityIncluded && pl.maternityWaitYrs ? `${pl.maternityWaitYrs} Yrs` : "N/A",
      title: "Maternity & Newborn Delivery",
      status: pl.maternityIncluded ? `${pl.maternityWaitYrs}-yr wait (${fmtCompact(pl.maternityLimit)})` : "Not in base",
      pct: pl.maternityIncluded ? 40 : 12,
      tone: pl.maternityIncluded ? "bg-[#0369A1]" : "bg-[#CBD5E1]",
      note: pl.maternityIncluded ? "Check exact sub-limit for normal vs C-section." : "Switch to ICICI Elevate (add-on) or Star Comp if planning soon."
    }
  ];

  // 15-Year Renewal Projection (Current age -> +15 yrs across age-bands!)
  const projection = useMemo(() => {
    const startAge = Number(profile.age) || 30;
    const offsets = [0, 3, 6, 9, 12, 15];
    const standard = offsets.map((yr) => {
      const futureProf: HealthProfile = { ...profile, age: Math.min(80, startAge + yr) };
      const base = calcPlanPremium(pl, futureProf, riders).yearly;
      // Add modest 4%/yr medical inflation repricing on top of age-band jump
      return { yr, age: startAge + yr, prem: Math.round((base * Math.pow(1.04, yr)) / 100) * 100 };
    });

    // Lock-the-Clock curve (freezes entry age band until first claim — modeled conservatively)
    const lockBase = standard[0].prem;
    const locked = offsets.map((yr) => ({
      yr,
      age: startAge + yr,
      prem: Math.round((lockBase * Math.pow(1.04, yr)) / 100) * 100
    }));

    const maxP = Math.max(...standard.map((s) => s.prem), 1);
    const totalJump = standard[standard.length - 1].prem;
    const lockSavingsYr15 = Math.max(0, totalJump - locked[locked.length - 1].prem);

    return { offsets, standard, locked, maxP, totalJump, lockSavingsYr15 };
  }, [profile, riders, pl]);

  // SVG polyline geometry
  const W = 520, H = 195, pL = 56, pR = 20, pT = 20, pB = 34;
  const sx = (idx: number) => pL + (idx / (projection.offsets.length - 1)) * (W - pL - pR);
  const sy = (val: number) => H - pB - (val / (projection.maxP * 1.12)) * (H - pT - pB);

  const stdPath = projection.standard.map((pt, i) => `${i === 0 ? "M" : "L"}${sx(i).toFixed(1)},${sy(pt.prem).toFixed(1)}`).join(" ");
  const lockPath = projection.locked.map((pt, i) => `${i === 0 ? "M" : "L"}${sx(i).toFixed(1)},${sy(pt.prem).toFixed(1)}`).join(" ");

  return (
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-[#F0FDFA] border border-[#99F6E4] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
            Feature #3 · Coverage Timeline &amp; Renewal Forecast
          </div>
          <h2 className="mt-1.5 text-[16px] font-bold text-[#0F172A]">
            Waiting Period Timeline &amp; 15-Year Premium Projection
          </h2>
          <p className="text-[12px] text-[#64748B]">
            Know exactly when every condition becomes claim-eligible and how premiums step up across age slabs.
          </p>
        </div>

        <select
          value={selected.plan.id}
          onChange={(e) => setSelectedPlanId(e.target.value)}
          className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#0F172A] outline-none"
        >
          {ranked.map((r) => (
            <option key={r.plan.id} value={r.plan.id}>
              {r.plan.insurer} — {r.plan.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Left: Waiting Period Visual Timeline */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] p-4">
          <div className="flex items-center gap-2 text-[13px] font-bold text-[#0F172A] mb-3">
            <CalendarClock className="h-4 w-4 text-[#0F766E]" />
            Claim Eligibility Timeline ({pl.insurer})
          </div>
          <div className="space-y-3">
            {milestones.map((m) => (
              <div key={m.title}>
                <div className="flex items-center justify-between text-[11.5px] mb-1 gap-2">
                  <span className="font-semibold text-[#0F172A] truncate">{m.title}</span>
                  <span className="font-mono-num shrink-0 rounded bg-white border border-[#E5E7EB] px-1.5 py-0.5 text-[10px] font-bold text-[#334155]">
                    {m.label}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div className={`h-full rounded-full ${m.tone} transition-all duration-300`} style={{ width: `${m.pct}%` }} />
                </div>
                <div className="mt-0.5 text-[10.5px] text-[#64748B]">{m.status} · {m.note}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: 15-Year Age-Band Renewal Chart */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] p-4 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[#0F172A]">
              <TrendingUp className="h-4 w-4 text-[#0F766E]" />
              15-Yr Renewal Projection (Age {profile.age} → {profile.age + 15})
            </div>
            <span className="font-mono-num rounded-md bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10px] font-semibold text-[#047857]">
              Lock-the-Clock saves ~{fmtINR(projection.lockSavingsYr15)}/yr by Yr 15
            </span>
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block mt-1">
            {[0, 0.5, 1].map((t) => {
              const v = projection.maxP * t;
              const y = sy(v);
              return (
                <g key={t}>
                  <line x1={pL} y1={y} x2={W - pR} y2={y} stroke="#E5E7EB" strokeDasharray={t === 0 ? undefined : "3 3"} />
                  <text x={pL - 6} y={y + 3.5} textAnchor="end" fontSize="9.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
                    {fmtCompact(v)}
                  </text>
                </g>
              );
            })}

            <path d={stdPath} fill="none" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d={lockPath} fill="none" stroke="#0F766E" strokeWidth="2.5" strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round" />

            {projection.standard.map((pt, i) => (
              <g key={pt.yr}>
                <circle cx={sx(i)} cy={sy(pt.prem)} r="3.5" fill="#0F172A" />
                <text x={sx(i)} y={sy(pt.prem) - 7} textAnchor="middle" fontSize="9" fontWeight="600" fill="#0F172A" fontFamily="IBM Plex Mono, monospace">
                  {fmtCompact(pt.prem)}
                </text>
                <text x={sx(i)} y={H - 12} textAnchor="middle" fontSize="9.5" fill="#64748B">
                  Age {pt.age}
                </text>
              </g>
            ))}

            {projection.locked.map((pt, i) => (
              <circle key={`l-${pt.yr}`} cx={sx(i)} cy={sy(pt.prem)} r="3" fill="#0F766E" />
            ))}
          </svg>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5E7EB] text-[11px] text-[#64748B]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 bg-[#0F172A]" />Standard Renewal</span>
              <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 border-t-2 border-dashed border-[#0F766E]" />Age-Freeze (no claim)</span>
            </div>
            <span className="font-mono-num">Yr 15 est: <b>{fmtINR(projection.totalJump)}/yr</b></span>
          </div>
        </div>
      </div>
    </section>
  );
}
