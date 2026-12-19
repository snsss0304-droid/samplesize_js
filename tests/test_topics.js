// เทียบหัวข้อ 1–6 กับแอป R ทุกตัวอักษร (ตัวเลข ข้อความ สูตร ตาราง หมายเหตุ ข้อความผิดพลาด)
const { CALCS, up } = require("../js/topics/common.js");
["topic1_noninferiority_equivalence", "topic2_casecontrol_cohort", "topic3_survival", "topic4_kappa", "topic5_regression", "topic6_mannwhitney_krejcie"].forEach(f => require("../js/topics/" + f + ".js"));
const ref = require("./ref_topics.json"), J = JSON.stringify, nul = x => x === undefined ? null : x;
let bad = 0; const cnt = {};
for (const r of ref) {
  const k = r.id + (r.error ? " (error)" : ""); cnt[k] = (cnt[k] || 0) + 1;
  let o; try { o = CALCS[r.id].compute(Object.assign({}, r.input)); } catch (e) { o = { error: e.message }; }
  const diff = [], cmp = (nm, a, b) => { if (J(nul(a)) !== J(nul(b))) diff.push(`${nm}\n   R : ${J(b)}\n   JS: ${J(a)}`); };
  cmp("error", o.error, r.error);
  if (!o.error && !r.error) {
    cmp("n", o.groups.map(g => up(g.n)), r.n); cmp("fin", o.groups.map(g => Math.min(up(g.n / 0.9), o.cap || Infinity)), r.fin);
    cmp("method", o.method, r.method); cmp("th", o.textTh, r.th); cmp("en", o.textEn, r.en); cmp("note", o.note, r.note); cmp("formula", o.formula, r.formula); cmp("refs", o.refs, r.refs);
    cmp("params", o.params, r.params); cmp("extra", o.extraBox, r.extra); cmp("compare", o.compare && { head: o.compare.head, rows: o.compare.rows }, r.compare);
    const c = o.curve, y = c.fun(c.at).reduce((a, b) => a + b, 0); cmp("curve", y, r.n.reduce((a, b) => a + b, 0));
  }
  if (diff.length) { bad++; if (bad <= 8) console.log(`--- ${r.id} ${J(r.input)}\n  ${diff.join("\n  ")}`); }
}
console.log(cnt); console.log(`${ref.length} scenarios, mismatches: ${bad}`); process.exit(bad ? 1 : 0);
