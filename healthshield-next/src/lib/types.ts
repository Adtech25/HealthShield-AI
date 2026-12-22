import { z } from "zod";

export type StepId = "advisor" | "compare" | "xray" | "simulator" | "hospitals" | "tax";
export type LangCode = "en" | "hi" | "dev";
export type PriorityId = "balanced" | "claims" | "clean" | "cost" | "maternity" | "senior";
export type PedId = "none" | "diabetes" | "bp" | "thyroid" | "asthma" | "maternity";
export type RiderId = "consumables" | "ped1" | "restore" | "maternity" | "opd" | "supertopup";
export type RoomKey = "shared" | "private" | "deluxe";

export interface HealthProfile {
  name: string;
  city: string;
  age: number;
  adults: number;
  kids: number;
  parents: number;
  parentAge: number;
  coverL: number;
  priority: PriorityId;
  lang: LangCode;
  peds: PedId[];
}

export const ProfilePatchSchema = z.object({
  name: z.string().min(1).max(60).optional(),
  city: z.enum([
    "Delhi NCR", "Mumbai", "Bengaluru", "Hyderabad", "Chennai",
    "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Lucknow"
  ]).optional(),
  age: z.number().int().min(18).max(80).optional(),
  adults: z.number().int().min(1).max(2).optional(),
  kids: z.number().int().min(0).max(3).optional(),
  parents: z.number().int().min(0).max(2).optional(),
  parentAge: z.number().int().min(45).max(85).optional(),
  coverL: z.union([
    z.literal(5), z.literal(10), z.literal(15), z.literal(20),
    z.literal(25), z.literal(50), z.literal(100)
  ]).optional(),
  priority: z.enum(["balanced", "claims", "clean", "cost", "maternity", "senior"]).optional(),
  lang: z.enum(["en", "hi", "dev"]).optional(),
  peds: z.array(z.enum(["none", "diabetes", "bp", "thyroid", "asthma", "maternity"])).optional(),
  riders: z.array(z.enum(["consumables", "ped1", "restore", "maternity", "opd", "supertopup"])).optional()
});

export type ProfilePatch = z.infer<typeof ProfilePatchSchema>;

export interface ClaimScenario {
  id: string;
  title: string;
  titleHi: string;
  cityTier: number;
  totalBill: number;
  roomChargesPct: number;
  doctorSurgePct: number;
  icuOtPct: number;
  consumablesPct: number;
  pharmacyDiagPct: number;
  defaultRoom: RoomKey;
  isMaternity?: boolean;
  desc: string;
}

export interface CityInfo {
  name: string;
  tier: number;
  inflationPct: number;
  minRecL: number;
}

export interface HospitalInfo {
  name: string;
  city: string;
  area: string;
  type: string;
  rating: number;
  plans: string[];
}

export interface HealthPlan {
  id: string;
  insurer: string;
  short: string;
  color: string;
  name: string;
  tagline: string;
  baseYearly: number;
  seniorMult: number;
  csr: number;
  icr: number;
  claimTimeMin: number;
  solvency: number;
  hospitals: number;
  initialWaitDays: number;
  specificWaitYears: number;
  pedYears: number;
  pedMaxReduce: number;
  roomRent: string;
  roomRentCap: "none" | "single_ac" | "pct_1";
  coPayPct: number;
  coPayNote: string;
  consumablesIncluded: boolean;
  consumablesNote: string;
  restore: string;
  restoreSameIllness: boolean;
  bonus: string;
  bonusDay1Mult: number;
  bonusMaxMult: number;
  maternity: string;
  maternityIncluded: boolean;
  maternityWaitYrs: number | null;
  maternityLimit: number;
  opdIncluded: boolean;
  ayushLimit: string;
  modernTreatments: string;
  domiciliary: string;
  ambulance: string;
  preHospDays: number;
  postHospDays: number;
  dayCare: string;
  healthCheckup: string;
  globalCover: string;
  subLimits: string;
  ncbProtected: boolean;
  featureScore: number;
  clauseScore: number;
  serviceScore: number;
  seniorScore: number;
  bestFor: string;
  pros: string[];
  cons: string[];
  redFlags: string[];
  greenFlags: string[];
}

export interface HealthCatalog {
  schemaVersion: string;
  updatedAt: string;
  dataStatus?: string;
  dataSource?: string;
  disclaimer: string;
  claimScenarios: ClaimScenario[];
  roomTypes: Record<RoomKey, { label: string; dailyRate: number; mult: number }>;
  cities: CityInfo[];
  hospitals: HospitalInfo[];
  plans: HealthPlan[];
}

export interface PlanCalc {
  yearly: number;
  monthly: number;
  superTopUpOn: boolean;
  superSavings: number;
  hasActiveConsumables: boolean;
  effectivePedYrs: number;
  effectiveCoPay: number;
}

export interface RankedPlan {
  plan: HealthPlan;
  calc: PlanCalc;
  score: number;
  trapsCount: number;
  breakdown: { k: string; v: number; w: number }[];
}

export interface ClaimSimulation {
  scen: ClaimScenario;
  room: { label: string; dailyRate: number; mult: number };
  totalBill: number;
  parts: {
    roomPart: number;
    docPart: number;
    icuPart: number;
    consPart: number;
    pharmPart: number;
  };
  effectiveDay1SI: number;
  insurerPays: number;
  consumablesOOP: number;
  roomPenalty: number;
  matPenalty: number;
  matNote: string;
  coPayAmt: number;
  siShortfall: number;
  otherPenalty: number;
  youPay: number;
  payPct: number;
  roomReason: string;
}

export interface ChatAction {
  label: string;
  step?: StepId;
  simRoom?: RoomKey;
  simScenario?: string;
  pinIds?: string[];
  openCompare?: boolean;
  openPort?: boolean;
  priority?: PriorityId;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  filledFields?: string[];
  source?: "gemini" | "groq" | "local-fallback";
  actions?: ChatAction[];
  suggestions?: string[];
}

export type StreamEvent =
  | { type: "meta"; source: "gemini" | "groq" | "local-fallback"; model?: string }
  | { type: "patch"; patch: ProfilePatch; filledFields: string[]; navigate?: StepId; pinIds?: string[] }
  | { type: "delta"; text: string }
  | { type: "suggestions"; items: string[]; actions?: ChatAction[] }
  | { type: "done" }
  | { type: "error"; message: string };
