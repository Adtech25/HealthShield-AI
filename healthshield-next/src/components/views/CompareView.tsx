"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ShieldCheck,
  Sparkles,
  TrendingDown
} from "lucide-react";
import { clamp, fmtCompact, fmtCover, fmtINR } from "@/lib/format";
import type { HealthProfile, RankedPlan } from "@/lib/types";

interface Props {
  profile: HealthProfile;
  ranked: RankedPlan[];
  pins: string[];
  onPin: (id: string) => void;
  onSimPlan: (id: string) => void;
  onOpenHospitals: (planId: string) => void;
}

function ScoreBadge({ score }: { score: number }) {
  const tone =
    score >= 88
      ? "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]"
      : score >= 78
      ? "bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]"
      : "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]";
  return (
    <div className={`flex flex-col items-center justify-center rounded-xl border px-3 py-1.5 min-w-[62px] ${tone}`}>
      <span className="font-mono-num text-[17px] font-bold leading-none">{score}</span>
      <span className="text-[9px] font-semibold uppercase tracking-wider opacity-75 mt-0.5">Score</span>
    </div>
  );
}

/**
 * Computes collision-free label positions using simple deterministic iterative repulsion
 * so insurer labels like ABHI/Bajaj or HDFC/ICICI never overlap each other or bubbles!
 */
function computeLabels<T extends { id: string; label: string; cx: number; cy: number; r: number }>(
  points: T[]
) {
  const labels = points.map((pt) => ({
    ...pt,
    lx: pt.cx,
    ly: pt.cy - pt.r - 8,
    w: pt.label.length * 6.2 + 8,
    h: 14
  }));

  for (let iter = 0; iter < 40; iter++) {
    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        const a = labels[i];
        const b = labels[j];
        const overlapX = (a.w + b.w) / 2 - Math.abs(a.lx - b.lx);
        const overlapY = a.h - Math.abs(a.ly - b.ly);
        if (overlapX > 0 && overlapY > 0) {
          const pushY = overlapY / 2 + 1.5;
          if (a.ly <= b.ly) {
            a.ly -= pushY;
            b.ly += pushY;
          } else {
            a.ly += pushY;
            b.ly -= pushY;
          }
          const pushX = overlapX * 0.15;
          if (a.lx <= b.lx) {
            a.lx -= pushX;
            b.lx += pushX;
          } else {
            a.lx += pushX;
            b.lx -= pushX;
          }
        }
      }
      // Keep inside bounds
      labels[i].ly = clamp(labels[i].ly, 16, 206);
      labels[i].lx = clamp(labels[i].lx, 74, 710);
    }
  }
  return labels;
}

