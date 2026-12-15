const { CALCS, up } = require("../js/calculators.js"); const ref = require("./ref_calcs.json");
let bad = 0;
for (const [nm, r] of Object.entries(ref)) {
  const v = Object.assign({}, r.input);
  for (const k in v) if (!["conf","alpha","power","sided"].includes(k) && typeof v[k] === "string" && v[k] !== "" && !isNaN(+v[k])) v[k] = +v[k];
  const o = CALCS[r.id].compute(v);
  const n = o.groups.map(g => up(g.n));
  const okN = JSON.stringify(n) === JSON.stringify([].concat(r.n_req));
  const okTh = o.textTh === r.th, okEn = o.textEn === r.en, okM = o.method === r.method;
  if (!(okN && okTh && okEn && okM)) {
    bad++; console.log(`--- ${nm}: n ${okN ? "ok" : "R=" + r.n_req + " JS=" + n} th ${okTh} en ${okEn} method ${okM}`);
    if (!okTh) console.log(" R :", r.th, "\n JS:", o.textTh);
    if (!okEn) console.log(" R :", r.en, "\n JS:", o.textEn);
    if (!okM) console.log(" R :", r.method, "\n JS:", o.method);
  }
}
console.log(`${Object.keys(ref).length} scenarios, mismatches: ${bad}`);
