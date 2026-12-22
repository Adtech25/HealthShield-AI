// Zero-dependency schema & sanity validator for plans.json
// Run: node validate-plans.js
"use strict";

const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "plans.json");
const errors = [];
const warnings = [];

let data;
try {
  data = JSON.parse(fs.readFileSync(file, "utf8"));
} catch (err) {
  console.error("FAIL: Could not parse plans.json —", err.message);
  process.exit(1);
}

const REQUIRED_CATS = ["term", "health", "ulip", "guaranteed", "child", "pension"];
if (!data.schemaVersion) errors.push("Missing schemaVersion");
if (!data.updatedAt) warnings.push("Missing updatedAt date");
if (!data.disclaimer) warnings.push("Missing disclaimer text");
if (!data.categories || typeof data.categories !== "object") {
  errors.push("Missing categories object");
} else {
  for (const c of REQUIRED_CATS) {
    if (!data.categories[c] || !data.categories[c].label || !data.categories[c].short) {
      errors.push(`Category '${c}' missing label/short`);
    }
  }
}

if (!Array.isArray(data.plans) || data.plans.length === 0) {
  errors.push("plans must be a non-empty array");
} else {
  const seen = new Set();
  const counts = {};
  data.plans.forEach((p, idx) => {
    const tag = `plans[${idx}] (${p && p.id ? p.id : "no-id"})`;
    if (!p.id || typeof p.id !== "string") errors.push(`${tag}: missing id`);
    else if (seen.has(p.id)) errors.push(`${tag}: duplicate id '${p.id}'`);
    else seen.add(p.id);

    if (!REQUIRED_CATS.includes(p.cat)) errors.push(`${tag}: invalid cat '${p.cat}'`);
    else counts[p.cat] = (counts[p.cat] || 0) + 1;

    if (!p.insurer || !p.name) errors.push(`${tag}: missing insurer or name`);
    if (!Array.isArray(p.pros) || p.pros.length < 1) errors.push(`${tag}: pros must be non-empty array`);
    if (!Array.isArray(p.cons) || p.cons.length < 1) errors.push(`${tag}: cons must be non-empty array`);

    if (p.cat === "term") {
      if (!(p.baseMonthly > 0)) errors.push(`${tag}: baseMonthly must be > 0`);
      if (!(p.smokerMult >= 1 && p.smokerMult <= 3)) errors.push(`${tag}: smokerMult out of range (1..3)`);
      if (!(p.csr >= 50 && p.csr <= 100)) errors.push(`${tag}: csr must be 50..100`);
      if (!(p.solvency >= 1.5)) warnings.push(`${tag}: solvency ${p.solvency} is below IRDAI 1.5 minimum`);
    } else if (p.cat === "health") {
      if (!(p.baseYearly > 0)) errors.push(`${tag}: baseYearly must be > 0`);
      if (!(p.csr >= 50 && p.csr <= 100)) errors.push(`${tag}: csr must be 50..100`);
      if (!(p.hospitals > 0)) errors.push(`${tag}: hospitals must be > 0`);
      if (typeof p.pedYears !== "number" || p.pedYears < 0 || p.pedYears > 5) errors.push(`${tag}: pedYears invalid`);
    } else {
      if (!(p.returnPct > 0 && p.returnPct <= 30)) errors.push(`${tag}: returnPct out of range (0..30)`);
      if (!(p.minMonthly >= 500)) errors.push(`${tag}: minMonthly must be >= 500`);
    }
  });
  for (const c of REQUIRED_CATS) {
    if ((counts[c] || 0) < 2) errors.push(`Category '${c}' needs at least 2 plans for comparison (found ${counts[c] || 0})`);
  }
  console.log("Category counts:", counts);
}

if (warnings.length) {
  console.warn("WARNINGS (" + warnings.length + "):");
  warnings.forEach(w => console.warn("  -", w));
}
if (errors.length) {
  console.error("FAIL (" + errors.length + " errors):");
  errors.forEach(e => console.error("  -", e));
  process.exit(1);
}
console.log(`PASS: plans.json valid (${data.plans.length} plans across ${Object.keys(data.categories).length} categories, schema v${data.schemaVersion})`);
