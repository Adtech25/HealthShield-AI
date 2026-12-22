"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Users } from "lucide-react";
import { calcPlanPremium } from "@/lib/engine";
import { fmtCompact, fmtCover, fmtINR } from "@/lib/format";
import type { HealthProfile, RankedPlan, RiderId } from "@/lib/types";

interface Props {
  profile: HealthProfile;
  riders: RiderId[];
  topPlan: RankedPlan;
}

export function ParentsSplitOptimizer({ profile, riders, topPlan }: Props) {
  const [simParents, setSimParents] = useState(profile.parents > 0 ? profile.parents : 2);
  const [simParentAge, setSimParentAge] = useState(profile.parentAge || 62);
  const [parentCoverL, setParentCoverL] = useState(10);
  const [slabPct, setSlabPct] = useState(30);

  const calc = useMemo(() => {
    const plan = topPlan.plan;
    const membersWithoutParents: HealthProfile = { ...profile, parents: 0 };
    const youngOnly = calcPlanPremium(plan, membersWithoutParents, riders).yearly;

    // Separate senior policy priced only for parents
    const seniorOnlyProfile: HealthProfile = {
      ...profile,
      adults: simParents,
      kids: 0,
      parents: 0,
      age: simParentAge,
      coverL: parentCoverL
    };
    const seniorOnly = calcPlanPremium(plan, seniorOnlyProfile, riders).yearly;
    const splitGross = youngOnly + seniorOnly;

    // Combined floater penalty: insurers reprice the ENTIRE floater at eldest parent's age!
    const combinedProfile: HealthProfile = {
      ...profile,
      adults: 2,
      kids: profile.kids,
      parents: 0,
      age: simParentAge,
      coverL: Math.max(profile.coverL, parentCoverL)
    };
    const combinedBase = calcPlanPremium(plan, combinedProfile, riders).yearly;
    const combinedGross = Math.round((combinedBase * (simParents === 2 ? 1.56 : 1.32)) / 100) * 100;

    // Section 80D Old Regime savings (separate caps: Self 25k/50k + Parents 25k/50k)
    const selfCap = profile.age >= 60 ? 50000 : 25000;
    const parCap = simParentAge >= 60 ? 50000 : 25000;
    const effRate = (slabPct / 100) * 1.04;

    const combined80DSave = Math.round(Math.min(selfCap, combinedGross) * effRate);
    const split80DSave = Math.round((Math.min(selfCap, youngOnly) + Math.min(parCap, seniorOnly)) * effRate);

    const combinedNet = Math.max(0, combinedGross - combined80DSave);
    const splitNet = Math.max(0, splitGross - split80DSave);
    const annualSaving = Math.max(0, combinedNet - splitNet);
    const extraTaxSaved = Math.max(0, split80DSave - combined80DSave);

    // 5-year projection with 9% medical age-band creep
    const combined5Yr = Math.round(combinedNet * (1 + 1.09 + 1.09 ** 2 + 1.09 ** 3 + 1.09 ** 4));
    const split5Yr = Math.round(splitNet * (1 + 1.07 + 1.07 ** 2 + 1.07 ** 3 + 1.07 ** 4));
    const fiveYrSaving = Math.max(0, combined5Yr - split5Yr);

    return {
      youngOnly,
      seniorOnly,
      combinedGross,
      splitGross,
      combined80DSave,
      split80DSave,
      combinedNet,
      splitNet,
      annualSaving,
      extraTaxSaved,
      combined5Yr,
      split5Yr,
      fiveYrSaving
    };
  }, [profile, riders, topPlan.plan, simParents, simParentAge, parentCoverL, slabPct]);

  const maxBar = Math.max(calc.combined5Yr, calc.split5Yr, 1);

  return (
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-[#F0FDFA] border border-[#99F6E4] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
            Feature #2 · Family Strategy Optimizer
          </div>
          <h2 className="mt-1.5 text-[16px] font-bold text-[#0F172A] flex items-center gap-2">
            <Users className="h-4 w-4 text-[#0F766E]" />
            Combined Floater vs Separate Senior Parents Policy
          </h2>
          <p className="text-[12px] text-[#64748B]">
            Bundling parents reprices your entire floater at the eldest member&apos;s age. Modeled on <b>{topPlan.plan.insurer} {topPlan.plan.name}</b>.
          </p>
        </div>

        <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-right">
          <div className="text-[9.5px] font-semibold uppercase tracking-wider text-[#065F46]">5-Yr Net Saving (Split)</div>
          <div className="font-mono-num text-[17px] font-bold text-[#047857]">{fmtINR(calc.fiveYrSaving)}</div>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-[11.5px]">
        <label className="flex flex-col gap-1">
          <span className="font-semibold text-[#64748B]">Parents Covered</span>
          <select
            value={simParents}
            onChange={(e) => setSimParents(Number(e.target.value))}
            className="rounded-md border border-[#D1D5DB] bg-white px-2 py-1.5 font-semibold text-[#0F172A]"
          >
            <option value={1}>1 Senior Parent</option>
            <option value={2}>2 Senior Parents</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="flex justify-between font-semibold text-[#64748B]">
            <span>Eldest Parent</span>
            <b className="font-mono-num text-[#0F172A]">{simParentAge} yrs</b>
          </span>
          <input
            type="range"
            min={50}
            max={78}
            value={simParentAge}
            onChange={(e) => setSimParentAge(Number(e.target.value))}
            className="accent-[#0F766E] mt-1.5"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-semibold text-[#64748B]">Parents Cover SI</span>
          <select
            value={parentCoverL}
            onChange={(e) => setParentCoverL(Number(e.target.value))}
            className="rounded-md border border-[#D1D5DB] bg-white px-2 py-1.5 font-semibold text-[#0F172A]"
          >
            <option value={5}>₹5 Lakh</option>
            <option value={10}>₹10 Lakh</option>
            <option value={15}>₹15 Lakh</option>
            <option value={20}>₹20 Lakh</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-semibold text-[#64748B]">Tax Slab (80D Old)</span>
          <select
            value={slabPct}
            onChange={(e) => setSlabPct(Number(e.target.value))}
            className="rounded-md border border-[#D1D5DB] bg-white px-2 py-1.5 font-semibold text-[#0F172A]"
          >
            <option value={0}>0% / New Regime</option>
            <option value={20}>20% Slab</option>
            <option value={30}>30% Slab</option>
          </select>
        </label>
      </div>

      {/* Side-by-Side Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2]/60 p-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#BE123C]">
            <span>Option A · Combined Single Floater</span>
            <span>Not Optimal</span>
          </div>
          <div className="font-mono-num mt-2 text-[22px] font-bold text-[#0F172A]">
            {fmtINR(calc.combinedNet)}<span className="text-[12px] font-medium text-[#64748B]"> / yr net</span>
          </div>
          <div className="mt-2 space-y-1 text-[11.5px] text-[#475569] font-mono-num">
            <div className="flex justify-between"><span>Gross Premium (priced at {simParentAge}y)</span><b>{fmtINR(calc.combinedGross)}</b></div>
            <div className="flex justify-between"><span>Sec 80D Tax Saved (single cap)</span><b className="text-[#047857]">-{fmtINR(calc.combined80DSave)}</b></div>
            <div className="flex justify-between border-t border-[#FECDD3] pt-1 font-semibold text-[#BE123C]">
              <span>5-Year Total Net Outflow</span><span>{fmtINR(calc.combined5Yr)}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#0F766E]/60 bg-[#F0FDFA]/70 p-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
            <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Option B · Split Policy (Recommended)</span>
            <span>Best Value</span>
          </div>
          <div className="font-mono-num mt-2 text-[22px] font-bold text-[#0F172A]">
            {fmtINR(calc.splitNet)}<span className="text-[12px] font-medium text-[#64748B]"> / yr net</span>
          </div>
          <div className="mt-2 space-y-1 text-[11.5px] text-[#334155] font-mono-num">
            <div className="flex justify-between"><span>Your Family ({fmtCover(profile.coverL)}, {profile.age}y)</span><b>{fmtINR(calc.youngOnly)}</b></div>
            <div className="flex justify-between"><span>Parents ({fmtCover(parentCoverL)}, {simParentAge}y)</span><b>{fmtINR(calc.seniorOnly)}</b></div>
            <div className="flex justify-between"><span>Sec 80D Tax Saved (dual caps!)</span><b className="text-[#047857]">-{fmtINR(calc.split80DSave)}</b></div>
            <div className="flex justify-between border-t border-[#99F6E4] pt-1 font-semibold text-[#047857]">
              <span>5-Year Total Net Outflow</span><span>{fmtINR(calc.split5Yr)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Horizontal 5-Year Comparison Bars */}
      <div className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] p-3.5 space-y-2.5 text-[11.5px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-[#0F172A]">5-Year Cumulative Net Cost Comparison</span>
          <span className="text-[#047857] font-semibold">
            Save {fmtINR(calc.annualSaving)}/yr (incl. {fmtINR(calc.extraTaxSaved)} extra 80D tax!)
          </span>
        </div>

        <div className="grid grid-cols-[120px_1fr_80px] items-center gap-3">
          <span className="font-medium text-[#64748B]">Combined Floater</span>
          <div className="h-4 rounded-md bg-[#E2E8F0] overflow-hidden">
            <div className="h-full rounded-md bg-[#BE123C]/85 transition-all duration-300" style={{ width: `${(calc.combined5Yr / maxBar) * 100}%` }} />
          </div>
          <span className="font-mono-num text-right font-bold text-[#0F172A]">{fmtCompact(calc.combined5Yr)}</span>
        </div>

        <div className="grid grid-cols-[120px_1fr_80px] items-center gap-3">
          <span className="font-semibold text-[#0F766E]">Split Policy</span>
          <div className="h-4 rounded-md bg-[#E2E8F0] overflow-hidden">
            <div className="h-full rounded-md bg-[#0F766E] transition-all duration-300" style={{ width: `${(calc.split5Yr / maxBar) * 100}%` }} />
          </div>
          <span className="font-mono-num text-right font-bold text-[#047857]">{fmtCompact(calc.split5Yr)}</span>
        </div>
      </div>
    </section>
  );
}
