"use client";

import React, { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, FileUp, Loader2, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { fmtINR } from "@/lib/format";
import type { PolicyXrayResult } from "@/app/api/xray-pdf/route";

export function PdfXrayCard() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [result, setResult] = useState<PolicyXrayResult | null>(null);
  const [consent, setConsent] = useState(true);

  const runAnalysis = async (formData: FormData) => {
    setLoading(true);
    setError(null);
    setNote(null);
    try {
      const res = await fetch("/api/xray-pdf", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      setResult(data.analysis);
      setSource(data.source);
      setNote(data.note || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze PDF");
    } finally {
      setLoading(false);
    }
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!consent) {
      setError("Please check the privacy consent box before uploading a personal policy PDF.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please upload a valid .pdf policy document.");
      return;
    }
    const fd = new FormData();
    fd.append("file", file);
    runAnalysis(fd);
  };

  const runSample = (sampleKey: string) => {
    const fd = new FormData();
    fd.append("sample", sampleKey);
    runAnalysis(fd);
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3.5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-[#F0FDFA] border border-[#99F6E4] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
            AI Feature #1 · Multimodal PDF Audit
          </div>
          <h2 className="mt-1.5 text-[16px] font-bold text-[#0F172A]">
            Upload Existing Policy PDF → Instant AI X-Ray &amp; Port Verdict
          </h2>
          <p className="text-[12px] text-[#64748B]">
            Drop your insurer&apos;s policy PDF to extract room-rent caps, co-pay, consumables, sub-limits &amp; estimated ₹12L claim leakage.
          </p>
        </div>
        {result && (
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setNote(null);
              setSource(null);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] px-2.5 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
          >
            <X className="h-3 w-3" /> Clear audit
          </button>
        )}
      </div>

      {/* Dropzone */}
      {!result && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
            dragging
              ? "border-[#0F766E] bg-[#F0FDFA]"
              : "border-[#CBD5E1] bg-[#F9FAFB] hover:border-[#0F766E]"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          {loading ? (
            <div className="flex flex-col items-center gap-2 py-3 text-[#0F766E]">
              <Loader2 className="h-7 w-7 animate-spin" />
              <div className="text-[13px] font-semibold">Scanning policy clauses &amp; exclusions…</div>
              <div className="text-[11px] text-[#64748B]">Checking room-rent caps, co-pay, consumables &amp; sub-limits</div>
            </div>
          ) : (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-[#E5E7EB] text-[#0F766E] shadow-xs">
                <FileUp className="h-5 w-5" />
              </div>
              <div className="mt-2.5 text-[13px] font-semibold text-[#0F172A]">
                Drop your health policy PDF here, or{" "}
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="text-[#0F766E] underline underline-offset-2 hover:text-[#115E59] cursor-pointer"
                >
                  browse file
                </button>
              </div>
              <div className="mt-1 text-[11px] text-[#64748B]">
                Max 10 MB · Processed server-side via Gemini 2.5 Flash (never stored)
              </div>

              <label className="mt-3 inline-flex items-center gap-2 text-[11px] text-[#475569] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="accent-[#0F766E]"
                />
                <span>I consent to sending this PDF to Gemini AI for one-time clause extraction (not stored).</span>
              </label>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <span className="text-[10.5px] font-medium text-[#94A3B8]">Or try instant sample audit:</span>
                <button
                  type="button"
                  onClick={() => runSample("legacy")}
                  className="inline-flex items-center gap-1 rounded-md border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-1 text-[11px] font-semibold text-[#BE123C] hover:bg-[#FFE4E6] cursor-pointer"
                >
                  <FileText className="h-3 w-3" /> Old 1% Cap Policy
                </button>
                <button
                  type="button"
                  onClick={() => runSample("copay")}
                  className="inline-flex items-center gap-1 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-semibold text-[#B45309] hover:bg-[#FEF3C7] cursor-pointer"
                >
                  <FileText className="h-3 w-3" /> 10% Co-pay Policy
                </button>
                <button
                  type="button"
                  onClick={() => runSample("modern")}
                  className="inline-flex items-center gap-1 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857] hover:bg-[#D1FAE5] cursor-pointer"
                >
                  <FileText className="h-3 w-3" /> Zero-Trap Modern Policy
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="mt-3 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-[12px] font-medium text-[#BE123C]">
          {error}
        </div>
      )}

      {note && (
        <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[11.5px] text-[#475569]">
          {note}
        </div>
      )}

      {/* Results Scorecard */}
      {result && (
        <div className="space-y-4 animate-fade-up">
          <div
            className={`grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 rounded-xl border p-4 ${
              result.verdict === "PORT"
                ? "border-[#FECDD3] bg-[#FFF1F2]"
                : result.verdict === "UPGRADE"
                ? "border-[#FDE68A] bg-[#FFFBEB]"
                : "border-[#A7F3D0] bg-[#ECFDF5]"
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {result.verdict === "KEEP" ? (
                  <ShieldCheck className="h-4.5 w-4.5 text-[#047857]" />
                ) : (
                  <ShieldAlert className={`h-4.5 w-4.5 ${result.verdict === "PORT" ? "text-[#BE123C]" : "text-[#B45309]"}`} />
                )}
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#334155]">
                  {result.verdict} · {result.insurerName} · {result.sumInsured}
                </span>
                <span className="rounded bg-white/80 px-1.5 py-0.5 font-mono-num text-[9.5px] font-semibold text-[#64748B]">
                  {source === "gemini" ? "Gemini PDF Scan" : "Sample Demo Audit"}
                </span>
              </div>
              <h3 className="mt-1 text-[16px] font-bold text-[#0F172A]">{result.verdictTitle}</h3>
              <p className="mt-0.5 text-[12px] text-[#334155]">{result.policyName}</p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">Est. Loss on ₹12L Bill</div>
                <div className={`font-mono-num text-[20px] font-bold ${result.estimatedClaimLossOn12L > 0 ? "text-[#BE123C]" : "text-[#047857]"}`}>
                  {fmtINR(result.estimatedClaimLossOn12L)}
                </div>
              </div>
              <div className="flex h-14 w-14 flex-col items-center justify-center rounded-xl bg-white border border-[#E5E7EB] shadow-xs">
                <span className="font-mono-num text-[18px] font-bold leading-none text-[#0F172A]">{result.overallScore}</span>
                <span className="text-[9px] font-semibold text-[#64748B]">/100</span>
              </div>
            </div>
          </div>

          {/* Extracted Clauses */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {result.clauses.map((c) => (
              <div key={c.name} className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#0F172A]">{c.name}</span>
                  {c.status === "safe" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#047857] shrink-0" />
                  ) : (
                    <AlertTriangle className={`h-3.5 w-3.5 shrink-0 ${c.status === "trap" ? "text-[#BE123C]" : "text-[#B45309]"}`} />
                  )}
                </div>
                <div
                  className={`mt-1 font-semibold ${
                    c.status === "safe" ? "text-[#047857]" : c.status === "trap" ? "text-[#BE123C]" : "text-[#B45309]"
                  }`}
                >
                  {c.value}
                </div>
                <p className="mt-1 text-[11px] text-[#64748B] leading-snug">{c.impact}</p>
              </div>
            ))}
          </div>

          {/* Findings + Recommended Next Step */}
          <div className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] p-4 text-[12px]">
            <div className="font-bold text-[#0F172A] mb-1.5">Key Audit Findings &amp; Action Plan</div>
            <ul className="list-disc pl-5 space-y-1 text-[#334155]">
              {result.keyFindings.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <div className="mt-2.5 border-t border-[#E5E7EB] pt-2.5 font-semibold text-[#0F766E]">
              Recommended: {result.recommendedAction}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
