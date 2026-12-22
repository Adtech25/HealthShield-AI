"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  Calculator,
  FileSearch,
  Hospital,
  MessageSquare,
  Moon,
  Printer,
  ShieldCheck,
  Stethoscope,
  Sun,
  X
} from "lucide-react";
import { CATALOG, DEFAULT_PROFILE, DEFAULT_RIDERS, rankPlans } from "@/lib/engine";
import { UI_STRINGS } from "@/lib/i18n";
import { IntakeChatPanel } from "./IntakeChatPanel";
import { ProfileFormStrip } from "./ProfileFormStrip";
import { AdvisorView } from "./views/AdvisorView";
import { CompareView } from "./views/CompareView";
import { XrayView } from "./views/XrayView";
import { SimulatorView } from "./views/SimulatorView";
import { HospitalsView } from "./views/HospitalsView";
import { TaxApplyView } from "./views/TaxApplyView";
import { CompareModal } from "./modals/CompareModal";
import { PortAuditModal } from "./modals/PortAuditModal";
import type {
  ChatAction,
  ChatMessage,
  HealthProfile,
  LangCode,
  RiderId,
  RoomKey,
  StepId,
  StreamEvent
} from "@/lib/types";

const STORAGE_KEY = "healthshield_next_enterprise_v2";

const NAV_TABS: { id: StepId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "advisor", label: "Overview", icon: Activity },
  { id: "compare", label: "Compare Plans", icon: BarChart3 },
  { id: "xray", label: "Policy X-Ray", icon: FileSearch },
  { id: "simulator", label: "Bill Simulator", icon: Calculator },
  { id: "hospitals", label: "Hospitals", icon: Hospital },
  { id: "tax", label: "Sec 80D", icon: ShieldCheck }
];

const WELCOME_MSG: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Welcome to **HealthShield AI**. Tell me about your family in English, Hinglish, or Hindi — I'll fill your profile live and rank the best zero-trap health plans.\n\nTo start: **what's your name, city, and age?**",
  suggestions: [
    "Mera naam Sikandar, Delhi NCR, age 29",
    "Mumbai, 32 yrs, wife + 1 kid",
    "Papa 62 diabetes ke liye best plan"
  ]
};

function mapFieldToMilestone(field: string): string | null {
  if (field === "name") return "name";
  if (field === "city") return "city";
  if (field === "age") return "age";
  if (field === "adults" || field === "kids" || field === "parents" || field === "parentAge") return "family";
  if (field === "peds") return "peds";
  if (field === "coverL") return "cover";
  return null;
}