export function CompareView({ profile, ranked, pins, onPin, onSimPlan, onOpenHospitals }: Props) {
  const [filterChip, setFilterChip] = useState("all");
  const [sortBy, setSortBy] = useState("score");
  const [mode, setMode] = useState<"cards" | "table">("cards");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showChart, setShowChart] = useState(true);

  const list = useMemo(() => {
    let arr = [...ranked];
    if (filterChip === "noroom") arr = arr.filter((i) => i.plan.roomRentCap === "none");
    else if (filterChip === "cons") arr = arr.filter((i) => i.plan.consumablesIncluded);
    else if (filterChip === "csr") arr = arr.filter((i) => i.plan.csr >= 98.5);
    else if (filterChip === "mat") arr = arr.filter((i) => i.plan.maternityIncluded);
    else if (filterChip === "senior") arr = arr.filter((i) => i.plan.seniorScore >= 85 && i.plan.coPayPct === 0);

    if (sortBy === "cost") arr.sort((a, b) => a.calc.yearly - b.calc.yearly);
    else if (sortBy === "csr") arr.sort((a, b) => b.plan.csr - a.plan.csr);
    else if (sortBy === "hosp") arr.sort((a, b) => b.plan.hospitals - a.plan.hospitals);
    else if (sortBy === "speed") arr.sort((a, b) => a.plan.claimTimeMin - b.plan.claimTimeMin);
    else if (sortBy === "clean") arr.sort((a, b) => a.trapsCount - b.trapsCount || b.score - a.score);
    return arr;
  }, [ranked, filterChip, sortBy]);

  // Top KPI summary cards
  const bestOverall = ranked[0];
  const cheapest = [...ranked].sort((a, b) => a.calc.yearly - b.calc.yearly)[0];
  const topCsr = [...ranked].sort((a, b) => b.plan.csr - a.plan.csr)[0];
  const widestNet = [...ranked].sort((a, b) => b.plan.hospitals - a.plan.hospitals)[0];

  // Clean Scatter Chart Geometry
  const W = 740, H = 240, pL = 54, pR = 26, pT = 18, pB = 34;
  const minX = Math.min(...ranked.map((r) => r.calc.yearly)) * 0.94;
  const maxX = Math.max(...ranked.map((r) => r.calc.yearly)) * 1.05;
  const minY = Math.max(55, Math.min(...ranked.map((r) => r.score)) - 4);
  const maxY = 100;
  const sx = (v: number) => pL + ((v - minX) / (maxX - minX || 1)) * (W - pL - pR);
  const sy = (v: number) => H - pB - ((v - minY) / (maxY - minY || 1)) * (H - pT - pB);
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  const chartPoints = useMemo(() => {
    const raw = ranked.map((r, i) => ({
      id: r.plan.id,
      label: r.plan.short,
      cx: sx(r.calc.yearly),
      cy: sy(r.score),
      r: i === 0 ? 8.5 : 6.5,
      item: r
    }));
    return computeLabels(raw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ranked]);

  const hoveredItem = hoveredId ? ranked.find((r) => r.plan.id === hoveredId) : null;

  const chips = [
    { id: "all", label: `All (${ranked.length})` },
    { id: "noroom", label: "No Room Cap" },
    { id: "cons", label: "Consumables Incl." },
    { id: "csr", label: "CSR ≥ 98.5%" },
    { id: "mat", label: "Maternity" },
    { id: "senior", label: "Senior Ready" }
  ];

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Executive 4-Card KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
            <span>Top Match</span>
            <Sparkles className="h-3.5 w-3.5 text-[#0F766E]" />
          </div>
          <div className="mt-1.5 text-[14px] font-bold text-[#0F172A] truncate">
            {bestOverall.plan.insurer} {bestOverall.plan.short === "HDFC" ? "Optima" : bestOverall.plan.name.split(" ")[0]}
          </div>
          <div className="font-mono-num mt-0.5 text-[11.5px] font-semibold text-[#0F766E]">
            {bestOverall.score}/100 · {fmtINR(bestOverall.calc.yearly)}/yr
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
            <span>Lowest Premium</span>
            <TrendingDown className="h-3.5 w-3.5 text-[#047857]" />
          </div>
          <div className="font-mono-num mt-1.5 text-[16px] font-bold text-[#0F172A]">
            {fmtINR(cheapest.calc.monthly)}<span className="text-[11px] font-medium text-[#64748B]">/mo</span>
          </div>
          <div className="mt-0.5 text-[11.5px] text-[#64748B] truncate">
            {cheapest.plan.insurer} · {fmtINR(cheapest.calc.yearly)}/yr
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
            <span>Highest CSR</span>
            <ShieldCheck className="h-3.5 w-3.5 text-[#0F766E]" />
          </div>
          <div className="font-mono-num mt-1.5 text-[16px] font-bold text-[#0F172A]">{topCsr.plan.csr}%</div>
          <div className="mt-0.5 text-[11.5px] text-[#64748B] truncate">
            {topCsr.plan.insurer} · ~{topCsr.plan.claimTimeMin}m approval
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
            <span>Largest Network</span>
            <Building2 className="h-3.5 w-3.5 text-[#475569]" />
          </div>
          <div className="font-mono-num mt-1.5 text-[16px] font-bold text-[#0F172A]">
            {widestNet.plan.hospitals.toLocaleString("en-IN")}+
          </div>
          <div className="mt-0.5 text-[11.5px] text-[#64748B] truncate">
            {widestNet.plan.insurer} cashless hospitals
          </div>
        </div>
      </div>

      {/* Filter Toolbar + View Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setFilterChip(c.id)}
              className={`rounded-lg border px-2.5 py-1.5 text-[11.5px] font-medium transition cursor-pointer ${
                filterChip === c.id
                  ? "border-[#0F172A] bg-[#0F172A] text-white"
                  : "border-[#E5E7EB] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowChart((v) => !v)}
            className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-[#475569] hover:border-[#0F172A] cursor-pointer"
          >
            {showChart ? "Hide matrix" : "Show matrix"}
          </button>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-[#0F172A] outline-none"
          >
            <option value="score">Sort: Best Match</option>
            <option value="cost">Sort: Lowest Premium</option>
            <option value="csr">Sort: Highest CSR</option>
            <option value="hosp">Sort: Most Hospitals</option>
            <option value="speed">Sort: Fastest Claims</option>
            <option value="clean">Sort: Fewest Traps</option>
          </select>
          <div className="flex rounded-lg border border-[#E5E7EB] bg-[#F1F5F9] p-0.5 text-[11.5px] font-medium">
            <button
              type="button"
              onClick={() => setMode("cards")}
              className={`rounded-md px-2.5 py-1 cursor-pointer transition ${
                mode === "cards" ? "bg-white text-[#0F172A] shadow-xs font-semibold" : "text-[#64748B]"
              }`}
            >
              Cards
            </button>
            <button
              type="button"
              onClick={() => setMode("table")}
              className={`rounded-md px-2.5 py-1 cursor-pointer transition ${
                mode === "table" ? "bg-white text-[#0F172A] shadow-xs font-semibold" : "text-[#64748B]"
              }`}
            >
              Table
            </button>
          </div>
        </div>
      </div>

      {/* Enterprise Plan Cards (Now clearly visible ABOVE THE FOLD!) */}
      {mode === "table" ? (
        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <table className="w-full min-w-[780px] border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F9FAFB] text-left font-mono-num text-[10px] uppercase tracking-wider text-[#64748B]">
                <th className="sticky left-0 bg-[#F9FAFB] border-b border-r border-[#E5E7EB] px-4 py-2.5">Plan</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Score</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Annual*</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">CSR</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Hospitals</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Room Limit</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Consumables</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.plan.id} className="border-b border-[#F1F5F9] last:border-b-0 hover:bg-[#FAFAFB]">
                  <td className="sticky left-0 bg-white border-r border-[#E5E7EB] px-4 py-3">
                    <div className="font-semibold text-[#0F172A]">{i.plan.insurer}</div>
                    <div className="text-[11px] text-[#64748B]">{i.plan.name}</div>
                  </td>
                  <td className="font-mono-num px-3 py-3 font-bold text-[#0F766E]">{i.score}</td>
                  <td className="font-mono-num px-3 py-3 font-semibold text-[#0F172A]">{fmtINR(i.calc.yearly)}</td>
                  <td className="font-mono-num px-3 py-3">{i.plan.csr}%</td>
                  <td className="font-mono-num px-3 py-3">{i.plan.hospitals.toLocaleString("en-IN")}+</td>
                  <td className="px-3 py-3">
                    {i.plan.roomRentCap === "none" ? (
                      <span className="rounded-md bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10.5px] font-semibold text-[#047857]">No Limit</span>
                    ) : (
                      <span className="rounded-md bg-[#FFF1F2] border border-[#FECDD3] px-2 py-0.5 text-[10.5px] font-semibold text-[#BE123C]">Single AC</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    {i.calc.hasActiveConsumables ? (
                      <span className="rounded-md bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10.5px] font-semibold text-[#047857]">Covered</span>
                    ) : (
                      <span className="rounded-md bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]">Add-on</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => onPin(i.plan.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        pins.includes(i.plan.id)
                          ? "bg-[#0F172A] text-white"
                          : "border border-[#D1D5DB] text-[#334155] hover:border-[#0F172A]"
                      }`}
                    >
                      {pins.includes(i.plan.id) ? "Pinned" : "Pin"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-2.5">
          {list.map((item, idx) => {
            const pl = item.plan;
            const c = item.calc;
            const isPinned = pins.includes(pl.id);
            const isExp = expanded === pl.id;
            const isTop = idx === 0 && sortBy === "score" && filterChip === "all";
            return (
              <article
                key={pl.id}
                className={`rounded-xl border bg-white transition shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:shadow-[0_4px_16px_rgba(15,23,42,0.06)] ${
                  isTop ? "border-[#0F766E]/60 ring-1 ring-[#0F766E]/10" : isPinned ? "border-[#0F172A]" : "border-[#E5E7EB]"
                }`}
              >
                <div className="grid grid-cols-1 md:grid-cols-[1.55fr_1.45fr_0.95fr] gap-4 p-4 items-center">
                  {/* Col 1: Brand + Title + Key Highlights */}
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[10.5px] font-bold text-white"
                      style={{ backgroundColor: pl.color }}
                    >
                      {pl.short}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-[#64748B]">{pl.insurer}</span>
                        {isTop && (
                          <span className="rounded-md bg-[#ECFDF5] border border-[#A7F3D0] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#047857]">
                            Best Match
                          </span>
                        )}
                        {c.superTopUpOn && (
                          <span className="rounded-md bg-[#F0F9FF] border border-[#BAE6FD] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#0369A1]">
                            Saved {fmtINR(c.superSavings)}
                          </span>
                        )}
                      </div>
                      <h3 className="text-[15.5px] font-bold tracking-tight text-[#0F172A] leading-snug">
                        {pl.name}
                      </h3>
                      <p className="text-[11.5px] text-[#64748B] truncate">{pl.tagline}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {pl.greenFlags.slice(0, 3).map((g) => (
                          <span key={g} className="inline-flex items-center gap-1 rounded bg-[#F8FAFC] border border-[#E2E8F0] px-1.5 py-0.5 text-[10px] font-medium text-[#334155]">
                            <Check className="h-2.5 w-2.5 text-[#047857]" /> {g}
                          </span>
                        ))}
                        {pl.redFlags.slice(0, 1).map((r) => (
                          <span key={r} className="inline-flex items-center gap-1 rounded bg-[#FFF1F2] border border-[#FECDD3] px-1.5 py-0.5 text-[10px] font-medium text-[#BE123C]">
                            <AlertTriangle className="h-2.5 w-2.5" /> {r}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Col 2: Scannable 4-Metric Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11.5px] md:border-x md:border-[#F1F5F9] md:px-4">
                    <div>
                      <div className="text-[10px] font-medium uppercase tracking-wide text-[#94A3B8]">CSR</div>
                      <div className={`font-mono-num font-bold mt-0.5 ${pl.csr >= 98.5 ? "text-[#047857]" : "text-[#0F172A]"}`}>
                        {pl.csr}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-medium uppercase tracking-wide text-[#94A3B8]">Network</div>
                      <div className="font-mono-num font-bold text-[#0F172A] mt-0.5">
                        {(pl.hospitals / 1000).toFixed(1)}k+
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-medium uppercase tracking-wide text-[#94A3B8]">Room</div>
                      <div className={`font-semibold mt-0.5 ${pl.roomRentCap === "none" ? "text-[#047857]" : "text-[#BE123C]"}`}>
                        {pl.roomRentCap === "none" ? "Any" : "1 AC Cap"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-medium uppercase tracking-wide text-[#94A3B8]">Speed</div>
                      <div className="font-mono-num font-semibold text-[#0F172A] mt-0.5 inline-flex items-center gap-0.5">
                        <Clock className="h-3 w-3 text-[#94A3B8]" />{pl.claimTimeMin}m
                      </div>
                    </div>
                  </div>

                  {/* Col 3: Score + Pricing + CTA */}
                  <div className="flex items-center justify-between md:justify-end gap-3.5">
                    <div className="text-left md:text-right">
                      <div className="font-mono-num text-[18px] font-bold tracking-tight text-[#0F172A] leading-none">
                        {fmtINR(c.monthly)}
                        <span className="text-[11px] font-medium text-[#64748B]">/mo</span>
                      </div>
                      <div className="font-mono-num text-[10.5px] text-[#64748B] mt-1">
                        {fmtINR(c.yearly)}/yr · {fmtCover(profile.coverL)}
                      </div>
                    </div>
                    <ScoreBadge score={item.score} />
                  </div>
                </div>

                {/* Subtle Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] bg-[#FAFAFB] px-4 py-2 rounded-b-xl">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPin(pl.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        isPinned
                          ? "bg-[#0F172A] text-white"
                          : "border border-[#D1D5DB] bg-white text-[#334155] hover:border-[#0F172A]"
                      }`}
                    >
                      {isPinned ? "Pinned ✓" : "+ Pin to compare"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSimPlan(pl.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-1 text-[11px] font-semibold text-[#0F766E] hover:bg-[#0F766E] hover:text-white transition cursor-pointer"
                    >
                      Simulate claim <ArrowUpRight className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenHospitals(pl.id)}
                      className="hidden sm:inline-flex items-center rounded-md px-2 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                    >
                      Cashless hospitals
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpanded(isExp ? null : pl.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#475569] hover:text-[#0F172A] cursor-pointer"
                  >
                    {isExp ? "Hide policy details" : "Inspect policy & score"}
                    {isExp ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                </div>

                {isExp && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-[#E5E7EB] bg-white p-4 text-[12px] rounded-b-xl">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">Key Advantages</div>
                      <ul className="mt-1.5 space-y-1 text-[#334155] list-disc pl-4">
                        {pl.pros.map((x) => <li key={x}>{x}</li>)}
                      </ul>
                      <div className="mt-3 text-[11px] font-bold uppercase tracking-wider text-[#BE123C]">Limitations</div>
                      <ul className="mt-1.5 space-y-1 text-[#334155] list-disc pl-4">
                        {pl.cons.map((x) => <li key={x}>{x}</li>)}
                      </ul>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F172A] mb-2">
                        Weighted Scoring Breakdown
                      </div>
                      {item.breakdown.map((b) => (
                        <div key={b.k} className="grid grid-cols-[125px_1fr_32px] items-center gap-2.5 mb-2 text-[11.5px]">
                          <span className="text-[#475569]">
                            {b.k} <span className="text-[#94A3B8]">({b.w}%)</span>
                          </span>
                          <div className="h-1.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                            <div className="h-full rounded-full bg-[#0F766E]" style={{ width: `${b.v}%` }} />
                          </div>
                          <span className="font-mono-num font-bold text-right text-[#0F172A]">{b.v}</span>
                        </div>
                      ))}
                      <div className="mt-3 grid grid-cols-2 gap-y-1.5 gap-x-4 border-t border-[#F1F5F9] pt-2.5 text-[11px] text-[#64748B]">
                        <div>Pre / Post Hosp: <b className="text-[#0F172A]">{pl.preHospDays}d / {pl.postHospDays}d</b></div>
                        <div>Solvency: <b className="text-[#0F172A]">{pl.solvency}×</b></div>
                        <div className="col-span-2">Restore: <b className="text-[#0F172A]">{pl.restore}</b></div>
                        <div className="col-span-2">Bonus: <b className="text-[#0F172A]">{pl.bonus}</b></div>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Collision-Free Interactive Value Matrix (cleanly below cards!) */}
      {showChart && (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-[14px] font-bold text-[#0F172A]">Value Quadrant — Score vs Annual Premium</h3>
              <p className="text-[11.5px] text-[#64748B]">
                Top-left quadrant delivers the highest coverage score per rupee for {fmtCover(profile.coverL)} in {profile.city}. Hover or click any dot.
              </p>
            </div>
            {hoveredItem ? (
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1.5 text-[11.5px] flex items-center gap-3">
                <span className="font-bold text-[#0F172A]">{hoveredItem.plan.insurer} {hoveredItem.plan.name}</span>
                <span className="font-mono-num text-[#0F766E] font-semibold">{hoveredItem.score}/100</span>
                <span className="font-mono-num text-[#475569]">{fmtINR(hoveredItem.calc.yearly)}/yr</span>
              </div>
            ) : (
              <span className="text-[11px] font-medium text-[#94A3B8]">Hover any plan dot for details</span>
            )}
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
            {/* Subtle horizontal gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const yVal = minY + (maxY - minY) * t;
              const y = sy(yVal);
              return (
                <g key={t}>
                  <line x1={pL} y1={y} x2={W - pR} y2={y} stroke="#F1F5F9" strokeWidth="1" />
                  <text x={pL - 8} y={y + 3.5} textAnchor="end" fontSize="9.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
                    {Math.round(yVal)}
                  </text>
                </g>
              );
            })}

            {/* Optimal Sweet Spot Shading */}
            <rect
              x={pL}
              y={pT}
              width={sx(midX) - pL}
              height={sy(midY) - pT}
              fill="#F0FDFA"
              opacity={0.85}
            />
            <line x1={sx(midX)} y1={pT} x2={sx(midX)} y2={H - pB} stroke="#CBD5E1" strokeDasharray="3 3" />
            <line x1={pL} y1={sy(midY)} x2={W - pR} y2={sy(midY)} stroke="#CBD5E1" strokeDasharray="3 3" />
            <text x={pL + 8} y={pT + 14} fontSize="9.5" fontWeight="600" fill="#0F766E" letterSpacing="0.04em">
              OPTIMAL VALUE ZONE
            </text>

            {/* Axes */}
            <line x1={pL} y1={H - pB} x2={W - pR} y2={H - pB} stroke="#CBD5E1" />
            <text x={pL} y={H - 14} fontSize="9.5" fill="#64748B" fontFamily="IBM Plex Mono, monospace">
              {fmtCompact(minX)}/yr
            </text>
            <text x={sx(midX)} y={H - 14} textAnchor="middle" fontSize="9.5" fill="#64748B" fontFamily="IBM Plex Mono, monospace">
              {fmtCompact(midX)}/yr
            </text>
            <text x={W - pR} y={H - 14} textAnchor="end" fontSize="9.5" fill="#64748B" fontFamily="IBM Plex Mono, monospace">
              {fmtCompact(maxX)}/yr
            </text>
            <text x={(pL + W - pR) / 2} y={H - 2} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#94A3B8">
              Estimated Annual Premium →
            </text>

            {/* Leader lines + Collision-free Labels + Dots */}
            {chartPoints.map((pt) => {
              const isHov = hoveredId === pt.id;
              const isPin = pins.includes(pt.id);
              const dist = Math.hypot(pt.lx - pt.cx, pt.ly - pt.cy);
              return (
                <g
                  key={pt.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredId(pt.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    setExpanded(pt.id);
                    setMode("cards");
                  }}
                >
                  {dist > pt.r + 12 && (
                    <line
                      x1={pt.cx}
                      y1={pt.cy}
                      x2={pt.lx}
                      y2={pt.ly + 2}
                      stroke="#CBD5E1"
                      strokeWidth="1"
                    />
                  )}
                  <circle
                    cx={pt.cx}
                    cy={pt.cy}
                    r={isHov ? pt.r + 3 : pt.r}
                    fill={pt.item.plan.color}
                    stroke={isPin ? "#0F172A" : "#FFFFFF"}
                    strokeWidth={isPin ? 2.5 : 2}
                    opacity={hoveredId && !isHov ? 0.35 : 0.95}
                  />
                  <rect
                    x={pt.lx - pt.w / 2}
                    y={pt.ly - 10}
                    width={pt.w}
                    height={14}
                    rx="4"
                    fill="#FFFFFF"
                    fillOpacity="0.92"
                    stroke={isHov ? "#0F766E" : "transparent"}
                    strokeWidth="1"
                  />
                  <text
                    x={pt.lx}
                    y={pt.ly}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight={isHov || isPin ? "700" : "600"}
                    fill={hoveredId && !isHov ? "#94A3B8" : "#0F172A"}
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
