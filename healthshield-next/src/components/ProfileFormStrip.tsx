"use client";

import React, { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { CATALOG, PED_LIST, recommendedCoverL, RIDER_DEFS } from "@/lib/engine";
import { fmtCover } from "@/lib/format";
import type { HealthProfile, PedId, PriorityId, RiderId } from "@/lib/types";

interface Props {
  profile: HealthProfile;
  riders: RiderId[];
  flashedFields: Set<string>;
  onProfileChange: (patch: Partial<HealthProfile>, markConfirmed?: string[]) => void;
  onToggleRider: (id: RiderId) => void;
}

export function ProfileFormStrip({
  profile,
  riders,
  flashedFields,
  onProfileChange,
  onToggleRider
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const recL = recommendedCoverL(profile);
  const flash = (key: string) => (flashedFields.has(key) ? "field-flash" : "");

  const togglePed = (id: PedId) => {
    if (id === "none") {
      onProfileChange({ peds: ["none"] }, ["peds"]);
      return;
    }
    const base = profile.peds.filter((x) => x !== "none");
    const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
    onProfileChange({ peds: next.length ? next : ["none"] }, ["peds"]);
  };

  const pedSummary = profile.peds.includes("none")
    ? "No PEDs"
    : profile.peds.map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(", ");

  return (
    <section className="no-print rounded-xl border border-[#E5E7EB] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      {/* Compact Single-Line Context Ribbon (keeps content above the fold!) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] mr-1">
            Profile
          </span>
          {profile.name && (
            <span className={`rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 font-semibold text-[#0F172A] ${flash("name")}`}>
              {profile.name}
            </span>
          )}
          <span className={`rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 font-medium text-[#334155] ${flash("city")}`}>
            {profile.city}
          </span>
          <span className={`font-mono-num rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 font-medium text-[#334155] ${flash("age")}`}>
            {profile.age}y
          </span>
          <span className={`font-mono-num rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 font-medium text-[#334155] ${flash("adults")} ${flash("kids")} ${flash("parents")}`}>
            {profile.adults}A{profile.kids > 0 ? ` · ${profile.kids}K` : ""}
            {profile.parents > 0 ? ` · ${profile.parents}P (${profile.parentAge}y)` : ""}
          </span>
          <span className={`font-mono-num rounded-md border border-[#99F6E4] bg-[#F0FDFA] px-2 py-0.5 font-semibold text-[#0F766E] ${flash("coverL")}`}>
            {fmtCover(profile.coverL)} Cover
          </span>
          <span className={`rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 font-medium ${profile.peds.includes("none") ? "text-[#64748B]" : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"} ${flash("peds")}`}>
            {pedSummary}
          </span>
          {riders.length > 0 && (
            <span className={`rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 font-medium text-[#475569] ${flash("riders")}`}>
              {riders.length} add-on{riders.length > 1 ? "s" : ""}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition cursor-pointer ${
            expanded
              ? "border-[#0F172A] bg-[#0F172A] text-white"
              : "border-[#E5E7EB] bg-white text-[#334155] hover:border-[#0F172A] hover:text-[#0F172A]"
          }`}
        >
          {expanded ? <X className="h-3.5 w-3.5" /> : <SlidersHorizontal className="h-3.5 w-3.5" />}
          {expanded ? "Done" : "Edit parameters"}
        </button>
      </div>

      {/* Collapsible Full Parameter Editor */}
      {expanded && (
        <div className="border-t border-[#E5E7EB] bg-[#FAFAFB] px-4 py-3.5 space-y-3 rounded-b-xl">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[10.5px] font-medium text-[#64748B]">Name</span>
              <input
                value={profile.name}
                onChange={(e) => onProfileChange({ name: e.target.value }, ["name"])}
                placeholder="Your name"
                className={`rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#0F172A] outline-none focus:border-[#0F766E] ${flash("name")}`}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10.5px] font-medium text-[#64748B]">City</span>
              <select
                value={profile.city}
                onChange={(e) => onProfileChange({ city: e.target.value }, ["city"])}
                className={`rounded-lg border border-[#D1D5DB] bg-white px-2 py-1.5 text-[12px] font-medium text-[#0F172A] outline-none focus:border-[#0F766E] ${flash("city")}`}
              >
                {CATALOG.cities.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} (Tier {c.tier})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10.5px] font-medium text-[#64748B]">Eldest Adult Age</span>
              <input
                type="number"
                min={18}
                max={80}
                value={profile.age}
                onChange={(e) =>
                  onProfileChange({ age: Math.max(18, Math.min(80, Number(e.target.value) || 30)) }, ["age"])
                }
                className={`font-mono-num rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#0F172A] outline-none focus:border-[#0F766E] ${flash("age")}`}
              />
            </label>

            <div className="flex flex-col gap-1">
              <span className="text-[10.5px] font-medium text-[#64748B]">Adults / Kids</span>
              <div className="flex gap-1">
                <select
                  value={profile.adults}
                  onChange={(e) => onProfileChange({ adults: Number(e.target.value) }, ["family"])}
                  className="w-1/2 rounded-lg border border-[#D1D5DB] bg-white px-1.5 py-1.5 text-[11.5px] font-medium outline-none"
                >
                  <option value={1}>1A</option>
                  <option value={2}>2A</option>
                </select>
                <select
                  value={profile.kids}
                  onChange={(e) => onProfileChange({ kids: Number(e.target.value) }, ["family"])}
                  className="w-1/2 rounded-lg border border-[#D1D5DB] bg-white px-1.5 py-1.5 text-[11.5px] font-medium outline-none"
                >
                  <option value={0}>0K</option>
                  <option value={1}>1K</option>
                  <option value={2}>2K</option>
                  <option value={3}>3K</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[10.5px] font-medium text-[#64748B]">Parents (Age)</span>
              <div className="flex gap-1">
                <select
                  value={profile.parents}
                  onChange={(e) => onProfileChange({ parents: Number(e.target.value) }, ["family"])}
                  className="w-1/2 rounded-lg border border-[#D1D5DB] bg-white px-1.5 py-1.5 text-[11.5px] font-medium outline-none"
                >
                  <option value={0}>0P</option>
                  <option value={1}>1P</option>
                  <option value={2}>2P</option>
                </select>
                <input
                  type="number"
                  min={45}
                  max={85}
                  disabled={profile.parents === 0}
                  value={profile.parentAge}
                  onChange={(e) =>
                    onProfileChange({ parentAge: Math.max(45, Math.min(85, Number(e.target.value) || 62)) }, ["family"])
                  }
                  className="font-mono-num w-1/2 rounded-lg border border-[#D1D5DB] bg-white px-1.5 py-1.5 text-[11.5px] font-medium outline-none disabled:opacity-40"
                />
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-medium text-[#64748B]">Sum Insured</span>
                {profile.coverL < recL && (
                  <button
                    type="button"
                    onClick={() => onProfileChange({ coverL: recL }, ["cover"])}
                    className="rounded bg-[#F0FDFA] px-1 text-[9px] font-semibold text-[#0F766E] hover:bg-[#0F766E] hover:text-white cursor-pointer"
                  >
                    Use {fmtCover(recL)}
                  </button>
                )}
              </div>
              <select
                value={profile.coverL}
                onChange={(e) => onProfileChange({ coverL: Number(e.target.value) }, ["cover"])}
                className={`rounded-lg border border-[#D1D5DB] bg-white px-2 py-1.5 text-[12px] font-medium text-[#0F172A] outline-none focus:border-[#0F766E] ${flash("coverL")}`}
              >
                {[5, 10, 15, 20, 25, 50, 100].map((v) => (
                  <option key={v} value={v}>
                    {fmtCover(v)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10.5px] font-medium text-[#64748B] mr-1">Conditions:</span>
              {PED_LIST.map((item) => {
                const on = profile.peds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => togglePed(item.id)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                      on
                        ? item.id === "none"
                          ? "border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]"
                          : "border-[#D97706] bg-[#FFFBEB] text-[#B45309]"
                        : "border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#94A3B8]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <select
              value={profile.priority}
              onChange={(e) => onProfileChange({ priority: e.target.value as PriorityId })}
              className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#0F172A] outline-none"
            >
              <option value="balanced">Priority: Balanced</option>
              <option value="claims">Priority: Claim Trust</option>
              <option value="clean">Priority: Zero Traps</option>
              <option value="cost">Priority: Lowest Cost</option>
              <option value="maternity">Priority: Maternity</option>
              <option value="senior">Priority: Senior Parents</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10.5px] font-medium text-[#64748B] mr-1">Add-ons:</span>
            {RIDER_DEFS.map((r) => {
              const on = riders.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onToggleRider(r.id)}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                    on
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#0F172A] hover:text-[#0F172A]"
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
