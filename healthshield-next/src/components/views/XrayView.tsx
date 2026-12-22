"use client";

import React, { useState } from "react";
import { Stethoscope } from "lucide-react";
import { PdfXrayCard } from "../xray/PdfXrayCard";
import type { RankedPlan } from "@/lib/types";

interface Props {
  ranked: RankedPlan[];
  onOpenPort: () => void;
}

const TRAPS = [
  { title: "Room-Rent Cap", sev: "HIGH", desc: "Single AC caps trigger 35–45% proportionate deductions on surgeon, doctor & OT fees when upgraded to Deluxe." },
  { title: "Consumables (Non-Payables)", sev: "MED", desc: "Gloves, syringes, PPE & kits form 10–15% of hospital bills unless covered built-in or via rider." },
  { title: "Mandatory Co-Pay", sev: "HIGH", desc: "A 10–20% co-pay forces ₹1L–₹2L out of pocket on every ₹10L claim." },
  { title: "Same-Illness Restore", sev: "MED", desc: "Weak restoration clauses refuse to refill cover for recurring illnesses like chemo or cardiac readmission." },
  { title: "Disease Sub-Limits", sev: "HIGH", desc: "Caps on cataract, knee implants & robotic care reduce payouts regardless of total Sum Insured." },
  { title: "Post-Hosp Window", sev: "LOW", desc: "90-day post-hospitalisation ends follow-up reimbursement sooner than 180-day comprehensive plans." }
];

export function XrayView({ ranked, onOpenPort }: Props) {
  const [trapsOnly, setTrapsOnly] = useState(false);
  const rows = trapsOnly ? ranked.filter((r) => r.trapsCount >= 2) : ranked;

  return (
    <div className="space-y-4 animate-fade-up">
      <PdfXrayCard />

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Clause Risk Framework</div>
        <h2 className="mt-1 text-[16px] font-bold text-[#0F172A]">Six fine-print exclusions that erode claim payouts</h2>
        <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {TRAPS.map((t) => (
            <div key={t.title} className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-[12px]">
              <div className="flex items-center justify-between mb-1">
                <strong className="text-[#0F172A]">{t.title}</strong>
                <span
                  className={`font-mono-num rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                    t.sev === "HIGH"
                      ? "bg-[#FFF1F2] text-[#BE123C]"
                      : t.sev === "MED"
                      ? "bg-[#FFFBEB] text-[#B45309]"
                      : "bg-[#F1F5F9] text-[#475569]"
                  }`}
                >
                  {t.sev}
                </span>
              </div>
              <p className="text-[#475569] leading-relaxed">{t.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div>
            <h3 className="text-[15px] font-bold text-[#0F172A]">10-Plan Clause Audit Matrix</h3>
            <p className="text-[11.5px] text-[#64748B]">Standardized clause comparison across all shortlisted policies.</p>
          </div>
          <label className="flex items-center gap-1.5 text-[12px] font-medium text-[#334155] cursor-pointer">
            <input type="checkbox" checked={trapsOnly} onChange={(e) => setTrapsOnly(e.target.checked)} />
            Flagged plans only (2+ risks)
          </label>
        </div>
        <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
          <table className="w-full min-w-[760px] border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F9FAFB] text-left font-mono-num text-[10px] uppercase tracking-wider text-[#64748B]">
                <th className="sticky left-0 bg-[#F9FAFB] border-b border-r border-[#E5E7EB] px-3.5 py-2.5">Insurer &amp; Plan</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Room Rent</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Consumables</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Co-pay</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Same-Illness Restore</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Modern Care</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5">Post-Hosp</th>
                <th className="border-b border-[#E5E7EB] px-3 py-2.5 text-right">Risks</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ plan: pl, trapsCount }) => (
                <tr key={pl.id} className="border-b border-[#F1F5F9] last:border-b-0 hover:bg-[#FAFAFB]">
                  <td className="sticky left-0 bg-white border-r border-[#E5E7EB] px-3.5 py-2.5">
                    <div className="font-semibold text-[#0F172A]">{pl.insurer}</div>
                    <div className="text-[11px] text-[#64748B]">{pl.name}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    {pl.roomRentCap === "none" ? (
                      <span className="rounded bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10.5px] font-semibold text-[#047857]">Any Room</span>
                    ) : (
                      <span className="rounded bg-[#FFF1F2] border border-[#FECDD3] px-2 py-0.5 text-[10.5px] font-semibold text-[#BE123C]">Single AC Cap</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {pl.consumablesIncluded ? (
                      <span className="rounded bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10.5px] font-semibold text-[#047857]">Built-in</span>
                    ) : (
                      <span className="rounded bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]">Add-on</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {pl.coPayPct === 0 ? (
                      <span className="rounded bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10.5px] font-semibold text-[#047857]">0%</span>
                    ) : (
                      <span className="rounded bg-[#FFF1F2] border border-[#FECDD3] px-2 py-0.5 text-[10.5px] font-semibold text-[#BE123C]">{pl.coPayPct}% (61+)</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {pl.restoreSameIllness ? (
                      <span className="rounded bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10.5px] font-semibold text-[#047857]">Yes</span>
                    ) : (
                      <span className="rounded bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]">Diff only</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {/sub-limit|50%/i.test(pl.modernTreatments) ? (
                      <span className="rounded bg-[#FFF1F2] border border-[#FECDD3] px-2 py-0.5 text-[10.5px] font-semibold text-[#BE123C]">Capped</span>
                    ) : (
                      <span className="rounded bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10.5px] font-semibold text-[#047857]">100%</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-mono-num text-[#334155]">{pl.postHospDays}d</td>
                  <td className={`font-mono-num px-3 py-2.5 text-right font-bold ${trapsCount === 0 ? "text-[#047857]" : trapsCount >= 3 ? "text-[#BE123C]" : "text-[#B45309]"}`}>
                    {trapsCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div>
          <h3 className="text-[14px] font-bold text-[#0F172A]">Already hold an existing policy?</h3>
          <p className="text-[12px] text-[#64748B]">
            Audit for hidden room-rent or co-pay clauses. Under IRDAI rules, waiting-period credits port safely.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPort}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#0F766E] transition cursor-pointer"
        >
          <Stethoscope className="h-3.5 w-3.5" /> Launch Port Audit
        </button>
      </div>
    </div>
  );
}
