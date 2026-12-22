"use client";

import React, { useState } from "react";
import { Check, Copy, Download, MessageCircle, Printer, Send } from "lucide-react";
import { CHECKLIST_ITEMS, recommendedCoverL } from "@/lib/engine";
import { clamp, fmtCover, fmtINR } from "@/lib/format";
import type { HealthProfile, RankedPlan, RiderId } from "@/lib/types";

interface Props {
  profile: HealthProfile;
  riders: RiderId[];
  ranked: RankedPlan[];
}

export function TaxApplyView({ profile, riders, ranked }: Props) {
  const top = ranked[0];
  const [regime, setRegime] = useState<"old" | "new">("old");
  const [slab, setSlab] = useState(30);
  const [prevCheck, setPrevCheck] = useState(true);
  const [selfOverride, setSelfOverride] = useState<number | null>(null);
  const [parentPrem, setParentPrem] = useState(28000);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [copiedLink, setCopiedLink] = useState(false);

  // Lead Capture form state
  const [leadName, setLeadName] = useState(profile.name || "");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadSlot, setLeadSlot] = useState("Morning (10 AM – 1 PM)");
  const [leadSaving, setLeadSaving] = useState(false);
  const [leadResult, setLeadResult] = useState<{ refId: string; destination: string } | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);

  const buildShareUrl = () => {
    if (typeof window === "undefined") return "";
    const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ profile, riders }))));
    const url = new URL(window.location.href);
    url.searchParams.set("p", payload);
    return url.toString();
  };

  const handleCopyShareLink = async () => {
    const link = buildShareUrl();
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {}
  };

  const openWhatsApp = () => {
    const link = buildShareUrl();
    const lines = [
      `HealthShield AI — Personalized Health Insurance Summary`,
      `Profile: ${profile.name || "Family"} · ${profile.city} · ${profile.age}y (${profile.adults}A${profile.kids ? ` ${profile.kids}K` : ""}${profile.parents ? ` + ${profile.parents}P` : ""})`,
      `Cover SI: ${fmtCover(profile.coverL)}`,
      top ? `Top Match: ${top.plan.insurer} ${top.plan.name} (${top.score}/100)` : "",
      top ? `Est. Premium: ${fmtINR(top.calc.yearly)}/yr (${fmtINR(top.calc.monthly)}/mo)` : "",
      top ? `CSR: ${top.plan.csr}% · ${top.plan.hospitals.toLocaleString("en-IN")}+ cashless hospitals` : "",
      `Sec 80D Est. Tax Saved: ${fmtINR(taxSaved)}/yr`,
      `View live comparison: ${link}`
    ].filter(Boolean).join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(lines)}`, "_blank", "noopener,noreferrer");
  };

  const submitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadError(null);
    if (leadName.trim().length < 2 || leadPhone.replace(/\D/g, "").length < 8) {
      setLeadError("Please enter valid name and mobile/WhatsApp number.");
      return;
    }
    setLeadSaving(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: leadName.trim(),
          phone: leadPhone.trim(),
          email: leadEmail.trim(),
          slot: leadSlot,
          profile,
          topPlan: top ? `${top.plan.insurer} ${top.plan.name}` : undefined,
          estYearlyINR: top?.calc.yearly
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save proposal");
      setLeadResult({ refId: data.refId, destination: data.destination });
      try {
        const prev = JSON.parse(localStorage.getItem("hs_saved_leads") || "[]");
        prev.unshift({ ...data, name: leadName.trim(), phone: leadPhone.trim(), at: new Date().toISOString() });
        localStorage.setItem("hs_saved_leads", JSON.stringify(prev.slice(0, 10)));
      } catch {}
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setLeadSaving(false);
    }
  };

  const selfPrem = selfOverride ?? (top?.calc.yearly || 18000);
  const selfCap = profile.age >= 60 ? 50000 : 25000;
  const parActive = profile.parents > 0;
  const parCap = profile.parentAge >= 60 ? 50000 : 25000;
  const parUsed = parActive ? parentPrem : 0;

  const selfDed = regime === "old" ? Math.min(selfCap, selfPrem + (prevCheck ? 5000 : 0)) : 0;
  const parDed = regime === "old" && parActive ? Math.min(parCap, parUsed) : 0;
  const totalDed = selfDed + parDed;
  const taxSaved = Math.round(totalDed * (slab / 100) * 1.04);
  const netYearly = Math.max(0, selfPrem + parUsed - taxSaved);
  const doneCount = CHECKLIST_ITEMS.filter((c) => checks[c.id]).length;

  const downloadJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      profile,
      riders,
      recommendedCoverL: recommendedCoverL(profile),
      sec80DSaving: taxSaved,
      topRanked: ranked.slice(0, 5).map((r) => ({
        insurer: r.plan.insurer,
        name: r.plan.name,
        score: r.score,
        estYearly: r.calc.yearly,
        csr: r.plan.csr
      }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "healthshield-summary.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Income Tax Deduction</div>
            <h2 className="mt-0.5 text-[16px] font-bold text-[#0F172A]">Section 80D Tax Savings</h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-[12px]">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-[#64748B]">Tax Regime</span>
              <div className="flex rounded-lg border border-[#E5E7EB] bg-[#F1F5F9] p-0.5 font-medium">
                <button
                  type="button"
                  onClick={() => setRegime("old")}
                  className={`flex-1 rounded-md py-1 cursor-pointer ${regime === "old" ? "bg-white text-[#0F172A] font-semibold shadow-xs" : "text-[#64748B]"}`}
                >
                  Old Regime
                </button>
                <button
                  type="button"
                  onClick={() => setRegime("new")}
                  className={`flex-1 rounded-md py-1 cursor-pointer ${regime === "new" ? "bg-white text-[#0F172A] font-semibold shadow-xs" : "text-[#64748B]"}`}
                >
                  New Regime
                </button>
              </div>
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-[#64748B]">Slab (+4% Cess)</span>
              <select
                value={slab}
                onChange={(e) => setSlab(Number(e.target.value))}
                className="rounded-lg border border-[#D1D5DB] px-2.5 py-1.5 font-medium"
              >
                <option value={5}>5% Slab</option>
                <option value={20}>20% Slab</option>
                <option value={30}>30% Slab</option>
              </select>
            </label>
          </div>

          <div>
            <div className="flex justify-between text-[12px] font-semibold mb-1">
              <span>Self &amp; Family Premium</span>
              <span className="font-mono-num">{fmtINR(selfPrem)}/yr</span>
            </div>
            <input
              type="range"
              min={5000}
              max={80000}
              step={1000}
              value={selfPrem}
              onChange={(e) => setSelfOverride(Number(e.target.value))}
              className="w-full accent-[#0F766E]"
            />
            <div className="mt-1 h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
              <div className="h-full rounded-full bg-[#0F766E]" style={{ width: `${clamp((selfDed / selfCap) * 100, 0, 100)}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-[10.5px] text-[#64748B]">
              <span>Deduction used: <b>{fmtINR(selfDed)}</b></span>
              <span>Cap: {fmtINR(selfCap)}</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[12px] font-semibold mb-1">
              <span>Parents Premium ({parActive ? `${profile.parents}P, ${profile.parentAge}y` : "optional"})</span>
              <span className="font-mono-num">{fmtINR(parUsed)}/yr</span>
            </div>
            <input
              type="range"
              min={0}
              max={80000}
              step={1000}
              disabled={!parActive}
              value={parUsed}
              onChange={(e) => setParentPrem(Number(e.target.value))}
              className="w-full accent-[#0F172A] disabled:opacity-35"
            />
            <div className="mt-1 h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
              <div className="h-full rounded-full bg-[#0F172A]" style={{ width: `${clamp((parDed / parCap) * 100, 0, 100)}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-[10.5px] text-[#64748B]">
              <span>Deduction used: <b>{fmtINR(parDed)}</b></span>
              <span>Cap: {fmtINR(parCap)}</span>
            </div>
          </div>

          <label className="flex items-center gap-2 text-[12px] font-medium text-[#334155] cursor-pointer">
            <input type="checkbox" checked={prevCheck} onChange={(e) => setPrevCheck(e.target.checked)} />
            Include ₹5,000 Preventive Health Checkup (within cap)
          </label>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl bg-[#0F172A] p-5 text-white">
            <div className="font-mono-num text-[10px] uppercase tracking-widest text-slate-400">Annual 80D Tax Saved</div>
            <div className="font-mono-num mt-1.5 text-[36px] font-bold tracking-tight">{fmtINR(taxSaved)}</div>
            <p className="mt-2 text-[12.5px] text-slate-300 leading-relaxed">
              {regime === "new"
                ? "Section 80D deductions are unavailable under the New Tax Regime. Switch to Old Regime to compare."
                : `Total deduction ${fmtINR(totalDed)}. Effective net cost drops to ${fmtINR(netYearly)}/yr (${fmtINR(netYearly / 12)}/mo).`}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Shortlist Export</div>
            {top && (
              <div className="mt-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3">
                <div className="flex items-center justify-between">
                  <strong className="text-[13.5px] text-[#0F172A]">{top.plan.insurer} — {top.plan.name}</strong>
                  <span className="font-mono-num text-[11.5px] font-bold text-[#047857]">{top.score}/100</span>
                </div>
                <div className="mt-1 text-[11.5px] text-[#065F46]">
                  {fmtCover(profile.coverL)} · {fmtINR(top.calc.yearly)}/yr · CSR {top.plan.csr}%
                </div>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#047857] transition cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Share
              </button>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[12px] font-semibold text-[#334155] hover:border-[#0F766E] transition cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" /> {copiedLink ? "Link Copied!" : "Copy Share Link"}
              </button>
              <button
                type="button"
                onClick={downloadJson}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#0F766E] transition cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] px-3 py-2 text-[12px] font-semibold text-[#334155] hover:border-[#0F172A] transition cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" /> PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Save Proposal / Callback Lead Capture */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Lead Capture · Webhook &amp; Supabase Ready
            </div>
            <h3 className="text-[15px] font-bold text-[#0F172A]">Save Proposal &amp; Request Advisor Callback</h3>
          </div>
          {leadResult && (
            <span className="font-mono-num rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#047857]">
              Ref: {leadResult.refId} ({leadResult.destination})
            </span>
          )}
        </div>

        {leadResult ? (
          <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3.5 text-[12.5px] text-[#065F46]">
            <strong>Saved!</strong> Proposal <b>{leadResult.refId}</b> recorded for <b>{leadName}</b> ({leadPhone}) — slot: {leadSlot}.
            <button
              type="button"
              onClick={() => setLeadResult(null)}
              className="ml-3 underline font-semibold cursor-pointer"
            >
              Submit another
            </button>
          </div>
        ) : (
          <form onSubmit={submitLead} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2.5 items-end text-[12px]">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-[#64748B]">Full Name</span>
              <input
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="e.g. Sikandar Kumar"
                className="rounded-lg border border-[#D1D5DB] px-3 py-2 outline-none focus:border-[#0F766E]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-[#64748B]">Mobile / WhatsApp</span>
              <input
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                placeholder="+91 98XXXXXX10"
                className="font-mono-num rounded-lg border border-[#D1D5DB] px-3 py-2 outline-none focus:border-[#0F766E]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-[#64748B]">Email (Optional)</span>
              <input
                type="email"
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
                placeholder="you@domain.com"
                className="rounded-lg border border-[#D1D5DB] px-3 py-2 outline-none focus:border-[#0F766E]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-[#64748B]">Callback Slot</span>
              <select
                value={leadSlot}
                onChange={(e) => setLeadSlot(e.target.value)}
                className="rounded-lg border border-[#D1D5DB] px-2.5 py-2 outline-none focus:border-[#0F766E]"
              >
                <option>Morning (10 AM – 1 PM)</option>
                <option>Afternoon (1 PM – 5 PM)</option>
                <option>Evening (5 PM – 8 PM)</option>
              </select>
            </label>
            <button
              type="submit"
              disabled={leadSaving}
              className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#0F766E] px-4 text-[12px] font-semibold text-white hover:bg-[#115E59] disabled:opacity-50 transition cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" /> {leadSaving ? "Saving…" : "Save"}
            </button>
          </form>
        )}
        {leadError && <div className="mt-2 text-[11.5px] font-medium text-[#BE123C]">{leadError}</div>}
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[14px] font-bold text-[#0F172A]">Pre-Purchase Due Diligence Checklist</h3>
          <span className="font-mono-num rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F172A]">
            {doneCount}/{CHECKLIST_ITEMS.length} done
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {CHECKLIST_ITEMS.map((item) => {
            const done = !!checks[item.id];
            return (
              <div
                key={item.id}
                onClick={() => setChecks((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                className={`flex items-start gap-2.5 rounded-lg border p-3 cursor-pointer transition ${
                  done ? "border-[#A7F3D0] bg-[#ECFDF5]" : "border-[#E5E7EB] bg-white hover:border-[#CBD5E1]"
                }`}
              >
                <div
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    done ? "border-[#047857] bg-[#047857] text-white" : "border-[#CBD5E1] bg-white"
                  }`}
                >
                  {done && <Check className="h-3 w-3" />}
                </div>
                <div>
                  <div className="text-[12px] font-semibold text-[#0F172A]">{item.title}</div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">{item.sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
