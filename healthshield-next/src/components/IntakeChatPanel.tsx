"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Mic, MicOff, RotateCcw, Send, Sparkles, Volume2, VolumeX } from "lucide-react";
import { FIELD_LABELS } from "@/lib/format";
import type { ChatAction, ChatMessage, HealthProfile, LangCode } from "@/lib/types";

interface Props {
  messages: ChatMessage[];
  profile: HealthProfile;
  confirmedKeys: Set<string>;
  isStreaming: boolean;
  llmSource: "gemini" | "groq" | "local-fallback";
  onSend: (text: string) => void;
  onAction: (action: ChatAction) => void;
  onLangChange: (lang: LangCode) => void;
  onResetChat: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

function renderMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\n)/g);
  return parts.map((part, i) => {
    if (part === "\n") return <br key={i} />;
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[#0F172A]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

const REAL_MILESTONES = [
  { key: "name", label: "Name" },
  { key: "city", label: "City" },
  { key: "age", label: "Age" },
  { key: "family", label: "Family" },
  { key: "peds", label: "Health" },
  { key: "cover", label: "Cover" }
] as const;

export function IntakeChatPanel({
  messages,
  profile,
  confirmedKeys,
  isStreaming,
  llmSource,
  onSend,
  onAction,
  onLangChange,
  onResetChat,
  inputRef
}: Props) {
  const [input, setInput] = useState("");
  const [recording, setRecording] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const lastSpokenRef = useRef<string | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const speakText = (raw: string, msgId?: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const clean = raw.replace(/\*\*/g, "").replace(/\n+/g, ". ").trim();
    if (!clean) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    const hasDeva = /[\u0900-\u097F]/.test(clean);
    utter.lang = hasDeva || profile.lang === "dev" ? "hi-IN" : "en-IN";
    utter.rate = 1.02;
    utter.onstart = () => setSpeakingId(msgId || null);
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    window.speechSynthesis.speak(utter);
  };

  useEffect(() => {
    if (!ttsEnabled || isStreaming) return;
    const last = [...messages].reverse().find((m) => m.role === "assistant" && m.id !== "welcome" && m.content.trim());
    if (last && last.id !== lastSpokenRef.current) {
      lastSpokenRef.current = last.id;
      speakText(last.content, last.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStreaming, messages, ttsEnabled]);

  useEffect(() => {
    try {
      setTtsEnabled(localStorage.getItem("hs_tts_enabled") === "1");
    } catch {}
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleTts = () => {
    const next = !ttsEnabled;
    setTtsEnabled(next);
    try { localStorage.setItem("hs_tts_enabled", next ? "1" : "0"); } catch {}
    if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
    }
  };

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  const completedCount = REAL_MILESTONES.filter((m) => confirmedKeys.has(m.key)).length;
  const pct = Math.round((completedCount / REAL_MILESTONES.length) * 100);

  const latestSuggestions =
    [...messages].reverse().find((m) => m.role === "assistant" && m.suggestions && m.suggestions.length > 0)
      ?.suggestions || [
      "Mera naam Sikandar, Delhi NCR, age 29",
      "Wife + 1 kid, papa 62 diabetes",
      "HDFC vs Niva Bupa compare karo"
    ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    onSend(trimmed);
  };

  const toggleVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onstart: (() => void) | null;
        onresult: ((ev: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onstart: (() => void) | null;
        onresult: ((ev: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) return;
    if (recording && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    const rec = new SR();
    rec.lang = profile.lang === "dev" ? "hi-IN" : "en-IN";
    rec.interimResults = false;
    rec.onstart = () => setRecording(true);
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript || "";
      if (text.trim()) onSend(text.trim());
    };
    rec.onerror = () => setRecording(false);
    rec.onend = () => setRecording(false);
    recognitionRef.current = rec;
    rec.start();
  };

  return (
    <aside className="no-print flex h-full w-full flex-col border-r border-[#E5E7EB] bg-white lg:w-[348px] xl:w-[368px] shrink-0">
      {/* Slim 56px Enterprise Copilot Header */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E5E7EB] px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[13px] font-semibold tracking-tight text-[#0F172A]">
              Advisory Copilot
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  llmSource === "gemini" ? "bg-[#059669]" : llmSource === "groq" ? "bg-[#D97706]" : "bg-[#0F766E]"
                }`}
                title={llmSource === "gemini" ? "Gemini 2.5 Flash Live" : llmSource === "groq" ? "Groq Llama 3.3 Fallback Live" : "Local Auto-Fill Mode"}
              />
            </div>
            <div className="text-[10.5px] text-[#64748B] leading-none mt-0.5">
              {llmSource === "gemini" ? "Gemini 2.5 Flash · Live" : llmSource === "groq" ? "Groq Llama 3.3 · Fallback" : "Smart Intake · Auto-fill"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={profile.lang}
            onChange={(e) => onLangChange(e.target.value as LangCode)}
            aria-label="Conversation language"
            className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-1.5 py-1 text-[10.5px] font-medium text-[#334155] outline-none hover:border-[#D1D5DB] cursor-pointer"
          >
            <option value="en">EN</option>
            <option value="hi">Hinglish</option>
            <option value="dev">हिंदी</option>
          </select>
          <button
            type="button"
            onClick={toggleTts}
            title={ttsEnabled ? "Auto-speak ON (click to mute)" : "Enable hands-free speak-back (TTS)"}
            className={`rounded-md border p-1.5 transition cursor-pointer ${
              ttsEnabled
                ? "border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]"
                : "border-[#E5E7EB] text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A]"
            }`}
          >
            {ttsEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onResetChat}
            title="New intake session"
            className="rounded-md border border-[#E5E7EB] p-1.5 text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A] transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Real Intake Progress Strip */}
      <div className="border-b border-[#F1F5F9] bg-[#FAFAFB] px-4 py-2">
        <div className="flex items-center justify-between text-[10.5px] font-medium text-[#64748B]">
          <span>Profile intake</span>
          <span className="font-mono-num font-semibold text-[#0F172A]">
            {completedCount}/{REAL_MILESTONES.length} verified
          </span>
        </div>
        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
          <div
            className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
            style={{ width: `${Math.max(pct, completedCount === 0 ? 0 : 10)}%` }}
          />
        </div>
      </div>

      {/* Conversation Feed */}
      <div ref={feedRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`animate-fade-up flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
          >
            {m.role === "assistant" && (
              <div className="mb-1 flex items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  HealthShield AI
                </span>
                {m.content && (
                  <button
                    type="button"
                    onClick={() => (speakingId === m.id ? (window.speechSynthesis.cancel(), setSpeakingId(null)) : speakText(m.content, m.id))}
                    title={speakingId === m.id ? "Stop speaking" : "Listen to reply"}
                    className={`rounded p-0.5 transition cursor-pointer ${
                      speakingId === m.id ? "text-[#0F766E]" : "text-[#94A3B8] hover:text-[#0F172A]"
                    }`}
                  >
                    <Volume2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}
            <div
              className={`max-w-[94%] rounded-xl px-3.5 py-2.5 text-[13px] leading-[1.55] ${
                m.role === "user"
                  ? "bg-[#0F172A] text-white"
                  : "border border-[#E5E7EB] bg-[#F9FAFB] text-[#334155]"
              }`}
            >
              {m.role === "user" ? m.content : renderMarkdown(m.content || "...")}

              {m.filledFields && m.filledFields.length > 0 && (
                <div className="mt-2.5 flex items-center gap-1.5 border-t border-[#E5E7EB] pt-2 text-[11px] font-medium text-[#047857]">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Synced {m.filledFields.map((f) => FIELD_LABELS[f] || f).join(", ")}
                  </span>
                </div>
              )}

              {m.actions && m.actions.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {m.actions.map((a, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onAction(a)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E] transition cursor-pointer"
                    >
                      {a.label}
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {isStreaming && (
          <div className="flex items-center gap-2 text-[11.5px] font-medium text-[#64748B]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E] animate-pulse" />
            Analyzing &amp; updating profile…
          </div>
        )}
      </div>

      {/* Subtle Quick Prompts */}
      <div className="border-t border-[#F1F5F9] px-3.5 pt-2.5 pb-1.5">
        <div className="flex flex-wrap gap-1.5">
          {latestSuggestions.slice(0, 3).map((chip, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isStreaming}
              onClick={() => onSend(chip)}
              className="rounded-md border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] hover:border-[#0F172A] hover:text-[#0F172A] transition disabled:opacity-40 cursor-pointer text-left"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* Clean Composer (padded bottom to avoid Next.js dev badge overlap) */}
      <form onSubmit={handleSubmit} className="p-3 pt-1.5 pb-3.5">
        <div className="flex items-center gap-1.5 rounded-xl border border-[#D1D5DB] bg-white pl-3 pr-1.5 py-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/12">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isStreaming}
            placeholder="Share age, city, family… (press / to focus)"
            className="flex-1 min-w-0 bg-transparent text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none"
          />
          <button
            type="button"
            onClick={toggleVoice}
            title="Voice input"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition cursor-pointer ${
              recording
                ? "mic-live bg-[#0F766E] text-white"
                : "text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            }`}
          >
            {recording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          </button>
          <button
            type="submit"
            disabled={isStreaming || !input.trim()}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-white hover:bg-[#0F766E] disabled:opacity-35 transition cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-1.5 flex justify-end text-[9.5px] text-[#94A3B8]">
          Illustrative demo data · Zero-hallucination scoring
        </div>
      </form>
    </aside>
  );
}
