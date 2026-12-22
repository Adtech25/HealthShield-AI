import rawCatalog from "@/data/health-plans.json";
import { clamp, fmtCover, fmtINR } from "./format";
import type {
  ChatAction,
  ClaimSimulation,
  HealthCatalog,
  HealthPlan,
  HealthProfile,
  PedId,
  PlanCalc,
  PriorityId,
  ProfilePatch,
  RankedPlan,
  RiderId,
  RoomKey,
  StepId
} from "./types";

export const CATALOG = rawCatalog as unknown as HealthCatalog;

export const DEFAULT_PROFILE: HealthProfile = {
  name: "",
  city: "Delhi NCR",
  age: 30,
  adults: 2,
  kids: 0,
  parents: 0,
  parentAge: 62,
  coverL: 15,
  priority: "balanced",
  lang: "hi",
  peds: ["none"]
};

export const DEFAULT_RIDERS: RiderId[] = ["consumables"];

export const RIDER_DEFS: { id: RiderId; label: string; pct: number; note: string }[] = [
  { id: "consumables", label: "Zero Consumables", pct: 0.10, note: "68+ non-payables" },
  { id: "ped1", label: "PED Wait → 1 yr", pct: 0.11, note: "Faster PED cover" },
  { id: "restore", label: "Unlimited Restore+", pct: 0.07, note: "Same illness too" },
  { id: "maternity", label: "Maternity & Newborn", pct: 0.16, note: "2–4 yr wait" },
  { id: "opd", label: "OPD & Diagnostics", pct: 0.14, note: "Doctor & labs" },
  { id: "supertopup", label: "Super Top-Up Mode", pct: 0, note: "₹10L base + top-up" }
];

export const PED_LIST: { id: PedId; label: string }[] = [
  { id: "none", label: "No PEDs" },
  { id: "diabetes", label: "Diabetes" },
  { id: "bp", label: "BP / Heart" },
  { id: "thyroid", label: "Thyroid" },
  { id: "asthma", label: "Asthma" },
  { id: "maternity", label: "Maternity Planned" }
];

export const CHECKLIST_ITEMS = [
  { id: "ped", title: "Disclose every pre-existing condition (PED) honestly", sub: "Never hide BP, diabetes, thyroid, or past surgeries — top reason for claim rejection." },
  { id: "parents", title: "Keep Senior Parents in a separate policy", sub: "Avoids inflating family floater premium by 2–3× and keeps separate ₹50k 80D deduction." },
  { id: "room", title: "Verify zero room-rent cap & zero co-pay", sub: "Prevents 30–45% proportionate deductions in private/suite hospital rooms." },
  { id: "hosp", title: "Confirm cashless hospitals within 10 km of home", sub: "Double-check insurer's live TPA network portal before purchase." },
  { id: "cons", title: "Include Consumables / Non-Payable cover", sub: "Covers gloves, PPE, syringes & kits (10–15% of modern hospital bills)." },
  { id: "freelook", title: "Audit policy PDF during 30-day Free-Look period", sub: "Check names, DOB, waiting periods, nominee & endorsements." }
];

export const INTAKE_MILESTONES = [
  { key: "name", label: "Name" },
  { key: "city", label: "City" },
  { key: "age", label: "Age" },
  { key: "family", label: "Family" },
  { key: "peds", label: "Health" },
  { key: "cover", label: "Cover" }
] as const;

export function getCityObj(cityName: string) {
  return CATALOG.cities.find((c) => c.name === cityName) || CATALOG.cities[0];
}

export function recommendedCoverL(p: HealthProfile): number {
  const city = getCityObj(p.city);
  let rec = city.minRecL || 15;
  const members = p.adults + p.kids + p.parents;
  if (members >= 4) rec += 5;
  if (p.age >= 40) rec += 5;
  if (p.parents > 0 && p.parentAge >= 60) rec += 5;
  if (p.peds.some((x) => x === "diabetes" || x === "bp" || x === "asthma")) rec += 5;
  const buckets = [10, 15, 20, 25, 50, 100];
  return buckets.find((b) => b >= rec) || 50;
}

