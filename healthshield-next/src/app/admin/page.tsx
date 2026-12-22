"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, ExternalLink, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import { fmtINR } from "@/lib/format";

interface SavedLead {
  refId: string;
  name: string;
  phone: string;
  email?: string;
  slot?: string;
  destination?: string;
  dest?: string;
  topPlan?: string;
  estYearlyINR?: number;
  at?: string;
}

interface StatusInfo {
  ok: boolean;
  geminiConfigured: boolean;
  mode: string;
  leadsDestination: string;
  plansCount: number;
  hospitalsCount: number;
  catalogUpdatedAt: string;
}

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<SavedLead[]>([]);
  const [status, setStatus] = useState<StatusInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const local = JSON.parse(localStorage.getItem("hs_saved_leads") || "[]");
      setLeads(Array.isArray(local) ? local : []);
    } catch {
      setLeads([]);
    }
    try {
      const stRes = await fetch("/api/status", { cache: "no-store" });
      if (stRes.ok) setStatus(await stRes.json());
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = leads.filter((l) =>
    `${l.name} ${l.phone} ${l.refId} ${l.topPlan || ""}`.toLowerCase().includes(search.toLowerCase())
  );

  const exportCsv = () => {
    const header = ["Ref ID", "Name", "Phone", "Slot", "Destination", "Saved At"];
    const rows = filtered.map((l) => [
      l.refId || "",
      `"${(l.name || "").replace(/"/g, '""')}"`,
      `"${(l.phone || "").replace(/"/g, '""')}"`,
      `"${(l.slot || "").replace(/"/g, '""')}"`,
      l.destination || l.dest || "local",
      l.at || ""
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `healthshield-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const clearLocal = () => {
    if (!confirm("Clear locally cached proposals in this browser? (Google Sheet rows remain safe.)")) return;
    localStorage.removeItem("hs_saved_leads");
    setLeads([]);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F172A]">
      <header className="border-b border-[#E5E7EB] bg-white px-5 py-3.5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#0F172A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> App
            </Link>
            <div>
              <h1 className="text-base font-bold tracking-tight flex items-center gap-1.5">
                <ShieldCheck className="h-4.5 w-4.5 text-[#0F766E]" />
                HealthShield Leads Mini-Dashboard
              </h1>
              <p className="text-[11px] text-[#64748B]">
                Live backend health, browser-saved proposals &amp; CSV export
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold hover:border-[#0F172A] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={!filtered.length}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-45 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-5 py-6">
        {/* System Health Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">Gemini AI</div>
            <div className={`mt-1 text-base font-bold ${status?.geminiConfigured ? "text-[#047857]" : "text-[#B45309]"}`}>
              {status ? (status.geminiConfigured ? "Live Connected" : "Local Fallback") : "Checking…"}
            </div>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">Leads Destination</div>
            <div className="mt-1 text-base font-bold uppercase text-[#0F172A]">
              {status?.leadsDestination || "—"}
            </div>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">Verified Catalog</div>
            <div className="font-mono-num mt-1 text-base font-bold text-[#0F172A]">
              {status ? `${status.plansCount} plans · ${status.hospitalsCount} hosp` : "—"}
            </div>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">Cached Proposals</div>
            <div className="font-mono-num mt-1 text-base font-bold text-[#0F766E]">{leads.length}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-4 py-3 text-xs text-[#115E59]">
          <span>
            <strong>Central CRM Note:</strong> Full cross-device leads are stored directly in your connected{" "}
            <b>Google Sheet / Supabase</b> (when <code>leadsDestination</code> is <code>webhook</code> or <code>supabase</code>).
            Below lists proposals submitted from this browser.
          </span>
          <a
            href="/api/status"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold underline"
          >
            /api/status <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* Leads Table */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, ref ID…"
              className="w-full sm:w-72 rounded-lg border border-[#D1D5DB] px-3 py-1.5 text-xs outline-none focus:border-[#0F766E]"
            />
            {leads.length > 0 && (
              <button
                type="button"
                onClick={clearLocal}
                className="inline-flex items-center gap-1 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#BE123C] cursor-pointer"
              >
                <Trash2 className="h-3 w-3" /> Clear Browser Cache
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#64748B]">
              No proposals submitted from this browser yet. Open <b>80D &amp; Apply</b> tab and save a test proposal!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F9FAFB] text-left font-mono-num text-[10px] uppercase tracking-wider text-[#64748B]">
                    <th className="border-b border-[#E5E7EB] px-4 py-2.5">Ref ID</th>
                    <th className="border-b border-[#E5E7EB] px-3 py-2.5">Name</th>
                    <th className="border-b border-[#E5E7EB] px-3 py-2.5">Phone</th>
                    <th className="border-b border-[#E5E7EB] px-3 py-2.5">Slot</th>
                    <th className="border-b border-[#E5E7EB] px-3 py-2.5">Destination</th>
                    <th className="border-b border-[#E5E7EB] px-3 py-2.5">Est. Yearly</th>
                    <th className="border-b border-[#E5E7EB] px-3 py-2.5">Saved At</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((l, i) => (
                    <tr key={`${l.refId}-${i}`} className="border-b border-[#F1F5F9] last:border-b-0 hover:bg-[#FAFAFB]">
                      <td className="font-mono-num px-4 py-2.5 font-bold text-[#0F766E]">{l.refId}</td>
                      <td className="px-3 py-2.5 font-semibold">{l.name}</td>
                      <td className="font-mono-num px-3 py-2.5">{l.phone}</td>
                      <td className="px-3 py-2.5 text-[#475569]">{l.slot || "—"}</td>
                      <td className="px-3 py-2.5">
                        <span className="rounded bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[10px] font-bold text-[#047857]">
                          {l.destination || l.dest || "local"}
                        </span>
                      </td>
                      <td className="font-mono-num px-3 py-2.5">{l.estYearlyINR ? fmtINR(l.estYearlyINR) : "—"}</td>
                      <td className="font-mono-num px-3 py-2.5 text-[#64748B]">
                        {l.at ? new Date(l.at).toLocaleString("en-IN") : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
