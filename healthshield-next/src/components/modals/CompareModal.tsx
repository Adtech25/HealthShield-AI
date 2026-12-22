"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { fmtINR } from "@/lib/format";
import type { RankedPlan } from "@/lib/types";

interface Props {
  open: boolean;
  pinnedPlans: RankedPlan[];
  onClose: () => void;
  onClearPins: () => void;
}

export function CompareModal({ open, pinnedPlans, onClose, onClearPins }: Props) {
  const [diffOnly, setDiffOnly] = useState(false);
  if (!open) return null;

  const rows: { k: string; vals: string[]; raw?: number[]; best?: number }[] =
    pinnedPlans.length >= 2
      ? [
          {
            k: "Health Score",
            vals: pinnedPlans.map((p) => `${p.score}/100`),
            raw: pinnedPlans.map((p) => p.score),
            best: Math.max(...pinnedPlans.map((p) => p.score))
          },
          {
            k: "Annual Premium*",
            vals: pinnedPlans.map((p) => fmtINR(p.calc.yearly)),
            raw: pinnedPlans.map((p) => p.calc.yearly),
            best: Math.min(...pinnedPlans.map((p) => p.calc.yearly))
          },
          {
            k: "Claim Ratio (CSR)",
            vals: pinnedPlans.map((p) => `${p.plan.csr}%`),
            raw: pinnedPlans.map((p) => p.plan.csr),
            best: Math.max(...pinnedPlans.map((p) => p.plan.csr))
          },
          {
            k: "Cashless Hospitals",
            vals: pinnedPlans.map((p) => `${p.plan.hospitals.toLocaleString("en-IN")}+`),
            raw: pinnedPlans.map((p) => p.plan.hospitals),
            best: Math.max(...pinnedPlans.map((p) => p.plan.hospitals))
          },
          {
            k: "Avg Claim Speed",
            vals: pinnedPlans.map((p) => `${p.plan.claimTimeMin} min`),
            raw: pinnedPlans.map((p) => p.plan.claimTimeMin),
            best: Math.min(...pinnedPlans.map((p) => p.plan.claimTimeMin))
          },
          {
            k: "Solvency Ratio",
            vals: pinnedPlans.map((p) => `${p.plan.solvency}×`),
            raw: pinnedPlans.map((p) => p.plan.solvency),
            best: Math.max(...pinnedPlans.map((p) => p.plan.solvency))
          },
          { k: "Room Rent Limit", vals: pinnedPlans.map((p) => p.plan.roomRent) },
          { k: "Consumables", vals: pinnedPlans.map((p) => (p.calc.hasActiveConsumables ? "Covered ✓" : "Add-on / OOP")) },
          { k: "Co-pay Clause", vals: pinnedPlans.map((p) => p.plan.coPayNote) },
          { k: "PED Wait", vals: pinnedPlans.map((p) => (p.calc.effectivePedYrs === 0 ? "0 Days*" : `${p.calc.effectivePedYrs} yr`)) },
          { k: "Bonus / Multiplier", vals: pinnedPlans.map((p) => p.plan.bonus) },
          { k: "Restoration", vals: pinnedPlans.map((p) => p.plan.restore) },
          { k: "Maternity", vals: pinnedPlans.map((p) => p.plan.maternity) },
          { k: "Pre / Post Hosp", vals: pinnedPlans.map((p) => `${p.plan.preHospDays}d / ${p.plan.postHospDays}d`) },
          { k: "Modern Treatments", vals: pinnedPlans.map((p) => p.plan.modernTreatments) },
          { k: "Sub-Limits", vals: pinnedPlans.map((p) => p.plan.subLimits) },
          { k: "Global Cover", vals: pinnedPlans.map((p) => p.plan.globalCover) }
        ]
      : [];

  const shown = diffOnly ? rows.filter((r) => new Set(r.vals).size > 1) : rows;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E8E1DC] px-5 py-3.5">
          <div>
            <h3 className="text-base font-extrabold text-[#1F181B]">Side-by-Side Policy Comparison</h3>
            <p className="text-xs text-[#6C6065]">Green cells mark the strongest number in each row.</p>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#334155] cursor-pointer">
              <input type="checkbox" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} />
              Differences only
            </label>
            <button
              type="button"
              onClick={onClearPins}
              className="rounded-lg border border-[#D1D5DB] px-2.5 py-1 text-xs font-semibold hover:border-[#0F172A] hover:text-[#0F172A] cursor-pointer"
            >
              Clear pins
            </button>
            <button type="button" onClick={onClose} className="rounded-lg border border-[#E8E1DC] p-1.5 hover:bg-[#FAF8F6] cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-5">
          {pinnedPlans.length < 2 ? (
            <div className="py-12 text-center text-sm text-[#6C6065]">
              <p className="font-bold text-[#1F181B]">Pin at least 2 plans (up to 4) to compare side-by-side.</p>
              <p className="mt-1">Ask the Intake Agent &quot;HDFC vs Niva compare karo&quot; or click + Pin on any card.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E8E1DC]">
              <table className="w-full min-w-[680px] border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F9F6F4] text-left">
                    <th className="sticky left-0 border-b border-r border-[#E8E1DC] bg-[#F9F6F4] px-3 py-2.5 font-mono-num text-[10px] uppercase text-[#6C6065]">
                      Feature
                    </th>
                    {pinnedPlans.map((p) => (
                      <th key={p.plan.id} className="border-b border-[#E8E1DC] px-3 py-2.5 font-bold text-[#1F181B]">
                        <div className="text-[10px] uppercase text-[#6C6065]">{p.plan.insurer}</div>
                        <div className="text-sm">{p.plan.name}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.k} className="border-b border-[#F1ECE9] last:border-b-0">
                      <td className="sticky left-0 border-r border-[#E8E1DC] bg-white px-3 py-2 font-bold text-[#1F181B]">
                        {r.k}
                      </td>
                      {r.vals.map((v, idx) => {
                        const win = r.raw && r.raw[idx] === r.best && new Set(r.raw).size > 1;
                        return (
                          <td
                            key={idx}
                            className={`px-3 py-2 ${win ? "bg-[#EDF8F4] font-bold text-[#084E3F]" : "text-[#392F33]"}`}
                          >
                            {v}
                            {win ? " ★" : ""}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