export function calcPlanPremium(plan: HealthPlan, p: HealthProfile, riders: RiderId[]): PlanCalc {
  const city = getCityObj(p.city);
  const tierMult = city.tier === 1 ? 1.08 : 0.94;
  const age = Number(p.age) || 30;
  const ageMult =
    age <= 25 ? 0.84 : age <= 30 ? 0.96 : age <= 35 ? 1.12 : age <= 40 ? 1.32 : age <= 45 ? 1.56 : age <= 50 ? 1.88 : age <= 55 ? 2.25 : 2.75;
  const adultMult = p.adults === 2 ? 1.56 : 1.0;
  const kidMult = p.kids * 0.24;

  let parentAdd = 0;
  if (p.parents > 0) {
    const pAge = Number(p.parentAge) || 62;
    const pFactor = pAge >= 70 ? 2.25 : pAge >= 65 ? 1.85 : pAge >= 60 ? 1.55 : 1.25;
    parentAdd = plan.baseYearly * plan.seniorMult * pFactor * (p.parents === 2 ? 1.65 : 1.0);
  }

  const coverL = Number(p.coverL) || 15;
  const superTopUpOn = riders.includes("supertopup") && coverL >= 20;
  const siMultMap: Record<number, number> = { 5: 0.72, 10: 1.0, 15: 1.19, 20: 1.34, 25: 1.48, 50: 1.82, 100: 2.30 };
  const normalSiMult = siMultMap[coverL] || 1.2;
  const effectiveSiMult = superTopUpOn ? 1.0 + (normalSiMult - 1.0) * 0.34 : normalSiMult;

  const hasChronic = p.peds.some((x) => x === "diabetes" || x === "bp" || x === "asthma");
  const pedLoad = hasChronic ? 1.08 : 1.0;

  let riderPct = 0;
  for (const r of RIDER_DEFS) {
    if (!riders.includes(r.id) || r.id === "supertopup") continue;
    if (r.id === "consumables" && plan.consumablesIncluded) continue;
    if (r.id === "ped1" && plan.pedYears <= 1) continue;
    if (r.id === "restore" && plan.restoreSameIllness && /unlimited|infinite|forever/i.test(plan.restore)) continue;
    if (r.id === "maternity" && plan.maternityIncluded) continue;
    if (r.id === "opd" && plan.opdIncluded) continue;
    riderPct += r.pct;
  }

  const familyCore = plan.baseYearly * tierMult * ageMult * (adultMult + kidMult) * effectiveSiMult * pedLoad;
  const fullNoTopUp = (plan.baseYearly * tierMult * ageMult * (adultMult + kidMult) * normalSiMult * pedLoad + parentAdd * tierMult) * (1 + riderPct);
  const totalYearly = Math.round(((familyCore + parentAdd * tierMult) * (1 + riderPct)) / 100) * 100;
  const superSavings = superTopUpOn ? Math.max(0, Math.round((fullNoTopUp - totalYearly) / 100) * 100) : 0;

  return {
    yearly: totalYearly,
    monthly: Math.round(totalYearly / 12),
    superTopUpOn,
    superSavings,
    hasActiveConsumables: plan.consumablesIncluded || riders.includes("consumables"),
    effectivePedYrs: riders.includes("ped1") && plan.pedYears > 1 ? 1 : plan.pedYears,
    effectiveCoPay: p.parents > 0 && p.parentAge >= 61 ? plan.coPayPct : 0
  };
}

function getWeights(priority: PriorityId): [number, number, number, number] {
  switch (priority) {
    case "claims": return [0.42, 0.22, 0.26, 0.10];
    case "clean": return [0.22, 0.48, 0.16, 0.14];
    case "cost": return [0.20, 0.22, 0.13, 0.45];
    case "maternity": return [0.22, 0.28, 0.22, 0.28];
    case "senior": return [0.34, 0.30, 0.20, 0.16];
    default: return [0.30, 0.30, 0.20, 0.20];
  }
}

