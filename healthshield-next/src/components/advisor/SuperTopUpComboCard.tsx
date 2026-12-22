"use client";

import React, { useMemo, useState } from "react";
import { Layers, Sparkles } from "lucide-react";
import { calcPlanPremium } from "@/lib/engine";
import { fmtCover, fmtINR } from "@/lib/format";
import type { HealthProfile, RankedPlan, RiderId } from "@/lib/types";

interface Props {
  profile: HealthProfile;
  riders: RiderId[];
  topPlan: RankedPlan;
}

const BASE_OPTS = [5, 10, 15] as const;
const TOPUP_OPTS = [15, 25, 40, 50, 90] as const;

export function SuperTopUpComboCard({ profile, riders, topPlan }: Props) {
  const [baseL, setBaseL] = useState<number>(10);
  const [topUpL, setTopUpL] = useState<number>(40);

  const calc = useMemo(() => {
    const plan = topPlan.plan;
    const totalL = baseL + topUpL;
    const pureRiders = riders.filter((r) => r !== "supertopup");

    const basePrem = calcPlanPremium(plan, { ...profile, coverL: baseL }, pureRiders).yearly;
    // Deductible-matched Super Top-Up pricing factor (much cheaper because insurer pays only above baseL)
    const dedFactor = baseL === 5 ? 0.34 : baseL === 10 ? 0.24 : 0.18;
    const topUpSizeMult = topUpL <= 15 ? 0.65 : topUpL <= 25 ? 0.85 : topUpL <= 40 ? 1.0 : topUpL <= 50 ? 1.12 : 1.48;
    const topUpPrem = Math.round((plan.baseYearly * dedFactor * topUpSizeMult * (profile.adults === 2 ? 1.45 : 1) * (profile.age >= 45 ? 1.65 : 1)) / 100) * 100;
    const comboYearly = basePrem + topUpPrem;

    // Approximate pure single-policy premium for the same totalL cover
    const pureCoverBucket = totalL >= 100 ? 100 : totalL >= 50 ? 50 : totalL >= 25 ? 25 : 20;
    const pureYearly = Math.round((calcPlanPremium(plan, { ...profile, coverL: pureCoverBucket }, pureRiders).yearly * (totalL > pureCoverBucket ? 1.08 : 1)) / 100) * 100;

    const annualSave = Math.max(0, pureYearly - comboYearly);
    const savePct = pureYearly ? Math.round((annualSave / pureYearly) * 100) : 0;
    const fiveYrSave = annualSave * 5;

    return {
      totalL,
      basePrem,
      topUpPrem,
      comboYearly,
      pureYearly,
      annualSave,
      savePct,
      fiveYrSave
    };
  }, [profile, riders, topPlan.plan, baseL, topUpL]);

  const baseShare = (baseL / calc.totalL) * 100;
  const topUpShare = (topUpL / calc.totalL) * 100;

  return (
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-[#F0FDFA] border border-[#99F6E4] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
            Smart Combo Calculator
          </div>
          <h2 className="mt-1.5 text-[16px] font-bold text-[#0F172A] flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#0F766E]" />
            Base ({fmtCover(baseL)}) + Super Top-Up ({fmtCover(topUpL)}) = {fmtCover(calc.totalL)} Cover
          </h2>
          <p className="text-[12px] text-[#64748B]">
            Align deductible exactly with your Base Sum Insured to unlock massive cover at a fraction of pure base cost.
          </p>
        </div>

        <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-right">
          <div className="text-[9.5px] font-semibold uppercase tracking-wider text-[#065F46]">5-Yr Combo Saving</div>
          <div className="font-mono-num text-[17px] font-bold text-[#047857]">
            {fmtINR(calc.fiveYrSave)} <span className="text-[11px]">({calc.savePct}%)</span>
          </div>
        </div>
      </div>

      {/* Interactive Sliders / Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 mb-4">
        <div>
          <div className="flex items-center justify-between text-[11.5px] font-semibold text-[#64748B] mb-2">
            <span>Step 1 · Base Policy (Deductible = {fmtCover(baseL)})</span>
            <b className="font-mono-num text-[#0F172A]">{fmtINR(calc.basePrem)}/yr</b>
          </div>
          <div className="flex gap-2">
            {BASE_OPTS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setBaseL(v)}
                className={`flex-1 rounded-lg border py-1.5 text-[12px] font-bold transition cursor-pointer ${
                  baseL === v
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#D1D5DB] bg-white text-[#334155] hover:border-[#0F172A]"
                }`}
              >
                {fmtCover(v)} Base
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11.5px] font-semibold text-[#64748B] mb-2">
            <span>Step 2 · Super Top-Up (Pays above {fmtCover(baseL)})</span>
            <b className="font-mono-num text-[#0F766E]">{fmtINR(calc.topUpPrem)}/yr</b>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TOPUP_OPTS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setTopUpL(v)}
                className={`flex-1 min-w-[54px] rounded-lg border py-1.5 text-[11.5px] font-bold transition cursor-pointer ${
                  topUpL === v
                    ? "border-[#0F766E] bg-[#0F766E] text-white"
                    : "border-[#D1D5DB] bg-white text-[#334155] hover:border-[#0F766E]"
                }`}
              >
                +{fmtCover(v)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Visual Deductible Stack Bar */}
      <div className="mb-4">
        <div className="flex h-7 w-full overflow-hidden rounded-lg border border-[#E5E7EB]">
          <div
            className="flex items-center justify-center bg-[#0F172A] text-[10.5px] font-bold text-white transition-all duration-300 truncate px-2"
            style={{ width: `${Math.max(baseShare, 18)}%` }}
          >
            Base {fmtCover(baseL)}
          </div>
          <div
            className="flex items-center justify-center bg-[#0F766E] text-[10.5px] font-bold text-white transition-all duration-300 truncate px-2"
            style={{ width: `${Math.max(topUpShare, 20)}%` }}
          >
            Super Top-Up +{fmtCover(topUpL)}
          </div>
        </div>
        <div className="mt-1.5 flex justify-between text-[10.5px] text-[#64748B]">
          <span>₹0 → {fmtCover(baseL)}: paid by Base Policy</span>
          <span>{fmtCover(baseL)} → {fmtCover(calc.totalL)}: paid by Super Top-Up (cumulative annual deductible)</span>
        </div>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
        <div className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] p-3">
          <div className="text-[#64748B] font-medium">Pure {fmtCover(calc.totalL)} Single Policy</div>
          <div className="font-mono-num mt-1 text-[17px] font-bold text-[#64748B] line-through">
            {fmtINR(calc.pureYearly)}/yr
          </div>
        </div>
        <div className="rounded-lg border border-[#0F766E]/50 bg-[#F0FDFA] p-3">
          <div className="text-[#0F766E] font-semibold">Smart Combo Cost</div>
          <div className="font-mono-num mt-1 text-[17px] font-bold text-[#0F172A]">
            {fmtINR(calc.comboYearly)}/yr{" "}
            <span className="text-[11px] font-medium text-[#64748B]">({fmtINR(calc.comboYearly / 12)}/mo)</span>
          </div>
        </div>
        <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-[#047857] shrink-0" />
          <div>
            <div className="text-[#065F46] font-semibold">Annual Saving</div>
            <div className="font-mono-num text-[17px] font-bold text-[#047857]">
              {fmtINR(calc.annualSave)}/yr
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
