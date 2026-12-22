// Zero-dependency schema & sanity validator for health-plans.json
// Run: node validate-health-plans.js
"use strict";

const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "health-plans.json");
const errors = [];
const warnings = [];

let data;
try {
  data = JSON.parse(fs.readFileSync(file, "utf8"));
} catch (err) {
  console.error("FAIL: Could not parse health-plans.json —", err.message);
  process.exit(1);
}

if (!data.schemaVersion) errors.push("Missing schemaVersion");
if (!data.updatedAt) warnings.push("Missing updatedAt");
if (!data.disclaimer) warnings.push("Missing disclaimer");

if (!Array.isArray(data.claimScenarios) || data.claimScenarios.length < 3) {
  errors.push("claimScenarios must contain at least 3 scenarios");
}
if (!Array.isArray(data.cities) || data.cities.length < 3) {
  errors.push("cities must contain at least 3 cities");
}
if (!Array.isArray(data.hospitals) || data.hospitals.length < 5) {
  errors.push("hospitals must contain at least 5 hospitals");
}
if (!Array.isArray(data.plans) || data.plans.length < 4) {
  errors.push("plans must contain at least 4 health plans");
} else {
  const seen = new Set();
  data.plans.forEach((p, idx) => {
    const tag = `plans[${idx}] (${p && p.id ? p.id : "no-id"})`;
    if (!p.id) errors.push(`${tag}: missing id`);
    else if (seen.has(p.id)) errors.push(`${tag}: duplicate id`);
    else seen.add(p.id);
    if (!p.insurer || !p.name) errors.push(`${tag}: missing insurer or name`);
    if (!(p.baseYearly > 0)) errors.push(`${tag}: baseYearly must be > 0`);
    if (!(p.csr >= 70 && p.csr <= 100)) errors.push(`${tag}: csr out of range`);
    if (!(p.hospitals > 0)) errors.push(`${tag}: hospitals must be > 0`);
    if (!(p.solvency >= 1.5)) warnings.push(`${tag}: solvency ${p.solvency} < IRDAI 1.5`);
    if (typeof p.pedYears !== "number" || p.pedYears < 0 || p.pedYears > 4) errors.push(`${tag}: pedYears invalid`);
    if (!["none", "single_ac", "pct_1"].includes(p.roomRentCap)) errors.push(`${tag}: invalid roomRentCap '${p.roomRentCap}'`);
    if (!Array.isArray(p.pros) || p.pros.length === 0) errors.push(`${tag}: missing pros`);
    if (!Array.isArray(p.cons) || p.cons.length === 0) errors.push(`${tag}: missing cons`);
  });

  data.hospitals.forEach((h, idx) => {
    if (!h.name || !h.city || !Array.isArray(h.plans)) {
      errors.push(`hospitals[${idx}]: invalid entry`);
    } else {
      h.plans.forEach(pid => {
        if (!seen.has(pid)) errors.push(`hospitals[${idx}] (${h.name}): unknown plan id '${pid}'`);
      });
    }
  });
}

if (warnings.length) {
  console.warn("WARNINGS:");
  warnings.forEach(w => console.warn("  -", w));
}
if (errors.length) {
  console.error("FAIL (" + errors.length + " errors):");
  errors.forEach(e => console.error("  -", e));
  process.exit(1);
}
console.log(`PASS: health-plans.json valid (${data.plans.length} plans, ${data.hospitals.length} hospitals, ${data.claimScenarios.length} claim scenarios, ${data.cities.length} cities, v${data.schemaVersion})`);