export function rankPlans(p: HealthProfile, riders: RiderId[]): RankedPlan[] {
  const w = getWeights(p.priority);
  const items: RankedPlan[] = CATALOG.plans.map((plan) => ({
    plan,
    calc: calcPlanPremium(plan, p, riders),
    score: 0,
    trapsCount: 0,
    breakdown: []
  }));

  const minY = Math.min(...items.map((i) => i.calc.yearly));
  const maxY = Math.max(...items.map((i) => i.calc.yearly));

  items.forEach((item) => {
    const pl = item.plan;
    const c = item.calc;
    const csrN = clamp(((pl.csr - 96.5) / 3.0) * 100, 40, 100);
    const solN = clamp(((pl.solvency - 1.5) / 1.2) * 100, 55, 100);
    const claimTrust = clamp(csrN * 0.72 + solN * 0.28, 45, 100);

    let clauses = pl.clauseScore;
    if (riders.includes("consumables") && !pl.consumablesIncluded) clauses += 3;
    if (p.peds.includes("maternity") || p.priority === "maternity") clauses += pl.maternityIncluded ? 10 : -8;
    if (p.parents > 0 || p.priority === "senior") {
      clauses = clauses * 0.65 + pl.seniorScore * 0.35;
      if (pl.coPayPct > 0 && p.parentAge >= 61) clauses -= 8;
    }
    if (p.peds.some((x) => x === "diabetes" || x === "bp" || x === "asthma") && c.effectivePedYrs <= 1) clauses += 6;
    clauses = clamp(clauses, 45, 100);

    const hospN = clamp((pl.hospitals / 16000) * 100, 48, 100);
    const speedN = clamp(100 - (pl.claimTimeMin - 35) * 1.4, 48, 100);
    const netSpeed = clamp(hospN * 0.58 + speedN * 0.42, 48, 100);
    const cost = maxY === minY ? 88 : clamp(100 - ((c.yearly - minY) / (maxY - minY)) * 34, 60, 100);

    item.breakdown = [
      { k: "Claim Trust", v: Math.round(claimTrust), w: Math.round(w[0] * 100) },
      { k: "Zero-Trap Clauses", v: Math.round(clauses), w: Math.round(w[1] * 100) },
      { k: "Network & Speed", v: Math.round(netSpeed), w: Math.round(w[2] * 100) },
      { k: "Value / Cost", v: Math.round(cost), w: Math.round(w[3] * 100) }
    ];
    item.score = Math.round(clamp(claimTrust * w[0] + clauses * w[1] + netSpeed * w[2] + cost * w[3], 40, 99));
    item.trapsCount =
      (pl.roomRentCap !== "none" ? 1 : 0) +
      (pl.coPayPct > 0 ? 1 : 0) +
      (!pl.consumablesIncluded ? 1 : 0) +
      (pl.postHospDays < 180 ? 1 : 0) +
      (!pl.restoreSameIllness ? 1 : 0);
  });

  items.sort((a, b) => b.score - a.score);
  return items;
}

export function simulateClaim(
  plan: HealthPlan,
  calcObj: PlanCalc,
  profile: HealthProfile,
  riders: RiderId[],
  scenarioId: string,
  roomKey: RoomKey,
  customBill: number | null
): ClaimSimulation {
  const scen = CATALOG.claimScenarios.find((s) => s.id === scenarioId) || CATALOG.claimScenarios[0];
  const room = CATALOG.roomTypes[roomKey] || CATALOG.roomTypes.private;
  const baseBill = customBill ? Number(customBill) : scen.totalBill;
  const totalBill = Math.round(baseBill * room.mult);
  const siRupees = (Number(profile.coverL) || 15) * 100_000;
  const effectiveDay1SI = siRupees * (plan.bonusDay1Mult || 1);

  const roomPart = Math.round(totalBill * scen.roomChargesPct);
  const docPart = Math.round(totalBill * scen.doctorSurgePct);
  const icuPart = Math.round(totalBill * scen.icuOtPct);
  const consPart = Math.round(totalBill * scen.consumablesPct);
  const pharmPart = Math.max(0, totalBill - roomPart - docPart - icuPart - consPart);

  const consumablesOOP = calcObj.hasActiveConsumables ? 0 : consPart;

  let roomPenalty = 0;
  let roomReason = "No room-rent cap — 100% eligible";
  if (plan.roomRentCap === "single_ac" && roomKey === "deluxe") {
    const eligibleRatio = CATALOG.roomTypes.private.dailyRate / CATALOG.roomTypes.deluxe.dailyRate;
    const rawEligible = Math.round((roomPart + docPart) * eligibleRatio);
    roomPenalty = Math.max(0, roomPart + docPart - rawEligible);
    roomReason = `Single AC cap triggered! Insurer pays only ${Math.round(eligibleRatio * 100)}% of room + doctor/surgeon charges.`;
  }

  let matPenalty = 0;
  let matNote = "";
  if (scen.isMaternity) {
    if (!plan.maternityIncluded && !riders.includes("maternity")) {
      matPenalty = totalBill - consumablesOOP - roomPenalty;
      matNote = "Maternity not covered in base plan (add rider or pick Star / Tata / ICICI).";
    } else {
      const cap = plan.maternityLimit || 45000;
      if (totalBill - consumablesOOP - roomPenalty > cap) {
        matPenalty = Math.max(0, totalBill - consumablesOOP - roomPenalty - cap);
        matNote = `Maternity sub-limit applies (~${fmtINR(cap)} after waiting period).`;
      }
    }
  }

  const afterDeductions = Math.max(0, totalBill - consumablesOOP - roomPenalty - matPenalty);
  const coPayAmt = calcObj.effectiveCoPay > 0 ? Math.round(afterDeductions * (calcObj.effectiveCoPay / 100)) : 0;
  const preCapPay = Math.max(0, afterDeductions - coPayAmt);
  const siShortfall = Math.max(0, preCapPay - effectiveDay1SI);
  const insurerPays = Math.max(0, preCapPay - siShortfall);
  const otherPenalty = roomPenalty + matPenalty + coPayAmt + siShortfall;
  const youPay = consumablesOOP + otherPenalty;

  return {
    scen,
    room,
    totalBill,
    parts: { roomPart, docPart, icuPart, consPart, pharmPart },
    effectiveDay1SI,
    insurerPays,
    consumablesOOP,
    roomPenalty,
    matPenalty,
    matNote,
    coPayAmt,
    siShortfall,
    otherPenalty,
    youPay,
    payPct: totalBill ? Math.round((insurerPays / totalBill) * 100) : 0,
    roomReason
  };
}