export function HealthShieldApp() {
  const [profile, setProfile] = useState<HealthProfile>(DEFAULT_PROFILE);
  const [riders, setRiders] = useState<RiderId[]>(DEFAULT_RIDERS);
  const [confirmedKeys, setConfirmedKeys] = useState<Set<string>>(new Set());
  const [step, setStep] = useState<StepId>("compare");
  const [pins, setPins] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MSG]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [llmSource, setLlmSource] = useState<"gemini" | "groq" | "local-fallback">("local-fallback");
  const [flashedFields, setFlashedFields] = useState<Set<string>>(new Set());
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [portOpen, setPortOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const chatInputRef = useRef<HTMLInputElement | null>(null);

  const [simScenario, setSimScenario] = useState("bypass");
  const [simRoom, setSimRoom] = useState<RoomKey>("deluxe");
  const [simPlanId, setSimPlanId] = useState("star-comp");
  const [hospInsurer, setHospInsurer] = useState("All");
  const [hydrated, setHydrated] = useState(false);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.profile) setProfile((p) => ({ ...p, ...parsed.profile }));
        if (Array.isArray(parsed.riders)) setRiders(parsed.riders);
        if (Array.isArray(parsed.confirmedKeys)) setConfirmedKeys(new Set(parsed.confirmedKeys));
        if (Array.isArray(parsed.pins)) setPins(parsed.pins);
        if (parsed.step) setStep(parsed.step);
        if (Array.isArray(parsed.messages) && parsed.messages.length) setMessages(parsed.messages);
      }
      // Hydrate from shared WhatsApp URL (?p=base64)
      const params = new URLSearchParams(window.location.search);
      const shared = params.get("p");
      if (shared) {
        const decoded = JSON.parse(decodeURIComponent(escape(atob(shared))));
        if (decoded && decoded.profile) setProfile((p) => ({ ...p, ...decoded.profile }));
        if (decoded && Array.isArray(decoded.riders)) setRiders(decoded.riders);
      }
      const dm = localStorage.getItem("hs_dark_mode") === "1";
      setDarkMode(dm);
      document.documentElement.classList.toggle("dark", dm);
    } catch {}
    setHydrated(true);
  }, []);

  // Global keyboard shortcuts: '/' focuses Copilot input, 'Esc' closes modals/drawers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCompareOpen(false);
        setPortOpen(false);
        setMobileChatOpen(false);
        return;
      }
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (document.activeElement?.tagName || "").toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        e.preventDefault();
        chatInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try { localStorage.setItem("hs_dark_mode", next ? "1" : "0"); } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          profile,
          riders,
          confirmedKeys: Array.from(confirmedKeys),
          pins,
          step,
          messages: messages.slice(-20)
        })
      );
    } catch {}
  }, [hydrated, profile, riders, confirmedKeys, pins, step, messages]);

  const ui = UI_STRINGS[profile.lang] || UI_STRINGS.en;
  const ranked = useMemo(() => rankPlans(profile, riders), [profile, riders]);
  const pinnedPlans = useMemo(
    () => pins.map((id) => ranked.find((r) => r.plan.id === id)).filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [pins, ranked]
  );

  const markConfirmed = (keys: string[]) => {
    if (!keys.length) return;
    setConfirmedKeys((prev) => {
      const next = new Set(prev);
      keys.forEach((k) => next.add(k));
      return next;
    });
  };

  const triggerFlash = (fields: string[]) => {
    if (!fields.length) return;
    setFlashedFields(new Set(fields));
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlashedFields(new Set()), 1500);
  };

  const handleProfileChange = (patch: Partial<HealthProfile>, milestoneKeys?: string[]) => {
    setProfile((prev) => ({ ...prev, ...patch }));
    if (milestoneKeys) markConfirmed(milestoneKeys);
  };

  const handleToggleRider = (id: RiderId) => {
    setRiders((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handlePin = (id: string) => {
    setPins((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const handleAction = (a: ChatAction) => {
    if (a.pinIds && a.pinIds.length) setPins(a.pinIds.slice(0, 4));
    if (a.simRoom) setSimRoom(a.simRoom);
    if (a.simScenario) setSimScenario(a.simScenario);
    if (a.priority) setProfile((p) => ({ ...p, priority: a.priority! }));
    if (a.openCompare) setCompareOpen(true);
    else if (a.openPort) setPortOpen(true);
    else if (a.step) setStep(a.step);
    setMobileChatOpen(false);
  };

  const handleReset = () => {
    setProfile(DEFAULT_PROFILE);
    setRiders(DEFAULT_RIDERS);
    setConfirmedKeys(new Set());
    setPins([]);
    setMessages([WELCOME_MSG]);
  };

  const sendMessage = async (text: string) => {
    const userMsg: ChatMessage = { id: "u-" + Date.now(), role: "user", content: text };
    const botId = "a-" + (Date.now() + 1);
    const botPlaceholder: ChatMessage = { id: botId, role: "assistant", content: "" };

    const historyPayload = messages
      .filter((m) => m.id !== "welcome" && m.content.trim())
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg, botPlaceholder]);
    setIsStreaming(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: historyPayload, profile, riders, currentStep: step })
      });

      if (!res.ok || !res.body) throw new Error("Chat request failed");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          let ev: StreamEvent;
          try {
            ev = JSON.parse(line) as StreamEvent;
          } catch {
            continue;
          }

          if (ev.type === "meta") {
            setLlmSource(ev.source);
          } else if (ev.type === "patch") {
            const { riders: patchRiders, ...profPatch } = ev.patch;
            if (Object.keys(profPatch).length > 0) setProfile((prev) => ({ ...prev, ...profPatch }));
            if (patchRiders) setRiders(patchRiders);
            if (ev.filledFields.length > 0) {
              triggerFlash(ev.filledFields);
              const milestones = ev.filledFields
                .map(mapFieldToMilestone)
                .filter((x): x is string => Boolean(x));
              markConfirmed(milestones);
              setMessages((prev) =>
                prev.map((m) => (m.id === botId ? { ...m, filledFields: ev.filledFields } : m))
              );
            }
            if (ev.pinIds && ev.pinIds.length) setPins(ev.pinIds.slice(0, 4));
            if (ev.navigate) setStep(ev.navigate);
          } else if (ev.type === "delta") {
            setMessages((prev) =>
              prev.map((m) => (m.id === botId ? { ...m, content: m.content + ev.text } : m))
            );
          } else if (ev.type === "suggestions") {
            setMessages((prev) =>
              prev.map((m) => (m.id === botId ? { ...m, suggestions: ev.items, actions: ev.actions } : m))
            );
          }
        }
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === botId ? { ...m, content: "Connection interrupted — please try again." } : m))
      );
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F6F7F9]">
      {/* Left Advisory Copilot Rail */}
      <div className="hidden lg:flex h-full">
        <IntakeChatPanel
          messages={messages}
          profile={profile}
          confirmedKeys={confirmedKeys}
          isStreaming={isStreaming}
          llmSource={llmSource}
          onSend={sendMessage}
          onAction={handleAction}
          onLangChange={(lang: LangCode) => handleProfileChange({ lang })}
          onResetChat={handleReset}
          inputRef={chatInputRef}
        />
      </div>

      {/* Mobile Copilot Drawer */}
      {mobileChatOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setMobileChatOpen(false)} />
          <div className="relative z-10 flex h-full w-full max-w-[380px] flex-col bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileChatOpen(false)}
              className="absolute right-3 top-3 z-20 rounded-md border border-[#E5E7EB] bg-white p-1.5"
            >
              <X className="h-4 w-4" />
            </button>
            <IntakeChatPanel
              messages={messages}
              profile={profile}
              confirmedKeys={confirmedKeys}
              isStreaming={isStreaming}
              llmSource={llmSource}
              onSend={sendMessage}
              onAction={handleAction}
              onLangChange={(lang: LangCode) => handleProfileChange({ lang })}
              onResetChat={handleReset}
            />
          </div>
        </div>
      )}

      {/* Right Main Workspace */}
      <div className="flex flex-1 min-w-0 flex-col h-screen">
        {/* Ultra-Clean 56px Enterprise Top Header */}
        <header className="no-print flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileChatOpen(true)}
              className="flex lg:hidden items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A]"
            >
              <MessageSquare className="h-3.5 w-3.5" /> Copilot
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F766E] text-white">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <span className="text-[14.5px] font-bold tracking-tight text-[#0F172A]">HealthShield</span>
            </div>

            <div className="hidden xl:block h-4 w-px bg-[#E5E7EB]" />

            {/* Clean Inline Underline Tabs */}
            <nav className="hidden md:flex items-center gap-1 h-14 overflow-x-auto [scrollbar-width:none]">
              {NAV_TABS.map((t) => {
                const Icon = t.icon;
                const active = step === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStep(t.id)}
                    className={`relative flex h-14 items-center gap-1.5 px-2.5 text-[12.5px] font-medium whitespace-nowrap transition cursor-pointer ${
                      active ? "text-[#0F172A] font-semibold" : "text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${active ? "text-[#0F766E]" : "text-[#94A3B8]"}`} />
                    {ui.tabs[t.id] || t.label}
                    {active && <span className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-[#0F766E]" />}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPortOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#334155] hover:border-[#0F172A] hover:text-[#0F172A] transition cursor-pointer"
            >
              <Stethoscope className="h-3.5 w-3.5 text-[#0F766E]" />
              {ui.portAudit}
            </button>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0F766E] transition cursor-pointer"
            >
              {ui.compare}
              <span className="font-mono-num rounded bg-white/20 px-1.5 py-0.5 text-[10px] leading-none">
                {pins.length}
              </span>
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#64748B] hover:border-[#0F172A] hover:text-[#0F172A] transition cursor-pointer"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              title="Print report"
              className="hidden sm:inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#64748B] hover:border-[#0F172A] hover:text-[#0F172A] transition cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {/* Mobile Tabs Bar */}
        <div className="no-print flex md:hidden overflow-x-auto border-b border-[#E5E7EB] bg-white px-3 [scrollbar-width:none]">
          {NAV_TABS.map((t) => {
            const active = step === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setStep(t.id)}
                className={`relative shrink-0 px-3 py-2.5 text-[12px] font-medium ${
                  active ? "text-[#0F172A] font-semibold" : "text-[#64748B]"
                }`}
              >
                {ui.tabs[t.id] || t.label}
                {active && <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#0F766E]" />}
              </button>
            );
          })}
        </div>

        {/* Main Workspace Canvas */}
        <main className="flex-1 overflow-y-auto px-4 lg:px-6 py-4">
          <div className="mx-auto max-w-[1120px] space-y-4">
            <ProfileFormStrip
              profile={profile}
              riders={riders}
              flashedFields={flashedFields}
              onProfileChange={handleProfileChange}
              onToggleRider={handleToggleRider}
            />

            {step === "advisor" && (
              <AdvisorView
                profile={profile}
                riders={riders}
                ranked={ranked}
                pins={pins}
                onStep={setStep}
                onPin={handlePin}
                onSimPlan={(id) => {
                  setSimPlanId(id);
                  setStep("simulator");
                }}
              />
            )}

            {step === "compare" && (
              <CompareView
                profile={profile}
                ranked={ranked}
                pins={pins}
                onPin={handlePin}
                onSimPlan={(id) => {
                  setSimPlanId(id);
                  setStep("simulator");
                }}
                onOpenHospitals={(planId) => {
                  setHospInsurer(planId);
                  setStep("hospitals");
                }}
              />
            )}

            {step === "xray" && <XrayView ranked={ranked} onOpenPort={() => setPortOpen(true)} />}

            {step === "simulator" && (
              <SimulatorView
                profile={profile}
                riders={riders}
                ranked={ranked}
                scenarioId={simScenario}
                roomKey={simRoom}
                selectedPlanId={simPlanId}
                onScenarioChange={(id, defRoom) => {
                  setSimScenario(id);
                  setSimRoom(defRoom);
                }}
                onRoomChange={setSimRoom}
                onSelectPlan={setSimPlanId}
              />
            )}

            {step === "hospitals" && <HospitalsView initialInsurer={hospInsurer} />}

            {step === "tax" && <TaxApplyView profile={profile} riders={riders} ranked={ranked} />}

            <footer className="pt-2 pb-6 text-center text-[11px] text-[#94A3B8] space-y-1.5">
              <div className="inline-flex flex-wrap items-center justify-center gap-2">
                <span className="font-mono-num rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-semibold text-[#047857]">
                  IRDAI FY 2024–25 {CATALOG.dataStatus === "verified" ? "Verified Ratios" : "Updated"} · {CATALOG.updatedAt}
                </span>
                <span className="rounded-full border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                  Privacy: PEDs &amp; PDFs processed transiently · Never stored
                </span>
                <a href="/admin" className="rounded-full border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#0F172A] hover:border-[#0F766E]">
                  Admin Leads ↗
                </a>
              </div>
              <div>{CATALOG.disclaimer}</div>
            </footer>
          </div>
        </main>
      </div>

      <CompareModal
        open={compareOpen}
        pinnedPlans={pinnedPlans}
        onClose={() => setCompareOpen(false)}
        onClearPins={() => setPins([])}
      />

      <PortAuditModal open={portOpen} topPlan={ranked[0]} onClose={() => setPortOpen(false)} />
    </div>
  );
}
