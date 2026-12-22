import type { LangCode, StepId } from "./types";

export const UI_STRINGS: Record<
  LangCode,
  {
    tabs: Record<StepId, string>;
    portAudit: string;
    compare: string;
    editParams: string;
    done: string;
    profile: string;
    advisorySummary: string;
    blueprintTitle: string;
    compareAllBtn: string;
    runSimBtn: string;
    recommendedSi: string;
    topMatchScore: string;
    estMonthly: string;
    max80dSave: string;
    top3Heading: string;
    viewFullRanking: string;
    simulateClaim: string;
    pin: string;
    pinned: string;
    copilotTitle: string;
    copilotPlaceholder: string;
    intakeVerified: string;
  }
> = {
  en: {
    tabs: {
      advisor: "Overview",
      compare: "Compare Plans",
      xray: "Policy X-Ray",
      simulator: "Bill Simulator",
      hospitals: "Hospitals",
      tax: "Sec 80D"
    },
    portAudit: "Port Audit",
    compare: "Compare",
    editParams: "Edit parameters",
    done: "Done",
    profile: "Profile",
    advisorySummary: "Advisory Summary",
    blueprintTitle: "Health Coverage Blueprint",
    compareAllBtn: "Compare all 10 plans",
    runSimBtn: "Run Bill Simulator",
    recommendedSi: "Recommended SI",
    topMatchScore: "Top Match Score",
    estMonthly: "Est. Starting Cost",
    max80dSave: "Max 80D Save",
    top3Heading: "Top 3 Recommended Plans",
    viewFullRanking: "View full ranking →",
    simulateClaim: "Simulate claim",
    pin: "Pin",
    pinned: "Pinned",
    copilotTitle: "Advisory Copilot",
    copilotPlaceholder: "Share age, city, family… (press / to focus)",
    intakeVerified: "verified"
  },
  hi: {
    tabs: {
      advisor: "Overview",
      compare: "Compare Plans",
      xray: "Policy X-Ray",
      simulator: "Bill Simulator",
      hospitals: "Hospitals",
      tax: "80D Tax"
    },
    portAudit: "Port Check",
    compare: "Compare",
    editParams: "Profile Edit",
    done: "Done",
    profile: "Profile",
    advisorySummary: "Aapki Salah",
    blueprintTitle: "Aapka Best Health Cover Plan",
    compareAllBtn: "Saare 10 plans compare karo",
    runSimBtn: "Bill Simulator chalao",
    recommendedSi: "Recommended Cover",
    topMatchScore: "Top Match Score",
    estMonthly: "Est. Monthly",
    max80dSave: "Max 80D Bachat",
    top3Heading: "Aapke Top 3 Best Plans",
    viewFullRanking: "Poori ranking dekho →",
    simulateClaim: "Bill Test karo",
    pin: "Pin",
    pinned: "Pinned",
    copilotTitle: "AI Salahkar",
    copilotPlaceholder: "Age, city, family batao… (/ dabao focus ke liye)",
    intakeVerified: "confirm"
  },
  dev: {
    tabs: {
      advisor: "मुख्य पृष्ठ",
      compare: "प्लान तुलना",
      xray: "पॉलिसी एक्स-रे",
      simulator: "बिल सिम्युलेटर",
      hospitals: "कैशलेस अस्पताल",
      tax: "80D टैक्स"
    },
    portAudit: "पोर्ट जांच",
    compare: "तुलना",
    editParams: "प्रोफ़ाइल बदलें",
    done: "हो गया",
    profile: "प्रोफ़ाइल",
    advisorySummary: "व्यक्तिगत सलाह",
    blueprintTitle: "आपका स्मार्ट हेल्थ कवर प्लान",
    compareAllBtn: "सभी 10 प्लान देखें",
    runSimBtn: "बिल सिम्युलेटर चलाएं",
    recommendedSi: "सुझाया कवर",
    topMatchScore: "टॉप मैच स्कोर",
    estMonthly: "अनुमानित मासिक",
    max80dSave: "अधिकतम 80D बचत",
    top3Heading: "आपके लिए टॉप 3 प्लान",
    viewFullRanking: "पूरी रैंकिंग देखें →",
    simulateClaim: "बिल टेस्ट करें",
    pin: "पिन करें",
    pinned: "पिन है",
    copilotTitle: "AI सलाहकार",
    copilotPlaceholder: "उम्र, शहर, परिवार लिखें… (फ़ोकस के लिए /)",
    intakeVerified: "पुष्ट"
  }
};
