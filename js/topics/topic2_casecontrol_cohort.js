/* =============================================================================
 * หัวข้อ 2 — Case-control / Cohort พร้อมช่อง Design effect
 * ========================================================================== */
(function (root) {
  "use strict";
  const T = (typeof module !== "undefined" && module.exports) ? require("./common.js") : root.Topics;
  const { S, up, fmt, pct, numS, pctn, fx, need, zAlpha, sidedTh, sidedEn, ratioS, num, select, hint, when, ALPHA, SIDED, POWER, CONF, findN, twoGroups, total, nTtest, curvePower, register } = T;
  const R = String.raw;

  // p1 = กลุ่มที่ 1 (case หรือ exposed), p0 = กลุ่มเปรียบเทียบ, r = n กลุ่มเปรียบเทียบ / n กลุ่มที่ 1; คืนค่า n กลุ่มที่ 1 ก่อนคูณ DEFF
  function nEpi(p1, p0, r, v, method) {
    const za = zAlpha(v.alpha, v.sided), zb = S.qnorm(v.power), pb = (p1 + r * p0) / (1 + r), d = Math.abs(p1 - p0);
    if (method === "kelsey") return (za + zb) ** 2 * pb * (1 - pb) * (r + 1) / (r * d * d);
    const fl = (za * Math.sqrt((r + 1) * pb * (1 - pb)) + zb * Math.sqrt(r * p1 * (1 - p1) + p0 * (1 - p0))) ** 2 / (r * d * d);
    return method === "fleiss" ? fl : fl / 4 * (1 + Math.sqrt(1 + 2 * (r + 1) / (fl * r * d))) ** 2;
  }
  function matched(p0, or, v) {                                                       // จับคู่ 1:1 (McNemar, Schlesselman 1982)
    const p1 = oddsP1(p0, or), P = or / (1 + or), m = (zAlpha(v.alpha, v.sided) / 2 + S.qnorm(v.power) * Math.sqrt(P * (1 - P))) ** 2 / (P - 0.5) ** 2;
    const pd = p0 * (1 - p1) + p1 * (1 - p0);
    return { pairs: m / pd, discordant: m, pd };
  }
  const oddsP1 = (p0, or) => or * p0 / (1 - p0 + or * p0);
  const deffOf = v => v.deff_mode === "icc" ? 1 + (v.m - 1) * v.icc : v.deff;

  const METHODS = [["Fleiss", "fleiss"], ["Fleiss + continuity correction", "fleiss_cc"], ["Kelsey", "kelsey"]];
  const nameOf = m => METHODS.find(x => x[1] === m)[0];
  const DEFF = [
    select("deff_mode", "Design effect (DEFF)", [["ระบุค่าเอง", "direct"], ["คำนวณจากขนาดคลัสเตอร์และ ICC", "icc"]]),
    when(v => v.deff_mode === "direct", num("deff", "ค่า Design effect", 1, 1, 20, 0.1), hint("สุ่มอย่างง่ายใช้ 1 ถ้าสุ่มแบบกลุ่ม (cluster) เช่น โรงพยาบาล หมู่บ้าน มักใช้ 1.5–2")),
    when(v => v.deff_mode === "icc", num("m", "ขนาดคลัสเตอร์เฉลี่ย (m)", 20, 1, 100000, 1), num("icc", "ICC (ρ)", 0.02, 0, 1, 0.01), hint("DEFF = 1 + (m − 1) × ICC"))
  ];
  const de3 = de => numS(Math.round(de * 1000) / 1000);
  const deffParams = (v, de) => (v.deff_mode === "icc" ? [["Cluster size (m)", numS(v.m)], ["ICC", numS(v.icc)]] : []).concat([["Design effect", de3(de)]]);
  const deffTh = de => de > 1 ? ` ปรับด้วย design effect เท่ากับ ${de3(de)}` : "", deffEn = de => de > 1 ? `, inflated by a design effect of ${de3(de)},` : "";
  const deffBox = (v, n) => v.deff_mode === "icc" ? ["จำนวนคลัสเตอร์โดยประมาณ", fmt(up(n / v.m)), `คลัสเตอร์ละ ${numS(v.m)} คน (ก่อนเผื่อ dropout)`] : null;
  const F_DEFF = R`<p><b>Design effect</b> (m = ขนาดคลัสเตอร์เฉลี่ย, ρ = ICC)</p>$$n_{adj} = n \times DEFF, \qquad DEFF = 1+(m-1)\rho$$`;
  const F_EPI = R`<p>\(p_1\) = กลุ่มที่ 1, \(p_0\) = กลุ่มเปรียบเทียบ, r = อัตราส่วน n กลุ่มเปรียบเทียบต่อกลุ่มที่ 1, \(\bar p = (p_1+rp_0)/(1+r)\)</p>` +
    R`<p><b>Fleiss</b></p>$$n_1 = \frac{\left[Z_{\alpha}\sqrt{(r+1)\bar p(1-\bar p)} + Z_{1-\beta}\sqrt{r\,p_1(1-p_1)+p_0(1-p_0)}\right]^2}{r\,(p_1-p_0)^2}$$` +
    R`<p><b>Fleiss + continuity correction</b></p>$$n_{1,cc} = \frac{n_1}{4}\left[1+\sqrt{1+\frac{2(r+1)}{n_1\,r\,|p_1-p_0|}}\right]^2$$` +
    R`<p><b>Kelsey</b></p>$$n_1 = \frac{(Z_{\alpha}+Z_{1-\beta})^2\,\bar p(1-\bar p)(r+1)}{r\,(p_1-p_0)^2}$$<p>\(Z_\alpha = Z_{1-\alpha/2}\) เมื่อทดสอบสองทาง</p>` + F_DEFF;
  const REFS = ["Fleiss JL, Levin B, Paik MC. Statistical Methods for Rates and Proportions. 3rd ed. Hoboken: John Wiley & Sons; 2003.",
    "Kelsey JL, Whittemore AS, Evans AS, Thompson WD. Methods in Observational Epidemiology. 2nd ed. New York: Oxford University Press; 1996."];
  const KISH = "Kish L. Survey Sampling. New York: John Wiley & Sons; 1965.";
  const compare = (p1, p0, v, de) => ({ head: ["Method", "Group 1", "Comparison", "Total N"],
    rows: METHODS.map(([n, m]) => { const g = twoGroups(nEpi(p1, p0, v.r, v, m) * de, v.r); return [n, fmt(g[0]), fmt(g[1]), fmt(g[0] + g[1])]; }) });
  const fewCells = (p1, p0, a, b) => Math.min(p1 * a, (1 - p1) * a, p0 * b, (1 - p0) * b) < 5 ? "จำนวนที่คาดในบางช่องของตาราง 2×2 น้อยกว่า 5 ราย ควรพิจารณาใช้ Fleiss + continuity correction" : null;
  const aRow = v => ["α", `${numS(v.alpha)} (${sidedEn(v.sided)})`];

  register("case_control", {
    title: "Case-control study",
    subtitle: "เปรียบเทียบสัดส่วนการสัมผัสปัจจัยเสี่ยงระหว่างกลุ่มผู้ป่วย (case) กับกลุ่มควบคุม (control) โดยกำหนด odds ratio ที่ต้องการตรวจพบ",
    fields: [
      select("design", "รูปแบบ", [["ไม่จับคู่ (Unmatched)", "un"], ["จับคู่ 1:1 (Matched)", "ma"]]),
      num("p0", "สัดส่วนการสัมผัสปัจจัยในกลุ่มควบคุม (p₀)", 0.3, 0.001, 0.999, 0.01), num("or", "Odds ratio ที่ต้องการตรวจพบ", 2, 0.01, 100, 0.1),
      when(v => v.design === "un", num("r", "จำนวน control ต่อ case 1 คน", 1, 0.1, 10, 1), select("method", "สูตรคำนวณ", METHODS)),
      ALPHA, SIDED, POWER, ...DEFF
    ],
    size(v) {
      need(Math.abs(v.or - 1) > 1e-9, "Odds ratio ต้องไม่เท่ากับ 1");
      const p1 = oddsP1(v.p0, v.or), de = deffOf(v), ma = v.design === "ma", m = ma ? matched(v.p0, v.or, v) : null;
      const raw = ma ? m.pairs : nEpi(p1, v.p0, v.r, v, v.method), g = twoGroups(raw * de, ma ? 1 : v.r);
      return { groups: [{ th: "กลุ่มผู้ป่วย (Case)", en: "cases", n: g[0] }, { th: "กลุ่มควบคุม (Control)", en: "controls", n: g[1] }], raw, p1, de, m };
    },
    report(v, s) {
      const [a, b] = s.groups.map(g => g.n), ma = v.design === "ma", mn = nameOf(v.method), r = ma ? 1 : v.r, p1s = fx(s.p1 * 100, 1);
      return {
        method: ma ? "Matched 1:1 (McNemar)" : mn, extraBox: deffBox(v, a + b),
        params: [["Design", ma ? "Matched 1:1" : "Unmatched"], ["Exposure in controls (p0)", numS(v.p0)], ["Odds ratio", numS(v.or)], ["Exposure in cases (p1, derived)", fx(s.p1, 4)]].concat(
          ma ? [["Discordant pairs needed", fmt(up(s.m.discordant))], ["Probability of discordance", fx(s.m.pd, 4)]] : [["Case:control ratio", ratioS(r)], ["Formula", mn]],
          [aRow(v), ["Power", pct(v.power)]], deffParams(v, s.de), [["n cases before DEFF", fmt(up(s.raw))]]),
        compare: ma ? null : compare(s.p1, v.p0, v, s.de),
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการศึกษาแบบ case-control ${ma ? "ชนิดจับคู่ 1:1" : `อัตราส่วนผู้ป่วยต่อกลุ่มควบคุม ${ratioS(r)}`} คาดว่าสัดส่วนการสัมผัสปัจจัยในกลุ่มควบคุมเท่ากับร้อยละ ${pctn(v.p0)} และต้องการตรวจพบ odds ratio เท่ากับ ${numS(v.or)} (สัดส่วนการสัมผัสในกลุ่มผู้ป่วยร้อยละ ${p1s}) ที่ระดับนัยสำคัญ ${numS(v.alpha)} (${sidedTh(v.sided)}) อำนาจการทดสอบร้อยละ ${pctn(v.power)}${deffTh(s.de)} คำนวณด้วย${ma ? "วิธี McNemar" : "สูตร " + mn} ต้องใช้กลุ่มผู้ป่วยอย่างน้อย ${fmt(a)} คน และกลุ่มควบคุมอย่างน้อย ${fmt(b)} คน รวม ${fmt(a + b)} คน`,
        textEn: `The sample size was calculated for ${ma ? "a 1:1 matched" : "an unmatched"} case-control study${ma ? "" : ` with a case-to-control ratio of ${ratioS(r)}`}. Assuming an exposure prevalence of ${pctn(v.p0)}% among controls and a minimum detectable odds ratio of ${numS(v.or)} (corresponding to ${p1s}% exposure among cases), a ${sidedEn(v.sided)} significance level of ${numS(v.alpha)} and ${pctn(v.power)}% power, the required sample size${deffEn(s.de)} using the ${ma ? "McNemar test method" : mn + " formula"} is at least ${fmt(a)} cases and ${fmt(b)} controls (total ${fmt(a + b)}).`,
        note: ma ? "สูตรจับคู่นี้สมมติว่าการสัมผัสปัจจัยภายในคู่เป็นอิสระต่อกัน หากตัวแปรที่ใช้จับคู่สัมพันธ์กับปัจจัยเสี่ยงมาก อาจต้องใช้จำนวนคู่มากกว่านี้" : fewCells(s.p1, v.p0, a, b),
        formula: R`$$p_1 = \frac{OR\cdot p_0}{1-p_0+OR\cdot p_0}$$` + (ma ? R`<p><b>จับคู่ 1:1</b> (m = จำนวนคู่ที่ต่างกัน, M = จำนวนคู่ทั้งหมด)</p>$$P=\frac{OR}{1+OR},\quad m=\frac{\left[Z_\alpha/2+Z_{1-\beta}\sqrt{P(1-P)}\right]^2}{(P-1/2)^2},\quad M=\frac{m}{p_0(1-p_1)+p_1(1-p_0)}$$` + F_DEFF : F_EPI),
        refs: (ma ? ["Schlesselman JJ. Case-Control Studies: Design, Conduct, Analysis. New York: Oxford University Press; 1982."] : REFS).concat(s.de > 1 ? [KISH] : [])
      };
    },
    curve: curvePower
  });

  register("cohort", {
    title: "Cohort study",
    subtitle: "เปรียบเทียบอุบัติการณ์ของผลลัพธ์ระหว่างกลุ่มที่สัมผัสกับไม่สัมผัสปัจจัย โดยกำหนด relative risk, odds ratio หรืออุบัติการณ์ของทั้งสองกลุ่ม",
    fields: [
      num("p0", "อุบัติการณ์ในกลุ่มไม่สัมผัส (p₀)", 0.1, 0.0001, 0.999, 0.01),
      select("eff", "ระบุขนาดอิทธิพลเป็น", [["Relative risk (RR)", "rr"], ["Odds ratio (OR)", "or"], ["อุบัติการณ์ในกลุ่มสัมผัส (p₁)", "p1"]]),
      when(v => v.eff === "rr", num("rr", "Relative risk ที่ต้องการตรวจพบ", 2, 0.01, 100, 0.1)),
      when(v => v.eff === "or", num("or", "Odds ratio ที่ต้องการตรวจพบ", 2, 0.01, 100, 0.1)),
      when(v => v.eff === "p1", num("p1", "อุบัติการณ์ในกลุ่มสัมผัส (p₁)", 0.2, 0.0001, 0.999, 0.01)),
      num("r", "จำนวนกลุ่มไม่สัมผัส ต่อ กลุ่มสัมผัส 1 คน", 1, 0.1, 20, 1), select("method", "สูตรคำนวณ", METHODS), ALPHA, SIDED, POWER, ...DEFF
    ],
    size(v) {
      const p1 = v.eff === "rr" ? v.rr * v.p0 : v.eff === "or" ? oddsP1(v.p0, v.or) : v.p1;
      need(p1 < 1, `RR × p₀ = ${numS(p1)} ซึ่งเป็นความน่าจะเป็นที่เกิน 1 กรุณาลด RR หรือ p₀`);
      need(Math.abs(p1 - v.p0) > 1e-9, "อุบัติการณ์ของสองกลุ่มต้องไม่เท่ากัน");
      const de = deffOf(v), raw = nEpi(p1, v.p0, v.r, v, v.method), g = twoGroups(raw * de, v.r);
      return { groups: [{ th: "กลุ่มสัมผัส (Exposed)", en: "exposed", n: g[0] }, { th: "กลุ่มไม่สัมผัส (Unexposed)", en: "unexposed", n: g[1] }], raw, p1, de };
    },
    report(v, s) {
      const [a, b] = s.groups.map(g => g.n), mn = nameOf(v.method), rr = s.p1 / v.p0, or = s.p1 * (1 - v.p0) / (v.p0 * (1 - s.p1)), p1s = numS(Math.round(s.p1 * 1e4) / 100);
      return {
        method: mn, extraBox: deffBox(v, a + b),
        params: [["Incidence in unexposed (p0)", numS(v.p0)], ["Incidence in exposed (p1)", fx(s.p1, 4)], ["Relative risk", fx(rr, 2)], ["Odds ratio", fx(or, 2)], ["Risk difference", fx(s.p1 - v.p0, 4)],
          ["Exposed:unexposed ratio", ratioS(v.r)], ["Formula", mn], aRow(v), ["Power", pct(v.power)]].concat(deffParams(v, s.de), [["n exposed before DEFF", fmt(up(s.raw))]]),
        compare: compare(s.p1, v.p0, v, s.de),
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการศึกษาแบบ cohort คาดว่าอุบัติการณ์ของผลลัพธ์ในกลุ่มไม่สัมผัสเท่ากับร้อยละ ${pctn(v.p0)} และในกลุ่มสัมผัสเท่ากับร้อยละ ${p1s} (relative risk = ${fx(rr, 2)}) อัตราส่วนกลุ่มสัมผัสต่อไม่สัมผัส ${ratioS(v.r)} ที่ระดับนัยสำคัญ ${numS(v.alpha)} (${sidedTh(v.sided)}) อำนาจการทดสอบร้อยละ ${pctn(v.power)}${deffTh(s.de)} คำนวณด้วยสูตร ${mn} ต้องใช้กลุ่มสัมผัสอย่างน้อย ${fmt(a)} คน และกลุ่มไม่สัมผัสอย่างน้อย ${fmt(b)} คน รวม ${fmt(a + b)} คน`,
        textEn: `The sample size was calculated for a cohort study with an exposed-to-unexposed ratio of ${ratioS(v.r)}. Assuming an incidence of ${pctn(v.p0)}% in the unexposed group and ${p1s}% in the exposed group (relative risk ${fx(rr, 2)}), a ${sidedEn(v.sided)} significance level of ${numS(v.alpha)} and ${pctn(v.power)}% power, the required sample size${deffEn(s.de)} using the ${mn} formula is at least ${fmt(a)} exposed and ${fmt(b)} unexposed participants (total ${fmt(a + b)}).`,
        note: fewCells(s.p1, v.p0, a, b),
        formula: R`$$p_1 = RR\times p_0 \quad\text{หรือ}\quad p_1 = \frac{OR\cdot p_0}{1-p_0+OR\cdot p_0}$$` + F_EPI,
        refs: REFS.concat(s.de > 1 ? [KISH] : [])
      };
    },
    curve: curvePower
  });
})(typeof window !== "undefined" ? window : globalThis);
