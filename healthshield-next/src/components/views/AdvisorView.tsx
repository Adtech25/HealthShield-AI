"use client";

import React from "react";
import { AlertCircle, ArrowRight, BarChart3, Calculator, CheckCircle2, FileSearch, Hospital } from "lucide-react";
import { getCityObj, recommendedCoverL } from "@/lib/engine";
import { ParentsSplitOptimizer } from "../advisor/ParentsSplitOptimizer";
import { SuperTopUpComboCard } from "../advisor/SuperTopUpComboCard";
import { TimelineProjectionCard } from "../advisor/TimelineProjectionCard";
import { UI_STRINGS } from "@/lib/i18n";
import { fmtCompact, fmtCover, fmtINR } from "@/lib/format";
import type { HealthProfile, RankedPlan, RiderId, StepId } from "@/lib/types";

interface Props {
  profile: HealthProfile;
  riders: RiderId[];
  ranked: RankedPlan[];
  pins: string[];
  onStep: (s: StepId) => void;
  onPin: (id: string) => void;
  onSimPlan: (id: string) => void;
}

export function AdvisorView({ profile, riders, ranked, pins, onStep, onPin, onSimPlan }: Props) {
  const t = UI_STRINGS[profile.lang] || UI_STRINGS.en;
  const city = getCityObj(profile.city);
  const recL = recommendedCoverL(profile);
  const top3 = ranked.slice(0, 3);
  const membersTxt = `${profile.adults} Adult${profile.adults > 1 ? "s" : ""}${profile.kids ? ` · ${profile.kids} Kid${profile.kids > 1 ? "s" : ""}` : ""}${profile.parents ? ` · ${profile.parents} Parent${profile.parents > 1 ? "s" : ""}` : ""}`;
  const greeting = profile.name ? `${profile.name.split(" ")[0]}'s Health Coverage Blueprint` : "Health Coverage Blueprint";

  const inf = (city.inflationPct || 13) / 100;
  const years = [0, 3, 5, 10];
  const vals = years.map((y) => Math.round(1_000_000 * Math.pow(1 + inf, y)));
  const maxV = vals[vals.length - 1];

  const advices: { tone: "good" | "warn" | "info"; title: string; body: string }[] = [];
  if (profile.coverL < recL) {
    advices.push({
      tone: "warn",
      title: `Consider upgrading from ${fmtCover(profile.coverL)} to ${fmtCover(recL)}`,
      body: `${profile.city} sees ~${city.inflationPct}% annual medical inflation. Super Top-Up Mode lets you add higher protection at a fraction of base floater cost.`
    });
  } else {
    advices.push({
      tone: "good",
      title: `Adequate base coverage (${fmtCover(profile.coverL)})`,
      body: `Meets or exceeds the ${profile.city} city benchmark of ${fmtCover(recL)} for your household profile.`
    });
  }
  if (profile.peds.some((x) => x === "diabetes" || x === "bp" || x === "asthma")) {
    advices.push({
      tone: "info",
      title: "Pre-existing condition disclosure & waiting period",
      body: `Declare ${profile.peds.filter((x) => x !== "none").join(", ").toUpperCase()} truthfully. Consider plans offering shorter waiting riders like ICICI Elevate Jumpstart.`
    });
  }
  if (profile.parents > 0 && profile.parentAge >= 58) {
    advices.push({
      tone: "warn",
      title: "Separate senior parents policy recommended",
      body: `Insuring parents (${profile.parentAge}y) separately avoids repricing the entire family floater and unlocks a distinct ₹50,000 Sec 80D deduction.`
    });
  }
  if (profile.peds.includes("maternity")) {
    advices.push({
      tone: "info",
      title: "Plan maternity waiting periods early",
      body: "Standard base plans require a 2–4 year waiting period before delivery claims become eligible."
    });
  }

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Executive Summary Banner */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-6 items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md bg-[#F0FDFA] border border-[#99F6E4] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
              {t.advisorySummary} · {profile.city}
            </div>
            <h1 className="mt-2.5 text-[22px] font-bold tracking-tight text-[#0F172A]">{profile.name ? greeting : t.blueprintTitle}</h1>
            <p className="mt-1.5 text-[13px] text-[#475569] leading-relaxed">
              Calibrated for <b className="text-[#0F172A]">{membersTxt}</b> at age{" "}
              <b className="text-[#0F172A]">{profile.age}</b> with{" "}
              <b className="text-[#0F172A]">{city.inflationPct}%/yr</b> city medical inflation. Rankings update live as you chat with the Copilot.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onStep("compare")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#0F766E] transition cursor-pointer"
              >
                {t.compareAllBtn} <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onStep("simulator")}
                className="rounded-lg border border-[#D1D5DB] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#334155] hover:border-[#0F172A] transition cursor-pointer"
              >
                {t.runSimBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Recommended SI</div>
              <div className="font-mono-num mt-1 text-[20px] font-bold text-[#0F172A]">{fmtCover(recL)}</div>
              <div className="text-[11px] font-medium text-[#0F766E]">{profile.coverL < recL ? "Upgrade suggested" : "On target"}</div>
            </div>
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Top Match Score</div>
              <div className="font-mono-num mt-1 text-[20px] font-bold text-[#0F172A]">{top3[0]?.score || "—"}<span className="text-xs font-medium text-[#94A3B8]">/100</span></div>
              <div className="text-[11px] text-[#64748B] truncate">{top3[0]?.plan.insurer}</div>
            </div>
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Est. Starting Cost</div>
              <div className="font-mono-num mt-1 text-[20px] font-bold text-[#0F172A]">{fmtINR(top3[0]?.calc.monthly || 0)}<span className="text-xs font-medium text-[#94A3B8]">/mo</span></div>
              <div className="font-mono-num text-[11px] text-[#64748B]">{fmtINR(top3[0]?.calc.yearly || 0)}/yr*</div>
            </div>
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Max 80D Save</div>
              <div className="font-mono-num mt-1 text-[20px] font-bold text-[#0F172A]">
                {fmtINR(profile.parents > 0 && profile.parentAge >= 60 ? 23400 : 7800)}
              </div>
              <div className="text-[11px] text-[#64748B]">Old regime (30%)</div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Workspace Links */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { step: "compare" as StepId, Icon: BarChart3, title: "Plan Comparator", sub: "Rankings, filters & matrix" },
          { step: "simulator" as StepId, Icon: Calculator, title: "Claim Simulator", sub: "Hospital payout modeling" },
          { step: "xray" as StepId, Icon: FileSearch, title: "Policy X-Ray", sub: "Clause & fine-print audit" },
          { step: "hospitals" as StepId, Icon: Hospital, title: "Network Finder", sub: "Cashless hospital directory" }
        ].map(({ step, Icon, title, sub }) => (
          <button
            key={step}
            type="button"
            onClick={() => onStep(step)}
            className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3.5 text-left hover:border-[#0F172A] transition cursor-pointer"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#0F172A]">
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[13px] font-semibold text-[#0F172A]">{title}</div>
              <div className="text-[11px] text-[#64748B] mt-0.5">{sub}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Inflation Chart + Advisor Notes */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-[14px] font-bold text-[#0F172A]">Projected Procedure Cost ({city.inflationPct}%/yr inflation)</h2>
          <p className="mt-0.5 text-[11.5px] text-[#64748B]">Future cost of a ₹10L hospitalization today in {profile.city}.</p>
          <svg viewBox="0 0 420 160" className="mt-3 w-full h-auto block">
            <line x1="28" y1="134" x2="404" y2="134" stroke="#E5E7EB" />
            {years.map((yr, i) => {
              const h = Math.max(16, Math.round((vals[i] / maxV) * 102));
              const x = 44 + i * 90;
              const y = 134 - h;
              const fill = i === 0 ? "#0F766E" : i === 3 ? "#0F172A" : "#334155";
              return (
                <g key={yr}>
                  <rect x={x} y={y} width="54" height={h} rx="6" fill={fill} opacity={i === 0 ? 1 : 0.85} />
                  <text x={x + 27} y={y - 6} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#0F172A" fontFamily="IBM Plex Mono, monospace">
                    {fmtCompact(vals[i])}
                  </text>
                  <text x={x + 27} y="150" textAnchor="middle" fontSize="10.5" fontWeight="500" fill="#64748B">
                    {yr === 0 ? "Today" : `+${yr} yrs`}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-[14px] font-bold text-[#0F172A] mb-3">Profile Observations</h2>
          <div className="space-y-2.5">
            {advices.map((a, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-[12px] ${
                  a.tone === "good"
                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                    : a.tone === "warn"
                    ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]"
                }`}
              >
                {a.tone === "good" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold">{a.title}</div>
                  <div className="opacity-90 mt-0.5 leading-relaxed">{a.body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Base + Super Top-Up Smart Combo Calculator */}
      <SuperTopUpComboCard profile={profile} riders={riders} topPlan={ranked[0]} />

      {/* Feature #2: Combined vs Split Parents Optimizer */}
      <ParentsSplitOptimizer profile={profile} riders={riders} topPlan={ranked[0]} />

      {/* Feature #3: Waiting Period Timeline & 15-Yr Renewal Projection */}
      <TimelineProjectionCard profile={profile} riders={riders} ranked={ranked} />

      {/* Top 3 Shortlist */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[14px] font-bold text-[#0F172A]">Top 3 Recommended Plans</h2>
          <button
            type="button"
            onClick={() => onStep("compare")}
            className="text-[12px] font-semibold text-[#0F766E] hover:underline cursor-pointer"
          >
            View full ranking →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {top3.map((item, idx) => (
            <div
              key={item.plan.id}
              className={`flex flex-col gap-2 rounded-xl border p-4 ${
                idx === 0 ? "border-[#0F766E]/60 bg-[#F0FDFA]/40" : "border-[#E5E7EB] bg-white"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  {idx === 0 ? "Rank #1 · Best Fit" : `Rank #${idx + 1}`}
                </span>
                <span className="font-mono-num text-[12px] font-bold text-[#0F766E]">{item.score}/100</span>
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#64748B]">{item.plan.insurer}</div>
                <div className="text-[15px] font-bold text-[#0F172A]">{item.plan.name}</div>
              </div>
              <div className="font-mono-num text-[17px] font-bold text-[#0F172A]">
                {fmtINR(item.calc.monthly)}<span className="text-[11px] font-medium text-[#64748B]">/mo</span>
                <span className="ml-1.5 text-[11px] font-normal text-[#64748B]">({fmtINR(item.calc.yearly)}/yr)</span>
              </div>
              <div className="mt-auto flex gap-1.5 pt-2">
                <button
                  type="button"
                  onClick={() => onSimPlan(item.plan.id)}
                  className="flex-1 rounded-lg bg-[#0F172A] py-1.5 text-[11px] font-semibold text-white hover:bg-[#0F766E] cursor-pointer transition"
                >
                  Simulate claim
                </button>
                <button
                  type="button"
                  onClick={() => onPin(item.plan.id)}
                  className="rounded-lg border border-[#D1D5DB] px-2.5 py-1.5 text-[11px] font-semibold text-[#334155] hover:border-[#0F172A] cursor-pointer"
                >
                  {pins.includes(item.plan.id) ? "Pinned" : "Pin"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
