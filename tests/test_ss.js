const SS = require("../js/samplesize.js"); const ref = require("./ref_ss.json");
let fails = 0, worst = 0; const t0 = Date.now();
for (const r of ref) {
  const out = SS[r.fn](...r.args);
  let got;
  if (r.fn === "onePropTest") got = [out.nExact, out.nH, out.achievedPower, out.achievedAlpha];
  else if (r.fn === "twoPropTest") got = r.args[5] === "equivalence" ? [out.nPrimary, out.nSecondary] : [out.nPrimary, out.nSecondary, out.nNoCC];
  else if (r.fn === "twoPrecision") got = [out.n1];
  else if (r.fn === "wFrom2x2") got = [out];
  else got = [out.n];
  const exp = [].concat(r.val);
  exp.forEach((e, i) => {
    const rel = Math.abs(got[i] - e) / Math.abs(e); worst = Math.max(worst, rel);
    const ceilOk = Math.ceil(got[i] - 1e-9) === Math.ceil(e - 1e-9);
    if (rel > 1e-6 || !ceilOk) { fails++; console.log("FAIL", r.fn, JSON.stringify(r.args), "R:", e, "JS:", got[i]); }
  });
}
console.log(`${ref.length} cases, worst rel diff ${worst.toExponential(2)}, fails ${fails}, ${Date.now() - t0} ms`);
