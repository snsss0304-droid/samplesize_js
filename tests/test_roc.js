const SS = require("../js/samplesize.js"); const ref = require("./ref_roc.json");
let worst = 0, fails = 0;
for (const r of ref) {
  const got = SS[r.fn](...r.args).nCases, rel = Math.abs(got - r.val) / r.val;
  worst = Math.max(worst, rel);
  if (rel > 1e-6 || Math.ceil(got) !== Math.ceil(r.val)) { fails++; console.log("FAIL", r.fn, JSON.stringify(r.args), r.val, got); }
}
console.log(`${ref.length} ROC cases, worst rel diff ${worst.toExponential(2)}, fails ${fails}`);
