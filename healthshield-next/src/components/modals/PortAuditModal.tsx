"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import type { RankedPlan } from "@/lib/types";

interface Props {
  open: boolean;
  topPlan?: RankedPlan;
  onClose: () => void;
}

export function PortAuditModal({ open, topPlan, onClose }: Props) {
  const [years, setYears] = useState(3);
  const [room, setRoom] = useState("yes");
  const [copay, setCopay] = useState("yes");
  const [cons, setCons] = useState("no");
  const [claim, setClaim] = useState("no");
  const [checked, setChecked] = useState(false);

  if (!open) return null;

  const issues: string[] = [];
  if (room === "yes") issues.push("Room-rent cap triggers 35–45% proportionate deductions on big claims.");
  if (room === "unsure") issues.push("Verify 'Room Rent Limit' in your current policy schedule.");
  if (copay === "yes") issues.push("Mandatory co-pay forces 10–20% out-of-pocket on every hospitalization.");
  if (cons === "no") issues.push("Missing consumables cover adds 10–15% non-payable bills out of pocket.");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E8E1DC] px-5 py-3.5">
          <div>
            <h3 className="text-base font-extrabold text-[#1F181B]">🩺 Existing Policy Health Check &amp; Port Audit</h3>
            <p className="text-xs text-[#6C6065]">Check whether to keep or port with IRDAI waiting-period credits intact.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-[#E8E1DC] p-1.5 hover:bg-[#FAF8F6] cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-[#6C6065]">Years held continuously</span>
              <input
                type="number"
                min={0}
                max={25}
                value={years}
                onChange={(e) => setYears(Number(e.target.value) || 0)}
                className="font-mono-num rounded-lg border border-[#D9CEC7] px-3 py-2 font-semibold"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-[#6C6065]">Room Rent Cap?</span>
              <select value={room} onChange={(e) => setRoom(e.target.value)} className="rounded-lg border border-[#D9CEC7] px-3 py-2 font-semibold">
                <option value="yes">Yes (1% SI / Single AC cap)</option>
                <option value="no">No room-rent limit</option>
                <option value="unsure">Not sure</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-[#6C6065]">Mandatory Co-pay?</span>
              <select value={copay} onChange={(e) => setCopay(e.target.value)} className="rounded-lg border border-[#D9CEC7] px-3 py-2 font-semibold">
                <option value="yes">Yes (10%–20%)</option>
                <option value="no">No co-pay (0%)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-[#6C6065]">Consumables covered?</span>
              <select value={cons} onChange={(e) => setCons(e.target.value)} className="rounded-lg border border-[#D9CEC7] px-3 py-2 font-semibold">
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-semibold text-[#6C6065]">Active major claim in last 12 months?</span>
              <select value={claim} onChange={(e) => setClaim(e.target.value)} className="rounded-lg border border-[#D9CEC7] px-3 py-2 font-semibold">
                <option value="no">No</option>
                <option value="yes">Yes (ongoing treatment)</option>
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={() => setChecked(true)}
            className="w-full rounded-xl bg-[#0F172A] py-2.5 text-sm font-semibold text-white hover:bg-[#0F766E] transition cursor-pointer"
          >
            Run Instant Port Verdict →
          </button>

          {checked && (
            <div
              className={`rounded-xl border p-4 text-xs leading-relaxed ${
                issues.length >= 2
                  ? "border-[#EED5B1] bg-[#FDF3E4] text-[#6E4108]"
                  : issues.length === 1
                  ? "border-[#D4E1F1] bg-[#EEF3FA] text-[#14477D]"
                  : "border-[#BFE3D8] bg-[#EDF8F4] text-[#084E3F]"
              }`}
            >
              <div className="text-sm font-extrabold mb-1.5">
                {issues.length >= 2
                  ? claim === "yes"
                    ? "⚠️ Upgrade carefully (Active claim risk)"
                    : "🚨 Strong Candidate to PORT before next renewal"
                  : issues.length === 1
                  ? "💡 Consider upgrading / adding riders"
                  : "✅ Looks solid — Keep your policy!"}
              </div>
              {issues.length > 0 && (
                <ul className="list-disc pl-5 space-y-0.5 mb-2">
                  {issues.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              )}
              <p>
                <strong>IRDAI Portability:</strong> Apply 45–60 days before renewal so your <strong>{years} yrs</strong> of waiting-period credits transfer safely.
                {topPlan && issues.length > 0 && (
                  <>
                    {" "}Top zero-trap match: <strong>{topPlan.plan.insurer} {topPlan.plan.name} ({topPlan.score}/100)</strong>.
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
