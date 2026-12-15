const S = require("../js/stats.js"); const ref = require("./ref_stats.json");
let worst = {}, fails = [];
for (const r of ref) {
  const got = S[r.fn](...r.args); const rel = Math.abs(got - r.val) / Math.max(Math.abs(r.val), 1e-300);
  const err = Math.min(rel, Math.abs(got - r.val) * (Math.abs(r.val) < 1e-8 ? 1e8 : 1));
  worst[r.fn] = Math.max(worst[r.fn] || 0, err);
  if (err > 1e-7 && Math.abs(got - r.val) > 1e-12) fails.push([r.fn, r.args, r.val, got]);
}
console.log(worst); console.log("fails:", fails.length); fails.slice(0, 10).forEach(f => console.log(JSON.stringify(f)));
