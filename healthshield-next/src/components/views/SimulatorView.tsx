"use client";

import React, { useState } from "react";
import { AlertCircle } from "lucide-react";
import { CATALOG, simulateClaim } from "@/lib/engine";
import { fmtCompact, fmtCover, fmtINR } from "@/lib/format";
import type { HealthProfile, RankedPlan, RiderId, RoomKey } from "@/lib/types";

interface Props {
  profile: HealthProfile;
  riders: RiderId[];
  ranked: RankedPlan[];
  scenarioId: string;
  roomKey: RoomKey;
  selectedPlanId: string;
  onScenarioChange: (id: string, defaultRoom: RoomKey) => void;
  onRoomChange: (r: RoomKey) => void;
  onSelectPlan: (id: string) => void;
}

export function SimulatorView({
  profile,
  riders,
  ranked,
  scenarioId,
  roomKey,
  selectedPlanId,
  onScenarioChange,
  onRoomChange,
  onSelectPlan
}: Props) {
  const [customBill, setCustomBill] = useState<number | null>(null);
  const activeScen = CATALOG.claimScenarios.find((s) => s.id === scenarioId) || CATALOG.claimScenarios[0];

  const sims = ranked
    .map((item) => ({
      item,
      sim: simulateClaim(item.plan, item.calc, profile, riders, scenarioId, roomKey, customBill)
    }))
    .sort((a, b) => a.sim.youPay - b.sim.youPay);

  const best = sims[0];
  const worst = sims[sims.length - 1];
  const selected = sims.find((s) => s.item.plan.id === selectedPlanId) || worst;
  const diffSave = Math.max(0, worst.sim.youPay - best.sim.youPay);

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Payout Modeling Engine</div>
            <h2 className="mt-0.5 text-[16px] font-bold text-[#0F172A]">Hospital Bill Payout Simulator</h2>
            <p className="text-[12px] text-[#64748B]">
              Models insurer payout vs out-of-pocket deductions including room-rent proportionate penalties.
            </p>
          </div>
          <span className="font-mono-num rounded-md border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-1 text-[11px] font-semibold text-[#0F766E]">
            Active SI: {fmtCover(profile.coverL)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {CATALOG.claimScenarios.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                setCustomBill(null);
                onScenarioChange(sc.id, sc.defaultRoom);
              }}
              className={`rounded-lg border p-3 text-left transition cursor-pointer ${
                scenarioId === sc.id
                  ? "border-[#0F766E] bg-[#F0FDFA] ring-1 ring-[#0F766E]/20"
                  : "border-[#E5E7EB] bg-white hover:border-[#CBD5E1]"
              }`}
            >
              <div className="text-[12px] font-semibold text-[#0F172A] leading-snug">{sc.title}</div>
              <div className="font-mono-num mt-1 text-[11.5px] font-bold text-[#0F766E]">{fmtCompact(sc.totalBill)}</div>
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#F1F5F9] pt-4 items-end">
          <div>
            <div className="text-[11px] font-semibold text-[#64748B] mb-1.5">Room Category</div>
            <div className="flex rounded-lg border border-[#E5E7EB] bg-[#F1F5F9] p-0.5 text-[11.5px] font-medium">
              {(Object.keys(CATALOG.roomTypes) as RoomKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => onRoomChange(k)}
                  className={`flex-1 rounded-md py-1.5 px-1 transition cursor-pointer ${
                    roomKey === k ? "bg-white text-[#0F172A] font-semibold shadow-xs" : "text-[#64748B]"
                  }`}
                >
                  {CATALOG.roomTypes[k].label.split(" ")[0]} · ₹{(CATALOG.roomTypes[k].dailyRate / 1000).toFixed(1)}k
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[11px] font-semibold text-[#64748B] mb-1.5">
              <span>Base Procedure Bill</span>
              <span className="font-mono-num text-[#0F172A]">
                {fmtINR(customBill || activeScen.totalBill)} → Adj: {fmtINR(selected.sim.totalBill)}
              </span>
            </div>
            <input
              type="range"
              min={100000}
              max={3000000}
              step={50000}
              value={customBill || activeScen.totalBill}
              onChange={(e) => setCustomBill(Number(e.target.value))}
              className="w-full accent-[#0F766E]"
            />
          </div>
        </div>
      </div>

      <div
        className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[12.5px] ${
          diffSave > 100000
            ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
            : "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
        }`}
      >
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
        <div>
          <strong>Payout Gap:</strong> On a <b>{fmtINR(selected.sim.totalBill)}</b> bill,{" "}
          <b>{best.item.plan.insurer} {best.item.plan.name}</b> leaves{" "}
          <b>{fmtINR(best.sim.youPay)}</b> out of pocket — saving <b>{fmtINR(diffSave)}</b> vs{" "}
          <b>{worst.item.plan.insurer} {worst.item.plan.name}</b> ({fmtINR(worst.sim.youPay)} OOP).
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-[14px] font-bold text-[#0F172A]">Coverage Split by Policy (click row for receipt)</h3>
          <div className="flex flex-wrap gap-3 text-[11px] text-[#64748B]">
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-xs bg-[#0F766E]" />Insurer Pays</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-xs bg-[#D97706]" />Consumables</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-xs bg-[#BE123C]" />Room Penalty / Cap</span>
          </div>
        </div>
        <div className="space-y-1">
          {sims.map(({ item, sim }) => {
            const pPaid = (sim.insurerPays / (sim.totalBill || 1)) * 100;
            const pCons = (sim.consumablesOOP / (sim.totalBill || 1)) * 100;
            const pPen = (sim.otherPenalty / (sim.totalBill || 1)) * 100;
            return (
              <div
                key={item.plan.id}
                onClick={() => onSelectPlan(item.plan.id)}
                className={`grid grid-cols-1 sm:grid-cols-[165px_1fr_124px] items-center gap-2.5 rounded-lg border px-3 py-2 cursor-pointer transition ${
                  selected.item.plan.id === item.plan.id
                    ? "border-[#CBD5E1] bg-[#F8FAFC]"
                    : "border-transparent hover:bg-[#FAFAFB]"
                }`}
              >
                <div>
                  <div className="text-[12px] font-semibold text-[#0F172A]">{item.plan.insurer}</div>
                  <div className="text-[10.5px] text-[#64748B]">{item.plan.name}</div>
                </div>
                <div className="flex h-4.5 overflow-hidden rounded-md bg-[#F1F5F9]">
                  <div className="bg-[#0F766E] transition-all duration-300" style={{ width: `${pPaid}%` }} />
                  <div className="bg-[#D97706] transition-all duration-300" style={{ width: `${pCons}%` }} />
                  <div className="bg-[#BE123C] transition-all duration-300" style={{ width: `${pPen}%` }} />
                </div>
                <div className="text-right font-mono-num">
                  <div className={`text-[11.5px] font-bold ${sim.youPay === 0 ? "text-[#047857]" : sim.youPay > 100000 ? "text-[#BE123C]" : "text-[#B45309]"}`}>
                    OOP {fmtCompact(sim.youPay)}
                  </div>
                  <div className="text-[10px] text-[#64748B]">{sim.payPct}% covered</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Itemized Breakdown</div>
            <h3 className="mt-0.5 text-[15px] font-bold text-[#0F172A]">
              {selected.item.plan.insurer} {selected.item.plan.name} · {fmtINR(selected.sim.totalBill)}
            </h3>
            <p className="text-[11.5px] text-[#64748B]">
              {selected.sim.roomReason} {selected.sim.matNote && <b>· {selected.sim.matNote}</b>}
            </p>
          </div>
          <span
            className={`font-mono-num rounded-md border px-3 py-1 text-[12px] font-bold ${
              selected.sim.youPay === 0
                ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                : selected.sim.youPay > 100000
                ? "border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]"
                : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
            }`}
          >
            Out of Pocket: {fmtINR(selected.sim.youPay)}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12px]">
          <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
            <div className="text-[#64748B] font-medium">Room + ICU + OT</div>
            <div className="font-mono-num mt-1 text-[15px] font-bold text-[#0F172A]">
              {fmtINR(selected.sim.parts.roomPart + selected.sim.parts.icuPart)}
            </div>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
            <div className="text-[#64748B] font-medium">Doctor / Surgeon + Meds</div>
            <div className="font-mono-num mt-1 text-[15px] font-bold text-[#0F172A]">
              {fmtINR(selected.sim.parts.docPart + selected.sim.parts.pharmPart)}
            </div>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3 font-mono-num leading-relaxed text-[11.5px]">
            Consumables OOP: <b>{fmtINR(selected.sim.consumablesOOP)}</b><br />
            Room Penalty: <b className={selected.sim.roomPenalty ? "text-[#BE123C]" : ""}>{fmtINR(selected.sim.roomPenalty)}</b><br />
            Co-pay/SI/Mat: <b>{fmtINR(selected.sim.coPayAmt + selected.sim.siShortfall + selected.sim.matPenalty)}</b>
          </div>
        </div>
      </div>
    </div>
  );
}