/**
 * Deterministic natural-language extractor used as zero-key local fallback
 * (and quick pre-check) so auto-fill works even without GEMINI_API_KEY!
 */
export function extractProfileLocally(message: string, currentProfile: HealthProfile, currentRiders: RiderId[]): {
  patch: ProfilePatch;
  filledFields: string[];
  navigate?: StepId;
  pinIds?: string[];
  actions: ChatAction[];
  suggestions: string[];
  reply: string;
} {
  const raw = message.trim();
  const q = raw.toLowerCase();
  const patch: ProfilePatch = {};
  const filledFields: string[] = [];
  const actions: ChatAction[] = [];
  let navigate: StepId | undefined;
  let pinIds: string[] | undefined;

  // Name extraction: "mera naam Rahul hai" / "my name is Priya" / "I am Sikandar"
  const nameMatch = raw.match(/(?:mera naam|my name is|i am|i'm|naam)\s+([A-Z][a-z]{2,20})(?:\s+([A-Z][a-z]{2,20}))?/i);
  if (nameMatch) {
    const candidate = nameMatch[1].replace(/^(from|in|ka|ki|ke|living|aged|years|old|sir|bhai)$/i, "");
    if (candidate && candidate.length >= 2 && !/^(ek|do|teen|aap|mai|main|aur|hai)$/i.test(candidate)) {
      patch.name = candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase() + (nameMatch[2] && !/^(hai|hoon|hu|from|se|ka)$/i.test(nameMatch[2]) ? " " + nameMatch[2] : "");
      filledFields.push("name");
    }
  }

  // City extraction
  const cityAliases: [RegExp, NonNullable<ProfilePatch["city"]>][] = [
    [/delhi|ncr|noida|gurgaon|gurugram|faridabad|ghaziabad/, "Delhi NCR"],
    [/mumbai|bombay|thane|navi mumbai/, "Mumbai"],
    [/bengaluru|bangalore|blr/, "Bengaluru"],
    [/hyderabad|hyd/, "Hyderabad"],
    [/chennai|madras/, "Chennai"],
    [/pune/, "Pune"],
    [/kolkata|calcutta/, "Kolkata"],
    [/ahmedabad|amdavad/, "Ahmedabad"],
    [/jaipur/, "Jaipur"],
    [/lucknow/, "Lucknow"]
  ];
  for (const [re, city] of cityAliases) {
    if (re.test(q)) {
      patch.city = city;
      filledFields.push("city");
      break;
    }
  }

  // Self age extraction (ignore parent age right next to papa/mummy/parent/mom/dad)
  const parentAgeMatch = q.match(/(?:parent|papa|mummy|father|mother|mom|dad|pitaji|mataji)[^\d]{0,18}(\d{2})/);
  if (parentAgeMatch) {
    const pa = Number(parentAgeMatch[1]);
    if (pa >= 45 && pa <= 85) {
      patch.parentAge = pa;
      filledFields.push("parentAge");
      if (!/(\d)\s*parent|dono parent|both parent|mummy.*papa|mom.*dad/.test(q)) {
        patch.parents = Math.max(1, currentProfile.parents || 1);
        filledFields.push("parents");
      }
    }
  }

  const ageCleaned = q.replace(/(?:parent|papa|mummy|father|mother|mom|dad)[^\d]{0,18}\d{2}/g, " ");
  const selfAgeMatch = ageCleaned.match(/(?:age|saal|yr|yrs|years?|hoon|hu|main|i'm|i am)?\s*\b([1-7]\d)\b(?:\s*(?:ka|ki|saal|yr|yrs|years?))?/);
  if (selfAgeMatch && !/₹|\b[5125]0?\s*(?:l|lakh|cr|k)\b/.test(selfAgeMatch[0])) {
    const sa = Number(selfAgeMatch[1]);
    if (sa >= 18 && sa <= 75 && !(parentAgeMatch && Number(parentAgeMatch[1]) === sa)) {
      patch.age = sa;
      filledFields.push("age");
    }
  }

  // Family composition
  if (/wife|husband|spouse|partner|patni|pati|2 adult|couple|dono/.test(q)) {
    patch.adults = 2;
    filledFields.push("adults");
  } else if (/sirf mere|only me|single|akela|1 adult|myself/.test(q)) {
    patch.adults = 1;
    filledFields.push("adults");
  }

  const kidMatch = q.match(/(\d)\s*(?:kid|child|children|bacha|bachche|beta|beti)/);
  if (kidMatch) {
    patch.kids = clamp(Number(kidMatch[1]), 0, 3);
    filledFields.push("kids");
  } else if (/\b(?:ek|one)\s*(?:kid|child|bacha|beta|beti)/.test(q)) {
    patch.kids = 1;
    filledFields.push("kids");
  } else if (/\b(?:no kids?|koi bacha nahi)/.test(q)) {
    patch.kids = 0;
    filledFields.push("kids");
  }

  if (/(?:mummy.*papa|papa.*mummy|mom.*dad|dad.*mom|both parent|dono parent|2 parent|parents dono)/.test(q)) {
    patch.parents = 2;
    filledFields.push("parents");
  } else if (/(?:1 parent|sirf papa|sirf mummy|only dad|only mom|ek parent)/.test(q)) {
    patch.parents = 1;
    filledFields.push("parents");
  } else if (/(?:no parent|parents nahi)/.test(q)) {
    patch.parents = 0;
    filledFields.push("parents");
  }

  // Cover Sum Insured
  const coverMatch = q.match(/(?:cover|sum insured|si|insurance|₹|rs\.?)?\s*(\d{1,3})\s*(lakh|lac|l\b|crore|cr\b)/i);
  if (coverMatch) {
    const num = Number(coverMatch[1]);
    const isCr = /cr/i.test(coverMatch[2]);
    const targetL = isCr ? 100 : num;
    const valid = [5, 10, 15, 20, 25, 50, 100] as const;
    const closest = valid.reduce((prev, cur) => (Math.abs(cur - targetL) < Math.abs(prev - targetL) ? cur : prev));
    patch.coverL = closest;
    filledFields.push("coverL");
  }

  // PED extraction
  const pedFound: PedId[] = [];
  if (/diabet|sugar/.test(q)) pedFound.push("diabetes");
  if (/\bbp\b|blood pressure|hypertension|heart|cardiac/.test(q)) pedFound.push("bp");
  if (/thyroid/.test(q)) pedFound.push("thyroid");
  if (/asthma|dama|inhaler/.test(q)) pedFound.push("asthma");
  if (/matern|pregnan|delivery|baby plan/.test(q)) pedFound.push("maternity");
  if (pedFound.length) {
    const merged = Array.from(new Set([...currentProfile.peds.filter((x) => x !== "none"), ...pedFound])) as PedId[];
    patch.peds = merged;
    filledFields.push("peds");
  } else if (/no ped|koi bimari nahi|healthy|bilkul fit|no disease/.test(q)) {
    patch.peds = ["none"];
    filledFields.push("peds");
  }

  // Priority & Riders
  const ridersNext = new Set<RiderId>(currentRiders);
  let riderChanged = false;
  if (/consumable|non[- ]?payable/.test(q)) { ridersNext.add("consumables"); riderChanged = true; }
  if (/super ?top ?up|deductible/.test(q)) { ridersNext.add("supertopup"); riderChanged = true; }
  if (/opd|doctor visit|diagnostic/.test(q)) { ridersNext.add("opd"); riderChanged = true; }
  if (/matern|pregnan|delivery/.test(q)) {
    ridersNext.add("maternity"); riderChanged = true;
    patch.priority = "maternity"; filledFields.push("priority");
  }
  if (/ped.*1|1[- ]?yr ped|fast ped/.test(q)) { ridersNext.add("ped1"); riderChanged = true; }
  if (riderChanged) {
    patch.riders = Array.from(ridersNext);
    filledFields.push("riders");
  }

  if (/sasta|cheap|lowest|budget/.test(q)) { patch.priority = "cost"; filledFields.push("priority"); }
  else if (/best claim|fast claim|csr/.test(q)) { patch.priority = "claims"; filledFields.push("priority"); }
  else if (/no trap|zero trap|clean/.test(q)) { patch.priority = "clean"; filledFields.push("priority"); }
  else if (/senior|parent/.test(q) && !patch.priority) { patch.priority = "senior"; filledFields.push("priority"); }

  // Navigation / comparison intents
  const mentioned = CATALOG.plans.filter(
    (pl) => q.includes(pl.short.toLowerCase()) || q.includes(pl.insurer.toLowerCase().split(" ")[0]) || q.includes(pl.name.toLowerCase().split(" ")[0])
  );
  if (mentioned.length >= 2) {
    pinIds = [mentioned[0].id, mentioned[1].id];
    actions.push({ label: "Open Side-by-Side Compare", openCompare: true, pinIds });
  }
  if (/bill|simulator|bypass|deluxe|room rent|penalty/.test(q)) {
    navigate = "simulator";
    actions.push({ label: "Open Bill Simulator (Deluxe)", step: "simulator", simRoom: "deluxe", simScenario: "bypass" });
  } else if (/80d|tax|deduction|regime/.test(q)) {
    navigate = "tax";
    actions.push({ label: "Open 80D Tax Calculator", step: "tax" });
  } else if (/hospital|cashless|network/.test(q)) {
    navigate = "hospitals";
    actions.push({ label: "Search Cashless Hospitals", step: "hospitals" });
  } else if (/x-?ray|red flag|sub-?limit|co-?pay|clause|trap/.test(q)) {
    navigate = "xray";
    actions.push({ label: "Open Policy X-Ray", step: "xray" });
  } else if (/port|existing policy|purani policy/.test(q)) {
    actions.push({ label: "Launch Port Audit", openPort: true });
  }

  // Merge preview for ranking response
  const nextProfile: HealthProfile = {
    ...currentProfile,
    ...patch,
    peds: patch.peds || currentProfile.peds
  };
  const nextRiders = patch.riders || currentRiders;
  const ranked = rankPlans(nextProfile, nextRiders);
  const top = ranked[0];
  const recL = recommendedCoverL(nextProfile);

  // Ask the next smart missing intake question!
  let nextQuestion = "";
  let suggestions: string[] = [];
  if (!nextProfile.name && !filledFields.includes("name")) {
    nextQuestion = "Shuru karne se pehle — aapka naam kya hai aur kis city mein rehte ho?";
    suggestions = ["Mera naam Sikandar hai, Delhi se", "Mumbai mein rehta hoon, age 29", "Bengaluru, wife & 1 kid"];
  } else if (!filledFields.includes("city") && !q.includes("compare") && filledFields.length === 0) {
    nextQuestion = "Aap kis city mein rehte ho? (Medical inflation ke hisaab se cover nikalenge)";
    suggestions = ["Delhi NCR", "Mumbai", "Bengaluru", "Pune"];
  } else if (nextProfile.parents > 0 && nextProfile.parentAge >= 55 && !/alag|separate/.test(q)) {
    nextQuestion = `Parents (${nextProfile.parentAge} yrs) ke liye ek pro tip: unki policy **alag** rakhne se family floater 40–60% sasta padega + alag ₹50k 80D tax deduction! Kya unke paas koi BP/Diabetes/Thyroid hai?`;
    suggestions = ["Haan, Diabetes aur BP hai", "Koi bimari nahi hai", "Bill Simulator dikhao"];
  } else if (nextProfile.peds.includes("none") && filledFields.includes("age")) {
    nextQuestion = "Kya family mein kisi ko Diabetes, BP, Thyroid, Asthma ya aage Maternity plan hai?";
    suggestions = ["Koi bimari nahi (No PEDs)", "Diabetes / BP hai", "Maternity plan kar rahe hain"];
  } else if (nextProfile.coverL < recL) {
    nextQuestion = `${nextProfile.city} ki medical inflation dekh kar main **${fmtCover(recL)}** cover suggest karunga (abhi ${fmtCover(nextProfile.coverL)} hai). Super Top-Up mode se ₹${recL}L saste mein le sakte hain — try karein?`;
    suggestions = [`${fmtCover(recL)} cover set karo`, "Super Top-Up mode on karo", "Room rent trap dikhao"];
  } else {
    nextQuestion = "Profile ready hai! Kya aap Top 2 plans side-by-side compare karein ya ₹12L Heart Bypass Bill Simulator run karein?";
    suggestions = ["HDFC vs Niva Bupa compare karo", "Bypass ₹12L Deluxe bill simulate karo", "80D tax saving batao"];
  }

  const filledAck = filledFields.length
    ? `✅ Form updated: **${Array.from(new Set(filledFields)).join(", ")}**!\n\n`
    : "";

  let body = "";
  if (mentioned.length >= 2) {
    const a = ranked.find((r) => r.plan.id === mentioned[0].id)!;
    const b = ranked.find((r) => r.plan.id === mentioned[1].id)!;
    const win = a.score >= b.score ? a : b;
    const lose = a.score >= b.score ? b : a;
    body = `**${win.plan.insurer} ${win.plan.name} (${win.score}/100)** aage hai vs **${lose.plan.name} (${lose.score}/100)** — ${fmtINR(win.calc.yearly)}/yr vs ${fmtINR(lose.calc.yearly)}/yr, CSR ${win.plan.csr}% vs ${lose.plan.csr}%. Dono ko Compare tray mein pin kar diya hai!\n\n`;
  } else if (/room|rent|penalty/.test(q)) {
    body = `**Room-Rent Proportionate Deduction:** Agar plan mein "Single Private AC" cap hai aur aap Deluxe suite lete ho, to insurer sirf room nahi balki **surgeon, doctor & OT fees mein bhi 35–45% kaat leta hai**! Bill Simulator khol diya hai — live check karo.\n\n`;
  } else if (/80d|tax/.test(q)) {
    body = `**Section 80D (Old Regime):** Self/family par ₹25k (60+ par ₹50k) aur senior parents par extra ₹50k deduction — total **₹1,00,000 tak** tax-free (30% slab mein ₹31,200/yr saving)!\n\n`;
  } else if (filledFields.length || /top|best|suggest|rank|recommend/.test(q)) {
    body = `Abhi aapka #1 match hai **${top.plan.insurer} ${top.plan.name} (${top.score}/100)** — est. **${fmtINR(top.calc.yearly)}/yr** (${fmtINR(top.calc.monthly)}/mo), CSR **${top.plan.csr}%**, **${top.plan.hospitals.toLocaleString("en-IN")}+** cashless hospitals.\n\n`;
  }

  if (!actions.length) {
    actions.push({ label: "Compare Top 10 Plans", step: "compare" });
    actions.push({ label: "Test Hospital Bill", step: "simulator" });
  }

  return {
    patch,
    filledFields: Array.from(new Set(filledFields)),
    navigate,
    pinIds,
    actions,
    suggestions,
    reply: `${filledAck}${body}${nextQuestion}`
  };
}

export function buildRankedSummary(p: HealthProfile, riders: RiderId[]) {
  return rankPlans(p, riders).slice(0, 6).map((r) => ({
    id: r.plan.id,
    insurer: r.plan.insurer,
    name: r.plan.name,
    score: r.score,
    yearlyINR: r.calc.yearly,
    csr: r.plan.csr,
    hospitals: r.plan.hospitals,
    roomRent: r.plan.roomRent,
    consumablesIncluded: r.plan.consumablesIncluded,
    pedYears: r.calc.effectivePedYrs,
    maternity: r.plan.maternity
  }));
}
