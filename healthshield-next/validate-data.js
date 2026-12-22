// Zero-dependency schema & sanity validator for healthshield-next plan catalogs
// Run: npm run validate-data
"use strict";

const fs = require("fs");
const path = require("path");

const files = [
  path.join(__dirname, "src", "data", "health-plans.json"),
  path.join(__dirname, "public", "health-plans.json")
];

let failed = false;
for (const file of files) {
  const rel = path.relative(__dirname, file);
  const errors = [];
  const warnings = [];
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (err) {
    console.error(`FAIL [${rel}]: Could not parse JSON —`, err.message);
    failed = true;
    continue;
  }

  if (!data.schemaVersion) errors.push("Missing schemaVersion");
  if (!data.updatedAt) warnings.push("Missing updatedAt date");
  if (!data.disclaimer) warnings.push("Missing disclaimer");
  if (!Array.isArray(data.plans) || data.plans.length < 4) {
    errors.push("plans must contain at least 4 health plans");
  } else {
    const seen = new Set();
    for (const [idx, p] of data.plans.entries()) {
      const tag = `plans[${idx}] (${p && p.id ? p.id : "no-id"})`;
      if (!p.id) errors.push(`${tag}: missing id`);
      else if (seen.has(p.id)) errors.push(`${tag}: duplicate id`);
      else seen.add(p.id);
      if (!p.insurer || !p.name) errors.push(`${tag}: missing insurer/name`);
      if (!(p.baseYearly > 0)) errors.push(`${tag}: baseYearly must be > 0`);
      if (!(p.csr >= 70 && p.csr <= 100)) errors.push(`${tag}: csr out of range (70..100)`);
      if (!(p.hospitals > 0)) errors.push(`${tag}: hospitals must be > 0`);
      if (!(p.solvency >= 1.5)) warnings.push(`${tag}: solvency ${p.solvency} below IRDAI 1.5 minimum`);
      if (!["none", "single_ac", "pct_1"].includes(p.roomRentCap)) errors.push(`${tag}: invalid roomRentCap`);
    }
    if (Array.isArray(data.hospitals)) {
      data.hospitals.forEach((h, i) => {
        (h.plans || []).forEach((pid) => {
          if (!seen.has(pid)) errors.push(`hospitals[${i}] (${h.name}): unknown plan id '${pid}'`);
        });
      });
    }
  }

  if (warnings.length) {
    console.warn(`WARN [${rel}]:`);
    warnings.forEach((w) => console.warn("  -", w));
  }
  if (errors.length) {
    console.error(`FAIL [${rel}] (${errors.length} errors):`);
    errors.forEach((e) => console.error("  -", e));
    failed = true;
  } else {
    console.log(`PASS [${rel}]: ${data.plans.length} plans, ${(data.hospitals || []).length} hospitals, updated ${data.updatedAt}`);
  }
}

if (failed) process.exit(1);
