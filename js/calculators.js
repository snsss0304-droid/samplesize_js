/* =============================================================================
 * calculators.js — นิยามเครื่องคำนวณทั้ง 15 แบบ: ช่องกรอก, การคำนวณ, ข้อความรายงานไทย/อังกฤษ
 * ========================================================================== */
(function (root) {
  "use strict";
  const SS = (typeof module !== "undefined" && module.exports) ? require("./samplesize.js") : root.SS;
  const R = String.raw;

  // ---------- helpers ----------
  const up = x => Math.ceil(Math.round(x * 1e6) / 1e6);
  const fmt = (x, d = 0) => Number(x).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (x, d = 0) => fmt(x * 100, d) + "%";
  const f = (x, d) => Number(x).toFixed(d);
  const s = x => String(+(+x).toPrecision(12));         // แสดงตัวเลขแบบ R (%s)
  const altTh = a => ({ "two.sided": "สองทาง", greater: "ทางเดียว (มากกว่า)", less: "ทางเดียว (น้อยกว่า)", equivalence: "สมมูล (TOST)" })[a];
  const altEn = a => ({ "two.sided": "two-sided", greater: "one-sided (greater)", less: "one-sided (less)", equivalence: "equivalence (TOST)" })[a];
  const need = (ok, msg) => { if (!ok) throw new Error(msg); };
  const G = (th, n, en) => ({ th, en, n });

  // ---------- ช่องกรอกที่ใช้บ่อย ----------
  const ALPHA = { t: "select", id: "alpha", label: "ระดับนัยสำคัญ (α)", opts: [["0.05", "0.05"], ["0.01", "0.01"], ["0.10", "0.10"]], v: "0.05" };
  const POWER = { t: "select", id: "power", label: "อำนาจการทดสอบ (Power, 1 − β)", opts: [["80%", "0.80"], ["85%", "0.85"], ["90%", "0.90"], ["95%", "0.95"]], v: "0.80" };
  const CONF = { t: "select", id: "conf", label: "ระดับความเชื่อมั่น (Confidence level)", opts: [["95%", "0.95"], ["90%", "0.90"], ["99%", "0.99"]], v: "0.95" };
  const ALT = (eq = false) => ({ t: "select", id: "alt", label: "สมมติฐานทางเลือก (H₁)", v: "two.sided",
    opts: [["สองทาง (Two-sided)", "two.sided"], ["ทางเดียว: มากกว่า (Greater)", "greater"], ["ทางเดียว: น้อยกว่า (Less)", "less"]]
      .concat(eq ? [["สมมูล / TOST (Equivalence)", "equivalence"]] : []) });
  const num = (id, label, v, min, max, step, extra = {}) => Object.assign({ t: "num", id, label, v, min, max, step }, extra);
  const range = (id, label, min, max, v, step) => ({ t: "range", id, label, min, max, v, step });
  const hint = text => ({ t: "hint", text });
  const when = (show, ...fields) => ({ t: "group", show, fields });

  const PROP_METHODS = [["Wilson score (แนะนำ)", "wilson"], ["Clopper–Pearson (Exact)", "exact"], ["Agresti–Coull", "agresti-coull"], ["Wald (Normal approximation)", "wald"]];
  const propLabel = m => PROP_METHODS.find(x => x[1] === m)[0].replace(" (แนะนำ)", "");
  const PRESIZE = "Haynes AG, Lenz A, Stalder O, Limacher A. presize: An R-package for precision-based sample size calculation in clinical research. J Open Source Softw. 2021;6(60):3118.";
  const COHEN = "Cohen J. Statistical Power Analysis for the Behavioral Sciences. 2nd ed. Lawrence Erlbaum; 1988.";
  const PWR = "Champely S. pwr: Basic Functions for Power Analysis. R package (formulas reproduced in JavaScript).";

  const C = {};

  // ===========================================================================
  // 1. SURVEY
  // ===========================================================================
  C.survey = {
    title: "งานวิจัยเชิงสำรวจ (Survey)",
    subtitle: "ประมาณค่าสัดส่วนในประชากรด้วยสูตร Cochran (1977) หรือ Taro Yamane (1967)",
    fields: [
      { t: "select", id: "fml", label: "สูตรคำนวณ", v: "cochran_inf", opts: [["Cochran — ไม่ทราบจำนวนประชากร", "cochran_inf"],
        ["Cochran (ปรับแก้ FPC) — ทราบจำนวนประชากร N", "cochran_fin"], ["Taro Yamane — ทราบจำนวนประชากร N", "yamane"]] },
      when(v => v.fml !== "cochran_inf", num("N", "จำนวนประชากรทั้งหมด (N)", 1000, 10, null, 10)),
      when(v => v.fml !== "yamane", CONF, range("p", "สัดส่วนที่คาดว่าจะพบ (p)", 0.01, 0.99, 0.5, 0.01),
        hint("ถ้าไม่ทราบ ให้ใช้ p = 0.50 ซึ่งให้ขนาดตัวอย่างมากที่สุด (ปลอดภัยที่สุด)")),
      num("e", "ความคลาดเคลื่อนที่ยอมรับได้ (e, ±)", 0.05, 0.01, 0.2, 0.01)
    ],
    compute(v) {
      const fm = v.fml, conf = +v.conf;
      need(v.e > 0 && v.e < 0.5, "ค่า e ต้องอยู่ระหว่าง 0 ถึง 0.5");
      if (fm !== "cochran_inf") need(v.N >= 2, "กรุณาระบุจำนวนประชากร N");
      const r = SS.survey(fm, v.p, v.e, conf, v.N), n = up(r.n);
      const nm = { cochran_inf: "Cochran (1977)", cochran_fin: "Cochran (1977) with finite population correction", yamane: "Taro Yamane (1967)" }[fm];
      let th, en;
      if (fm === "yamane") {
        th = `การคำนวณขนาดกลุ่มตัวอย่างใช้สูตรของ Taro Yamane (1967) จากประชากรจำนวน ${fmt(v.N)} คน ที่ระดับความเชื่อมั่นร้อยละ 95 และความคลาดเคลื่อนที่ยอมรับได้ ±${pct(v.e, 1)} ได้ขนาดกลุ่มตัวอย่างอย่างน้อย ${fmt(n)} คน`;
        en = `The sample size was calculated using Taro Yamane's (1967) formula for a population of ${fmt(v.N)}, assuming a 95% confidence level and a margin of error of ±${pct(v.e, 1)}. A minimum of ${fmt(n)} participants is required.`;
      } else {
        const fth = fm === "cochran_fin" ? ` และปรับแก้ด้วยจำนวนประชากร (N = ${fmt(v.N)} คน)` : "";
        const fen = fm === "cochran_fin" ? `, with finite population correction (N = ${fmt(v.N)})` : "";
        th = `การคำนวณขนาดกลุ่มตัวอย่างใช้สูตรของ Cochran (1977)${fth} กำหนดระดับความเชื่อมั่นร้อยละ ${fmt(conf * 100)} (Z = ${f(r.z, 3)}) สัดส่วนที่คาดว่าจะพบ p = ${f(v.p, 2)} และความคลาดเคลื่อนที่ยอมรับได้ ±${pct(v.e, 1)} ได้ขนาดกลุ่มตัวอย่างอย่างน้อย ${fmt(n)} คน`;
        en = `The sample size was calculated using Cochran's (1977) formula${fen}, assuming an expected proportion of ${f(v.p, 2)}, a ${fmt(conf * 100)}% confidence level (Z = ${f(r.z, 3)}) and a margin of error of ±${pct(v.e, 1)}. A minimum of ${fmt(n)} participants is required.`;
      }
      return {
        method: nm, groups: [G("ทั้งหมด", r.n)],
        params: fm === "yamane" ? [["Formula", nm], ["Population N", fmt(v.N)], ["Margin of error (e)", s(v.e)]]
          : [["Formula", nm], ["Population N", fm === "cochran_fin" ? fmt(v.N) : "unknown (infinite)"], ["Confidence level", pct(conf)],
            ["Expected proportion (p)", s(v.p)], ["Margin of error (e)", s(v.e)], ["n0 (before FPC)", fmt(r.n0, 2)]],
        textTh: th, textEn: en,
        note: fm === "yamane" ? "สูตร Yamane สมมติว่า p = 0.5 และความเชื่อมั่น 95% เสมอ หากต้องการระบุ p หรือระดับความเชื่อมั่นเอง ให้ใช้สูตร Cochran (ปรับแก้ FPC) แทน" : null,
        formula: { cochran_inf: R`$$n_0 = \frac{Z_{1-\alpha/2}^2\,p(1-p)}{e^2}$$`,
          cochran_fin: R`$$n_0 = \frac{Z_{1-\alpha/2}^2\,p(1-p)}{e^2}, \qquad n = \frac{n_0}{1 + \dfrac{n_0 - 1}{N}}$$`,
          yamane: R`$$n = \frac{N}{1 + N e^2}$$` }[fm],
        refs: ["Cochran WG. Sampling Techniques. 3rd ed. New York: John Wiley & Sons; 1977.",
          "Yamane T. Statistics: An Introductory Analysis. 2nd ed. New York: Harper and Row; 1967."]
      };
    }
  };

  // ===========================================================================
  // 2. PROPORTION PRECISION
  // ===========================================================================
  C.prop_prec = {
    title: "ประมาณค่าสัดส่วน / ความชุก (Precision)",
    subtitle: "หาขนาดตัวอย่างเพื่อประมาณสัดส่วน (เช่น ความชุก, อัตราการเกิดภาวะแทรกซ้อน) ให้ได้ช่วงเชื่อมั่นแคบตามต้องการ",
    fields: [
      range("p", "สัดส่วนที่คาดว่าจะพบ (p)", 0.01, 0.99, 0.25, 0.01),
      num("d", "ความคลาดเคลื่อนที่ยอมรับได้ (±d)", 0.05, 0.005, 0.25, 0.005),
      hint("เช่น p = 0.25 และ d = 0.05 หมายถึงต้องการช่วงเชื่อมั่นประมาณ 0.20–0.30 (ความกว้างทั้งหมด = 2d)"),
      CONF, { t: "select", id: "method", label: "วิธีสร้างช่วงเชื่อมั่น", opts: PROP_METHODS, v: "wilson" }
    ],
    compute(v) {
      const conf = +v.conf, w = 2 * v.d;
      need(v.d > 0 && v.d < 0.5, "±d ต้องอยู่ระหว่าง 0 ถึง 0.5");
      const r = SS.propPrecision(v.p, w, conf, v.method), n = up(r.n);
      const cmp = PROP_METHODS.map(([, m]) => { const x = SS.propPrecision(v.p, w, conf, m);
        return [propLabel(m), fmt(up(x.n)), `[${f(x.lwr, 3)}, ${f(x.upr, 3)}]`]; });
      return {
        method: propLabel(v.method) + " CI", groups: [G("ทั้งหมด", r.n)],
        params: [["Expected proportion (p)", s(v.p)], ["Margin of error (±d)", s(v.d)], ["Full CI width (2d)", s(w)], ["Confidence level", pct(conf)], ["CI method", propLabel(v.method)]],
        compare: { head: ["Method", "Required n", "Expected CI"], rows: cmp },
        textTh: `การคำนวณขนาดตัวอย่างเพื่อประมาณค่าสัดส่วนในประชากร โดยคาดว่าสัดส่วนเท่ากับ ${f(v.p, 2)} (ร้อยละ ${fmt(v.p * 100, 1)}) อ้างอิงจากการทบทวนวรรณกรรม กำหนดความคลาดเคลื่อนที่ยอมรับได้ ±${pct(v.d, 1)} (ความกว้างช่วงเชื่อมั่นรวม ${f(w, 3)}) ที่ระดับความเชื่อมั่นร้อยละ ${fmt(conf * 100)} โดยใช้ช่วงเชื่อมั่นแบบ ${propLabel(v.method)} ต้องใช้ขนาดตัวอย่างอย่างน้อย ${fmt(n)} คน (ช่วงเชื่อมั่นที่คาดว่าจะได้ ${f(r.lwr, 3)}–${f(r.upr, 3)})`,
        textEn: `The sample size was calculated to estimate a single proportion with a specified precision. Assuming an anticipated proportion of ${f(v.p, 2)} based on previous literature, a desired margin of error of ±${pct(v.d, 1)} (total confidence interval width ${f(w, 3)}) and a ${fmt(conf * 100)}% confidence level using the ${propLabel(v.method)} interval, a minimum of ${fmt(n)} participants is required (expected CI ${f(r.lwr, 3)} to ${f(r.upr, 3)}).`,
        formula: R`<p><b>Wald</b></p>$$n = \frac{Z_{1-\alpha/2}^2\,p(1-p)}{d^2}$$` +
          R`<p><b>Wilson score</b> (แก้หา n เชิงตัวเลขให้ความกว้าง = 2d)</p>$$\text{Width} = \frac{2Z\sqrt{np(1-p) + Z^2/4}}{n + Z^2}$$` +
          R`<p><b>Agresti–Coull</b></p>$$\tilde n = n + Z^2,\; \tilde p = \frac{np + Z^2/2}{\tilde n},\; \text{Width} = 2Z\sqrt{\tilde p(1-\tilde p)/\tilde n}$$` +
          R`<p><b>Clopper–Pearson (Exact)</b> — ใช้ quantile ของ Beta distribution (x = np)</p>$$\text{Width} = B\!\left(1-\tfrac{\alpha}{2};x+1,n-x\right) - B\!\left(\tfrac{\alpha}{2};x,n-x+1\right)$$`,
        curve: { fun: r.widthFun, n: r.n, min: 5, target: w, xlab: "ขนาดตัวอย่าง (n)" },
        refs: ["Newcombe RG. Two-sided confidence intervals for the single proportion: comparison of seven methods. Stat Med. 1998;17:857-72.", PRESIZE]
      };
    }
  };

  // ===========================================================================
  // 3. MEAN PRECISION
  // ===========================================================================
  C.mean_prec = {
    title: "ประมาณค่าเฉลี่ย (Precision of a mean)",
    subtitle: "หาขนาดตัวอย่างเพื่อประมาณค่าเฉลี่ยของประชากร (เช่น ระดับน้ำตาล, คะแนนคุณภาพชีวิต) ให้ได้ความแม่นยำตามต้องการ",
    fields: [
      num("mean", "ค่าเฉลี่ยที่คาดว่าจะพบ (μ) — ใช้แสดงผลเท่านั้น", 100),
      num("sd", "ส่วนเบี่ยงเบนมาตรฐาน (SD)", 15, 0.001),
      num("E", "ความคลาดเคลื่อนที่ยอมรับได้ (±E, หน่วยเดียวกับข้อมูล)", 2.5, 0.0001),
      hint("ความกว้างช่วงเชื่อมั่นทั้งหมด = 2E เช่น μ = 100, E = 2.5 → CI ประมาณ 97.5–102.5"),
      CONF
    ],
    compute(v) {
      const conf = +v.conf;
      need(v.sd > 0 && v.E > 0, "SD และ E ต้องมากกว่า 0");
      const r = SS.meanPrecision(v.sd, 2 * v.E, conf), n = up(r.n), hw = r.widthFun(n) / 2;
      return {
        method: "t-based confidence interval", groups: [G("ทั้งหมด", r.n)],
        params: [["Expected mean", s(v.mean)], ["SD", s(v.sd)], ["Margin of error (±E)", s(v.E)], ["Full CI width", s(2 * v.E)], ["Confidence level", pct(conf)]],
        compare: { head: ["Method", "Required n"], rows: [["t-distribution (ใช้รายงาน)", fmt(n)], ["Normal (Z) approximation", fmt(up(r.nZ))]] },
        textTh: `การคำนวณขนาดตัวอย่างเพื่อประมาณค่าเฉลี่ยของประชากร โดยคาดว่าค่าเฉลี่ยเท่ากับ ${s(v.mean)} และส่วนเบี่ยงเบนมาตรฐานเท่ากับ ${s(v.sd)} อ้างอิงจากการศึกษาที่ผ่านมา กำหนดความคลาดเคลื่อนที่ยอมรับได้ ±${s(v.E)} ที่ระดับความเชื่อมั่นร้อยละ ${fmt(conf * 100)} ต้องใช้ขนาดตัวอย่างอย่างน้อย ${fmt(n)} คน (ช่วงเชื่อมั่นที่คาดว่าจะได้ ${f(v.mean - hw, 2)}–${f(v.mean + hw, 2)})`,
        textEn: `The sample size was calculated to estimate a population mean with a specified precision. Assuming a mean of ${s(v.mean)} and a standard deviation of ${s(v.sd)} based on previous studies, a minimum of ${fmt(n)} participants is required to estimate the mean within ±${s(v.E)} at a ${fmt(conf * 100)}% confidence level (expected CI ${f(v.mean - hw, 2)} to ${f(v.mean + hw, 2)}).`,
        formula: R`$$\text{CI} = \bar x \pm t_{1-\alpha/2,\,n-1}\frac{SD}{\sqrt n}$$<p>หาค่า n ที่น้อยที่สุดซึ่ง \(t_{1-\alpha/2,n-1}\,SD/\sqrt n \le E\) โดยค่าประมาณเริ่มต้นคือ</p>$$n \approx \left(\frac{Z_{1-\alpha/2}\,SD}{E}\right)^2$$`,
        curve: { fun: r.widthFun, n: r.n, min: 3, target: 2 * v.E, xlab: "ขนาดตัวอย่าง (n)" },
        refs: [PRESIZE, "Chow SC, Shao J, Wang H, Lokhnygina Y. Sample Size Calculations in Clinical Research. 3rd ed. CRC Press; 2017."]
      };
    }
  };

  // ===========================================================================
  // 4. TWO-GROUP PRECISION
  // ===========================================================================
  C.two_prec = {
    title: "ประมาณค่าความแตกต่างระหว่าง 2 กลุ่ม (Precision)",
    subtitle: "Risk difference, Odds ratio หรือ Mean difference — เน้นความแคบของช่วงเชื่อมั่นแทนค่า p-value (Bland, 2009)",
    fields: [
      { t: "select", id: "type", label: "ค่าที่ต้องการประมาณ", v: "rd", opts: [["Risk difference (p₁ − p₂)", "rd"], ["Odds ratio", "or"], ["Mean difference (μ₁ − μ₂)", "md"]] },
      when(v => v.type !== "md", range("p1", "สัดส่วนในกลุ่ม 1 (p₁)", 0.01, 0.99, 0.30, 0.01), range("p2", "สัดส่วนในกลุ่ม 2 (p₂)", 0.01, 0.99, 0.15, 0.01)),
      when(v => v.type === "rd", { t: "select", id: "rd_method", label: "วิธีสร้างช่วงเชื่อมั่น", v: "newcombe", opts: [["Newcombe hybrid score (แนะนำ)", "newcombe"], ["Wald", "wald"]] }),
      when(v => v.type === "md", num("delta", "ผลต่างค่าเฉลี่ยที่คาดไว้ (μ₁ − μ₂)", 2), num("sd1", "SD กลุ่ม 1", 5, 0.001), num("sd2", "SD กลุ่ม 2", 5, 0.001)),
      num("r", "อัตราส่วนจำนวน (r = n₂ / n₁)", 1, 0.1, 10, 0.1),
      num("w", "ความกว้างช่วงเชื่อมั่นทั้งหมดที่ต้องการ", 0.15, 0.0001),
      hint("ระบุความกว้างทั้งหมด (upper − lower) ในหน่วยเดียวกับค่าที่ประมาณ — สำหรับ Odds ratio คือความกว้างบนสเกล OR"),
      CONF
    ],
    compute(v) {
      const conf = +v.conf, t = v.type;
      need(v.w > 0 && v.r > 0, "ความกว้างและอัตราส่วน r ต้องมากกว่า 0");
      if (t === "or") need(v.p1 !== v.p2, "Odds ratio ต้องใช้ p₁ ≠ p₂");
      const r = SS.twoPrecision(t, v.w, v.r, conf, { p1: v.p1, p2: v.p2, method: v.rd_method, delta: v.delta, sd1: v.sd1, sd2: v.sd2 });
      const n1 = up(r.n1), n2 = up(r.n2);
      const lab = { rd: "risk difference", or: "odds ratio", md: "mean difference" }[t];
      const labth = { rd: "ผลต่างของสัดส่วน (risk difference)", or: "อัตราส่วนออดส์ (odds ratio)", md: "ผลต่างของค่าเฉลี่ย (mean difference)" }[t];
      const mth = { rd: v.rd_method === "newcombe" ? "Newcombe hybrid score CI" : "Wald CI", or: "Woolf (logit) CI", md: "t-based CI" }[t];
      const bth = t === "md" ? `ผลต่างค่าเฉลี่ยที่คาดไว้ ${s(v.delta)}, SD กลุ่ม 1 = ${s(v.sd1)} และกลุ่ม 2 = ${s(v.sd2)}` : `สัดส่วนในกลุ่ม 1 = ${f(v.p1, 2)} และกลุ่ม 2 = ${f(v.p2, 2)}`;
      const ben = t === "md" ? `an expected mean difference of ${s(v.delta)} with SDs of ${s(v.sd1)} and ${s(v.sd2)}` : `expected proportions of ${f(v.p1, 2)} and ${f(v.p2, 2)}`;
      return {
        method: mth, groups: [G("กลุ่ม 1 (n₁)", r.n1, "group 1"), G("กลุ่ม 2 (n₂)", r.n2, "group 2")],
        params: [["Estimand", lab], ["CI method", mth]].concat(t === "md" ? [["Mean difference", s(v.delta)], ["SD1", s(v.sd1)], ["SD2", s(v.sd2)]] : [["p1", s(v.p1)], ["p2", s(v.p2)]],
          [["Allocation r = n2/n1", s(v.r)], ["Target CI width", s(v.w)], ["Confidence level", pct(conf)], ["Point estimate", fmt(r.est, 3)], ["Expected CI", `[${f(r.lwr, 3)}, ${f(r.upr, 3)}]`]]),
        textTh: `การคำนวณขนาดตัวอย่างอาศัยแนวคิดความแม่นยำของการประมาณค่า (precision-based) สำหรับ${labth} โดยกำหนด${bth} อัตราส่วนกลุ่มตัวอย่าง 1:${s(v.r)} และต้องการความกว้างของช่วงเชื่อมั่นร้อยละ ${fmt(conf * 100)} ไม่เกิน ${s(v.w)} (${mth}) ต้องใช้กลุ่มตัวอย่างอย่างน้อยกลุ่มที่ 1 จำนวน ${fmt(n1)} คน และกลุ่มที่ 2 จำนวน ${fmt(n2)} คน รวม ${fmt(n1 + n2)} คน`,
        textEn: `A precision-based approach was used to determine the sample size for estimating the ${lab}. Assuming ${ben}, an allocation ratio of 1:${s(v.r)} and a desired ${fmt(conf * 100)}% confidence interval width of ${s(v.w)} (${mth}), ${fmt(n1)} participants in group 1 and ${fmt(n2)} in group 2 (total ${fmt(n1 + n2)}) are required.`,
        formula: {
          rd: R`<p><b>Newcombe (1998) hybrid score</b> — ใช้ขอบเขต Wilson ของแต่ละกลุ่ม \((l_i, u_i)\)</p>$$L = \hat d - \sqrt{(p_1-l_1)^2 + (u_2-p_2)^2},\quad U = \hat d + \sqrt{(u_1-p_1)^2 + (p_2-l_2)^2}$$<p><b>Wald</b></p>$$\hat d \pm Z\sqrt{\frac{p_1q_1}{n_1} + \frac{p_2q_2}{n_2}}$$`,
          or: R`$$\ln OR \pm Z\sqrt{\frac{1}{n_1p_1} + \frac{1}{n_1q_1} + \frac{1}{n_2p_2} + \frac{1}{n_2q_2}},\quad \text{Width} = e^{U} - e^{L}$$`,
          md: R`$$\hat\Delta \pm t_{1-\alpha/2,\,n_1+n_2-2}\sqrt{\frac{SD_1^2}{n_1} + \frac{SD_2^2}{n_2}}$$` }[t],
        curve: { fun: r.widthFun, n: r.n1, min: 5, target: v.w, xlab: "ขนาดตัวอย่างกลุ่ม 1 (n₁)" },
        refs: ["Bland JM. The tyranny of power: is there a better way to calculate sample size? BMJ. 2009;339:b3985.",
          "Newcombe RG. Interval estimation for the difference between independent proportions. Stat Med. 1998;17:873-90.", PRESIZE]
      };
    }
  };

  // ===========================================================================
  // 5. MEANS TEST
  // ===========================================================================
  C.means_test = {
    title: "เปรียบเทียบค่าเฉลี่ย (t-test / ANOVA)",
    subtitle: "Independent t-test, Paired t-test, One-sample t-test และ One-way ANOVA (Power analysis)",
    fields: [
      { t: "select", id: "test", label: "สถิติทดสอบ", v: "two_sample", opts: [["Independent t-test (2 กลุ่มอิสระ)", "two_sample"],
        ["Paired t-test (ก่อน–หลัง กลุ่มเดียว)", "paired"], ["One-sample t-test (เทียบกับค่าอ้างอิง)", "one_sample"], ["One-way ANOVA (≥ 3 กลุ่ม)", "anova"]] },
      when(v => v.test === "anova", num("k", "จำนวนกลุ่ม (k)", 3, 3, 20, 1), num("f", "Effect size (Cohen's f)", 0.25, 0.01, 2, 0.01),
        hint("เกณฑ์ Cohen: f = 0.10 เล็ก, 0.25 กลาง, 0.40 ใหญ่")),
      when(v => v.test !== "anova",
        { t: "radio", id: "es_mode", label: "ระบุขนาดอิทธิพลจาก", v: "raw", opts: [["ค่าเฉลี่ยและ SD", "raw"], ["Cohen's d โดยตรง", "d"]] },
        when(v => v.es_mode === "d", num("d", "Effect size (Cohen's d)", 0.5, 0.01, 5, 0.05), hint("เกณฑ์ Cohen: d = 0.2 เล็ก, 0.5 กลาง, 0.8 ใหญ่")),
        when(v => v.es_mode === "raw", num("diff", "ผลต่างค่าเฉลี่ยที่มีนัยสำคัญทางคลินิก (Δ)", 5), num("sd", "SD (กลุ่มรวม / SD ของผลต่างสำหรับ paired)", 10, 0.001)),
        when(v => v.test === "two_sample", num("r", "อัตราส่วนจำนวน (r = n₂ / n₁)", 1, 0.25, 10, 0.25)),
        ALT()),
      ALPHA, POWER
    ],
    compute(v) {
      const a = +v.alpha, pw = +v.power, t = v.test;
      const es = t === "anova" ? v.f : v.es_mode === "d" ? v.d : Math.abs(v.diff) / v.sd;
      need(es > 0, "ขนาดอิทธิพลต้องมากกว่า 0");
      const alt = t === "anova" ? "two.sided" : v.alt, rr = t === "two_sample" ? v.r : 1;
      const r = SS.meansTest(t, alt === "less" ? -es : es, a, pw, v.k, alt, rr);
      const esl = t === "anova" ? `Cohen's f = ${f(es, 3)}` : `Cohen's d = ${f(es, 3)}`;
      const rawTh = t !== "anova" && v.es_mode === "raw" ? ` (คำนวณจากผลต่างค่าเฉลี่ย ${s(v.diff)} และ SD ${s(v.sd)})` : "";
      const rawEn = t !== "anova" && v.es_mode === "raw" ? ` (mean difference of ${s(v.diff)}, SD ${s(v.sd)})` : "";
      const nm = { two_sample: "Independent t-test", paired: "Paired t-test", one_sample: "One-sample t-test", anova: "One-way ANOVA" }[t];
      let g;
      if (t === "two_sample") g = [G("กลุ่ม 1 (n₁)", r.n, "group 1"), G("กลุ่ม 2 (n₂)", r.n * rr, "group 2")];
      else if (t === "anova") g = Array.from({ length: v.k }, (_, i) => G(`กลุ่ม ${i + 1}`, r.n, `group ${i + 1}`));
      else g = [G("ทั้งหมด", r.n)];
      const ng = g.map(x => up(x.n)), tot = ng.reduce((p, c) => p + c, 0);
      const perTh = t === "two_sample" ? `กลุ่มที่ 1 จำนวน ${fmt(ng[0])} คน และกลุ่มที่ 2 จำนวน ${fmt(ng[1])} คน รวม ${fmt(tot)} คน` : t === "anova" ? `กลุ่มละ ${fmt(ng[0])} คน รวม ${fmt(tot)} คน` : `${fmt(tot)} คน`;
      const perEn = t === "two_sample" ? `${fmt(ng[0])} participants in group 1 and ${fmt(ng[1])} in group 2 (total ${fmt(tot)})` : t === "anova" ? `${fmt(ng[0])} participants per group (total ${fmt(tot)})` : `${fmt(tot)} participants`;
      return {
        method: nm, groups: g,
        params: [["Test", nm], ["Effect size", esl], ["Alternative", altEn(alt)], ["Alpha", s(a)], ["Power", pct(pw)],
          ["Groups (k)", String(t === "anova" ? v.k : t === "two_sample" ? 2 : 1)], ["Allocation r", t === "two_sample" ? s(rr) : "-"]],
        textTh: `การคำนวณขนาดตัวอย่างใช้การวิเคราะห์อำนาจการทดสอบ (power analysis) สำหรับสถิติ ${nm} แบบ${altTh(alt)} กำหนดขนาดอิทธิพล ${esl}${rawTh} ระดับนัยสำคัญ α = ${s(a)} และอำนาจการทดสอบร้อยละ ${fmt(pw * 100)} ต้องใช้กลุ่มตัวอย่างอย่างน้อย ${perTh}`,
        textEn: `A power analysis was performed for a ${altEn(alt)} ${nm}. Assuming an effect size of ${esl}${rawEn}, a significance level of ${s(a)} and ${fmt(pw * 100)}% power, a minimum of ${perEn} is required.`,
        formula: t === "anova"
          ? R`$$f = \frac{\sigma_{\mu}}{\sigma},\qquad \lambda = k\,n\,f^2,\qquad 1-\beta = P\left(F_{k-1,\,k(n-1),\,\lambda} > F_{1-\alpha;\,k-1,\,k(n-1)}\right)$$`
          : R`$$d = \frac{|\mu_1 - \mu_2|}{SD}\qquad n \approx \frac{(1 + 1/r)(Z_{1-\alpha/2} + Z_{1-\beta})^2}{d^2}\;\text{(ประมาณ)}$$<p>ค่าที่รายงานคำนวณแบบแม่นตรงด้วยการแจกแจง non-central t (สูตรเดียวกับ <code>pwr::pwr.t.test</code>)</p>`,
        refs: [COHEN, PWR]
      };
    }
  };

  // ===========================================================================
  // 6. ONE PROPORTION TEST
  // ===========================================================================
  C.one_prop_test = {
    title: "ทดสอบสัดส่วนกลุ่มเดียวเทียบค่าอ้างอิง",
    subtitle: "Exact binomial test และ Cohen's h — รองรับทั้งการทดสอบความแตกต่างและการทดสอบความสมมูล (TOST)",
    fields: [
      range("p0", "สัดส่วนอ้างอิง / ภายใต้ H₀ (p₀)", 0.01, 0.99, 0.70, 0.01),
      range("p1", "สัดส่วนที่คาดว่าจะพบในการศึกษา (p₁)", 0.01, 0.99, 0.80, 0.01),
      ALT(true),
      when(v => v.alt === "equivalence", range("margin", "ขอบเขตความสมมูล (±δ)", 0.01, 0.3, 0.10, 0.01)),
      ALPHA, POWER,
      { t: "radio", id: "primary", label: "วิธีหลักที่ใช้รายงาน", v: "exact", opts: [["Exact binomial", "exact"], ["Cohen's h (normal approx.)", "h"]] }
    ],
    compute(v) {
      const a = +v.alpha, pw = +v.power, alt = v.alt;
      if (alt === "equivalence") {
        need(v.p0 - v.margin > 0 && v.p0 + v.margin < 1, "p₀ ± δ ต้องอยู่ระหว่าง 0 ถึง 1");
        need(Math.abs(v.p1 - v.p0) < v.margin, "สำหรับการทดสอบความสมมูล |p₁ − p₀| ต้องน้อยกว่า δ");
      } else {
        need(v.p1 !== v.p0, "p₁ ต้องไม่เท่ากับ p₀ (ถ้าต้องการประมาณค่าให้ใช้หน้า 'ประมาณค่าสัดส่วน')");
        need(!(alt === "greater" && v.p1 <= v.p0), "สมมติฐาน 'มากกว่า' ต้องมี p₁ > p₀");
        need(!(alt === "less" && v.p1 >= v.p0), "สมมติฐาน 'น้อยกว่า' ต้องมี p₁ < p₀");
      }
      const r = SS.onePropTest(v.p0, v.p1, a, pw, alt, v.margin);
      const ex = v.primary === "exact", n = ex ? r.nExact : r.nH;
      const mth = ex ? "Exact binomial test" : "Cohen's h (arcsine) normal approximation";
      const eqTh = alt === "equivalence" ? ` ภายใต้ขอบเขตความสมมูล ±${pct(v.margin)}` : "";
      const eqEn = alt === "equivalence" ? ` with an equivalence margin of ±${pct(v.margin)}` : "";
      return {
        method: mth, groups: [G("ทั้งหมด", n)],
        extraBox: ex ? ["Power / α ที่ได้จริง (exact)", `${f(r.achievedPower * 100, 1)}%`, `α จริง = ${f(r.achievedAlpha, 4)}`] : null,
        params: [["p0", s(v.p0)], ["p1", s(v.p1)], ["Alternative", altEn(alt)], ["Equivalence margin", alt === "equivalence" ? s(v.margin) : "-"],
          ["Alpha", s(a)], ["Target power", pct(pw)], ["Cohen's h", fmt(r.h, 4)]],
        compare: { head: ["Method", "Required n", "Achieved power / α"], rows: [["Exact binomial", fmt(r.nExact), `${f(r.achievedPower * 100, 1)}% / ${f(r.achievedAlpha, 4)}`],
          ["Cohen's h (normal approx.)", fmt(up(r.nH)), "nominal"]] },
        note: ex ? "การทดสอบแบบ exact binomial มีลักษณะ 'ฟันเลื่อย' (saw-tooth): ค่า n ที่มากกว่าค่าที่คำนวณได้เล็กน้อยบางค่าอาจให้ power ต่ำกว่าเป้าหมาย ควรใช้ n ตามที่คำนวณหรือตรวจสอบ power ที่ n สุดท้ายอีกครั้ง" : null,
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการทดสอบสัดส่วนของกลุ่มตัวอย่างกลุ่มเดียวแบบ${altTh(alt)} โดยใช้ ${mth} เพื่อเปรียบเทียบสัดส่วนที่คาดว่าจะพบ p₁ = ${f(v.p1, 2)} กับค่าอ้างอิง p₀ = ${f(v.p0, 2)}${eqTh} กำหนดระดับนัยสำคัญ α = ${s(a)} และอำนาจการทดสอบร้อยละ ${fmt(pw * 100)} ต้องใช้ขนาดตัวอย่างอย่างน้อย ${fmt(up(n))} คน`,
        textEn: `The sample size was calculated for a one-sample ${altEn(alt)} test of a proportion using the ${mth}. Assuming an expected proportion of ${f(v.p1, 2)} versus a reference proportion of ${f(v.p0, 2)}${eqEn}, a significance level of ${s(a)} and ${fmt(pw * 100)}% power, a minimum of ${fmt(up(n))} participants is required.`,
        formula: R`<p><b>Exact binomial</b> — หา n น้อยที่สุดที่ทำให้</p>$$\sum_{x \in R}\binom{n}{x}p_1^x(1-p_1)^{n-x} \ge 1-\beta,\quad \sum_{x \in R}\binom{n}{x}p_0^x(1-p_0)^{n-x} \le \alpha$$<p><b>Cohen's h</b></p>$$h = 2\arcsin\sqrt{p_1} - 2\arcsin\sqrt{p_0},\qquad n = \left(\frac{Z_{1-\alpha} + Z_{1-\beta}}{h}\right)^2$$` +
          (alt === "equivalence" ? R`<p>TOST: ทดสอบทางเดียว 2 ครั้งเทียบกับ \(p_0 - \delta\) และ \(p_0 + \delta\) ที่ระดับ α แต่ละด้าน</p>` : ""),
        refs: ["Chow SC, Shao J, Wang H, Lokhnygina Y. Sample Size Calculations in Clinical Research. 3rd ed. CRC Press; 2017.", COHEN,
          "Millard SP. EnvStats: An R Package for Environmental Statistics. Springer; 2013 (propTestN, exact method)."]
      };
    }
  };

  // ===========================================================================
  // 7. TWO PROPORTIONS TEST
  // ===========================================================================
  C.two_prop_test = {
    title: "เปรียบเทียบสัดส่วน 2 กลุ่มอิสระ",
    subtitle: "ทดสอบความแตกต่าง (Fleiss with continuity correction / Cohen's h) หรือความสมมูล (Farrington–Manning TOST)",
    fields: [
      range("p1", "สัดส่วนในกลุ่มทดลอง (p₁)", 0.01, 0.99, 0.60, 0.01),
      range("p2", "สัดส่วนในกลุ่มควบคุม (p₂)", 0.01, 0.99, 0.40, 0.01),
      ALT(true),
      when(v => v.alt === "equivalence", range("margin", "ขอบเขตความสมมูล (±δ)", 0.01, 0.5, 0.10, 0.01)),
      num("r", "อัตราส่วนจำนวน (r = n₂ / n₁)", 1, 0.25, 10, 0.25),
      ALPHA, POWER
    ],
    compute(v) {
      const a = +v.alpha, pw = +v.power, alt = v.alt, rr = v.r, eq = alt === "equivalence";
      if (eq) need(Math.abs(v.p1 - v.p2) < v.margin, "สำหรับการทดสอบความสมมูล |p₁ − p₂| ต้องน้อยกว่า δ");
      else {
        need(v.p1 !== v.p2, "p₁ ต้องไม่เท่ากับ p₂ (ถ้าต้องการแสดงว่าไม่ต่างกัน ให้เลือก 'สมมูล / TOST')");
        need(!(alt === "greater" && v.p1 <= v.p2), "สมมติฐาน 'มากกว่า' ต้องมี p₁ > p₂");
        need(!(alt === "less" && v.p1 >= v.p2), "สมมติฐาน 'น้อยกว่า' ต้องมี p₁ < p₂");
      }
      need(rr > 0, "อัตราส่วน r ต้องมากกว่า 0");
      const r = SS.twoPropTest(v.p1, v.p2, a, pw, rr, alt, v.margin);
      const m1 = eq ? "Farrington–Manning score (RMLE) TOST" : "Normal approximation with continuity correction (Fleiss)";
      const m2 = eq ? "Unpooled normal approximation TOST" : "Cohen's h arcsine approximation";
      const n1 = up(r.nPrimary), n2 = up(rr * r.nPrimary);
      const eqTh = eq ? ` ภายใต้ขอบเขตความสมมูล ±${pct(v.margin)}` : "", eqEn = eq ? ` with an equivalence margin of ±${pct(v.margin)}` : "";
      const rows = [[m1, fmt(n1), fmt(n2)], [m2, fmt(up(r.nSecondary)), fmt(up(rr * r.nSecondary))]];
      if (!eq) rows.push(["Normal approximation without continuity correction", fmt(up(r.nNoCC)), fmt(up(rr * r.nNoCC))]);
      return {
        method: m1, groups: [G("กลุ่ม 1 (n₁)", r.nPrimary, "group 1"), G("กลุ่ม 2 (n₂)", rr * r.nPrimary, "group 2")],
        params: [["p1", s(v.p1)], ["p2", s(v.p2)], ["Alternative", altEn(alt)], ["Equivalence margin", eq ? s(v.margin) : "-"], ["Allocation r", s(rr)],
          ["Alpha", eq ? `${s(a)} (one-sided, each test)` : s(a)], ["Power", pct(pw)]],
        compare: { head: ["Method", "n1", "n2"], rows },
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการเปรียบเทียบสัดส่วนระหว่าง 2 กลุ่มอิสระแบบ${altTh(alt)} ด้วยวิธี ${m1} โดยคาดว่าสัดส่วนในกลุ่มที่ 1 เท่ากับ ${f(v.p1, 2)} และกลุ่มที่ 2 เท่ากับ ${f(v.p2, 2)}${eqTh} อัตราส่วนกลุ่มตัวอย่าง 1:${s(rr)} กำหนดระดับนัยสำคัญ α = ${s(a)} และอำนาจการทดสอบร้อยละ ${fmt(pw * 100)} ต้องใช้กลุ่มตัวอย่างอย่างน้อยกลุ่มที่ 1 จำนวน ${fmt(n1)} คน และกลุ่มที่ 2 จำนวน ${fmt(n2)} คน รวม ${fmt(n1 + n2)} คน`,
        textEn: `The sample size was calculated for a ${altEn(alt)} comparison of two independent proportions using the ${m1}. Assuming proportions of ${f(v.p1, 2)} in group 1 and ${f(v.p2, 2)} in group 2${eqEn}, an allocation ratio of 1:${s(rr)}, a significance level of ${s(a)} and ${fmt(pw * 100)}% power, ${fmt(n1)} participants in group 1 and ${fmt(n2)} in group 2 (total ${fmt(n1 + n2)}) are required.`,
        formula: eq
          ? R`<p><b>Farrington–Manning</b> (restricted MLE \(\tilde p_1, \tilde p_2\) ภายใต้ \(H_0: p_1 - p_2 = \pm\delta\))</p>$$n_1 = \max_{\pm}\frac{\left(Z_{1-\alpha}\sqrt{\tilde p_1\tilde q_1 + \tilde p_2\tilde q_2/r} + Z_{1-\beta}\sqrt{p_1q_1 + p_2q_2/r}\right)^2}{(\delta \mp (p_1-p_2))^2}$$<p>เมื่อ \(p_1 = p_2\) ใช้ \(Z_{1-\beta/2}\) แทน \(Z_{1-\beta}\)</p>`
          : R`<p><b>Fleiss (1981) with continuity correction</b></p>$$n' = \frac{\left(Z_{1-\alpha/2}\sqrt{(1+\tfrac1r)\bar p\bar q} + Z_{1-\beta}\sqrt{p_1q_1 + p_2q_2/r}\right)^2}{\Delta^2},\quad n_1 = \frac{n'}{4}\left(1 + \sqrt{1 + \frac{2(r+1)}{n' r\Delta}}\right)^2$$<p><b>Cohen's h</b></p>$$n_1 = \left(\frac{Z_{1-\alpha/2} + Z_{1-\beta}}{h}\right)^2\left(1 + \frac1r\right)$$`,
        refs: ["Fleiss JL, Levin B, Paik MC. Statistical Methods for Rates and Proportions. 3rd ed. Wiley; 2003.",
          "Farrington CP, Manning G. Test statistics and sample size formulae for comparative binomial trials with null hypothesis of non-zero risk difference or non-unity relative risk. Stat Med. 1990;9:1447-54.", COHEN]
      };
    }
  };

  // ===========================================================================
  // 8. CHI-SQUARE
  // ===========================================================================
  C.chisq = {
    title: "Chi-square test (ตารางไขว้)",
    subtitle: "ทดสอบความสัมพันธ์ในตาราง R × C ด้วยขนาดอิทธิพล Cohen's w",
    fields: [
      { t: "radio", id: "mode", label: "กำหนดขนาดอิทธิพลจาก", v: "prop", stack: true, opts: [["สัดส่วน 2 กลุ่ม (ตาราง 2×2)", "prop"], ["ระบุ Cohen's w เอง (ตารางขนาดใดก็ได้)", "manual"]] },
      when(v => v.mode === "prop", num("p1", "สัดส่วนผลลัพธ์ในกลุ่มทดลอง (p₁)", 0.6, 0.01, 0.99, 0.01),
        num("p0", "สัดส่วนผลลัพธ์ในกลุ่มควบคุม (p₀)", 0.4, 0.01, 0.99, 0.01), num("r", "อัตราส่วนจำนวน (r = n₂ / n₁)", 1, 0.25, 10, 0.25)),
      when(v => v.mode === "manual", num("w", "Cohen's w", 0.3, 0.01, 2, 0.01), hint("เกณฑ์ Cohen: w = 0.10 เล็ก, 0.30 กลาง, 0.50 ใหญ่"),
        num("rows", "จำนวนแถว (R)", 3, 2, 10, 1), num("cols", "จำนวนหลัก (C)", 2, 2, 10, 1)),
      ALPHA, POWER
    ],
    compute(v) {
      const a = +v.alpha, pw = +v.power, prop = v.mode === "prop";
      let w, df, rr;
      if (prop) { need(v.p1 !== v.p0, "p₁ ต้องไม่เท่ากับ p₀"); need(v.r > 0, "อัตราส่วน r ต้องมากกว่า 0"); w = SS.wFrom2x2(v.p1, v.p0, v.r); df = 1; rr = v.r; }
      else { need(v.w > 0, "Cohen's w ต้องมากกว่า 0"); w = v.w; df = (v.rows - 1) * (v.cols - 1); }
      const N = up(SS.chisq(w, df, a, pw).n);
      const g = prop ? [G("กลุ่ม 1 (n₁)", N / (1 + rr), "group 1"), G("กลุ่ม 2 (n₂)", N * rr / (1 + rr), "group 2")] : [G("ทั้งหมด", N)];
      const tot = g.reduce((p, x) => p + up(x.n), 0);
      const tbl = prop ? "2 × 2" : `${v.rows} × ${v.cols}`;
      const dTh = prop ? ` โดยคาดว่าสัดส่วนผลลัพธ์ในกลุ่มทดลองเท่ากับ ${f(v.p1, 2)} และกลุ่มควบคุมเท่ากับ ${f(v.p0, 2)}` : "";
      const dEn = prop ? ` assuming outcome proportions of ${f(v.p1, 2)} and ${f(v.p0, 2)}` : "";
      return {
        method: "Chi-square test", groups: g,
        params: [["Table", tbl], ["df", String(df)], ["Cohen's w", fmt(w, 4)], ["Alpha", s(a)], ["Power", pct(pw)]],
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการทดสอบไคสแควร์ (chi-square test) ในตารางไขว้ขนาด ${tbl} (df = ${df})${dTh} คิดเป็นขนาดอิทธิพล Cohen's w = ${f(w, 3)} กำหนดระดับนัยสำคัญ α = ${s(a)} และอำนาจการทดสอบร้อยละ ${fmt(pw * 100)} ต้องใช้กลุ่มตัวอย่างรวมอย่างน้อย ${fmt(tot)} คน`,
        textEn: `The sample size was calculated for a chi-square test of independence in a ${tbl} table (df = ${df})${dEn}, corresponding to Cohen's w = ${f(w, 3)}. With a significance level of ${s(a)} and ${fmt(pw * 100)}% power, a total of at least ${fmt(tot)} participants is required.`,
        formula: R`$$w = \sqrt{\sum_{i=1}^{m}\frac{(P_{1i} - P_{0i})^2}{P_{0i}}},\qquad df = (R-1)(C-1),\qquad \lambda = N w^2$$<p>หา N ที่ทำให้ \(P(\chi^2_{df,\lambda} > \chi^2_{1-\alpha,df}) = 1-\beta\)</p>`,
        refs: [COHEN, PWR]
      };
    }
  };

  // ===========================================================================
  // 9. CORRELATION TEST
  // ===========================================================================
  C.cor_test = {
    title: "ทดสอบสหสัมพันธ์ (H₀: ρ = 0)",
    subtitle: "ขนาดตัวอย่างเพื่อตรวจพบความสัมพันธ์เชิงเส้น (Pearson) ที่มีนัยสำคัญ",
    fields: [num("r", "ค่าสหสัมพันธ์ที่คาดว่าจะพบ (r)", 0.3, -0.99, 0.99, 0.05), hint("เกณฑ์ Cohen: r = 0.1 เล็ก, 0.3 กลาง, 0.5 ใหญ่"), ALT(), ALPHA, POWER],
    compute(v) {
      const a = +v.alpha, pw = +v.power;
      need(v.r !== 0 && Math.abs(v.r) < 1, "r ต้องไม่เท่ากับ 0 และอยู่ระหว่าง −1 ถึง 1");
      need(!(v.alt === "greater" && v.r < 0) && !(v.alt === "less" && v.r > 0), "ทิศทางของ r ไม่สอดคล้องกับสมมติฐานทางเลือก");
      const n = SS.corTest(v.r, a, pw, v.alt).n;
      return {
        method: "Pearson correlation test", groups: [G("ทั้งหมด", n)],
        params: [["Expected r", s(v.r)], ["Alternative", altEn(v.alt)], ["Alpha", s(a)], ["Power", pct(pw)]],
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการทดสอบค่าสัมประสิทธิ์สหสัมพันธ์แบบ${altTh(v.alt)} โดยคาดว่าค่าสหสัมพันธ์เท่ากับ ${f(v.r, 2)} กำหนดระดับนัยสำคัญ α = ${s(a)} และอำนาจการทดสอบร้อยละ ${fmt(pw * 100)} ต้องใช้ขนาดตัวอย่างอย่างน้อย ${fmt(up(n))} คน`,
        textEn: `To detect a correlation coefficient of ${f(v.r, 2)} (${altEn(v.alt)} test) with a significance level of ${s(a)} and ${fmt(pw * 100)}% power, a minimum of ${fmt(up(n))} participants is required.`,
        formula: R`$$n \approx \left(\frac{Z_{1-\alpha/2} + Z_{1-\beta}}{\tfrac12\ln\frac{1+r}{1-r}}\right)^2 + 3$$`,
        refs: [COHEN, "Hulley SB, et al. Designing Clinical Research. 4th ed. Lippincott Williams & Wilkins; 2013."]
      };
    }
  };

  // ===========================================================================
  // 10. CORRELATION PRECISION
  // ===========================================================================
  C.cor_prec = {
    title: "ประมาณค่าสหสัมพันธ์ (Precision)",
    subtitle: "Pearson, Spearman หรือ Kendall — ขนาดตัวอย่างเพื่อให้ช่วงเชื่อมั่นของสหสัมพันธ์แคบตามต้องการ",
    fields: [
      { t: "select", id: "method", label: "ชนิดสหสัมพันธ์", v: "pearson", opts: [["Pearson", "pearson"], ["Spearman", "spearman"], ["Kendall", "kendall"]] },
      num("r", "ค่าสหสัมพันธ์ที่คาดว่าจะพบ", 0.5, -0.99, 0.99, 0.05), num("w", "ความกว้างช่วงเชื่อมั่นทั้งหมด", 0.2, 0.01, 1.9, 0.01), CONF
    ],
    compute(v) {
      const conf = +v.conf;
      need(Math.abs(v.r) < 1, "r ต้องอยู่ระหว่าง −1 ถึง 1");
      const r = SS.corPrecision(v.r, v.w, conf, v.method), n = up(r.n);
      const M = v.method[0].toUpperCase() + v.method.slice(1);
      return {
        method: `${M} correlation — Fisher z CI`, groups: [G("ทั้งหมด", r.n)],
        params: [["Correlation", M], ["Expected r", s(v.r)], ["Target CI width", s(v.w)], ["Confidence level", pct(conf)], ["Expected CI", `[${f(r.lwr, 3)}, ${f(r.upr, 3)}]`]],
        textTh: `การคำนวณขนาดตัวอย่างเพื่อประมาณค่าสัมประสิทธิ์สหสัมพันธ์แบบ ${M} โดยคาดว่าค่าสหสัมพันธ์เท่ากับ ${f(v.r, 2)} และต้องการความกว้างช่วงเชื่อมั่นร้อยละ ${fmt(conf * 100)} ไม่เกิน ${f(v.w, 2)} ต้องใช้ขนาดตัวอย่างอย่างน้อย ${fmt(n)} คน (ช่วงเชื่อมั่นที่คาดว่าจะได้ ${f(r.lwr, 3)}–${f(r.upr, 3)})`,
        textEn: `To estimate a ${M} correlation coefficient of ${f(v.r, 2)} with a ${fmt(conf * 100)}% confidence interval width of ${f(v.w, 2)}, a minimum of ${fmt(n)} participants is required (expected CI ${f(r.lwr, 3)} to ${f(r.upr, 3)}).`,
        formula: R`$$z = \operatorname{arctanh}(r),\quad \text{CI} = \tanh\left(z \pm Z_{1-\alpha/2}\,SE_z\right)$$$$SE_{\text{Pearson}} = \frac{1}{\sqrt{n-3}},\quad SE_{\text{Spearman}} = \sqrt{\frac{1 + r^2/2}{n-3}},\quad SE_{\text{Kendall}} = \sqrt{\frac{0.437}{n-4}}$$`,
        curve: { fun: r.widthFun, n: r.n, min: 6, target: v.w, xlab: "ขนาดตัวอย่าง (n)" },
        refs: ["Bonett DG, Wright TA. Sample size requirements for estimating Pearson, Kendall and Spearman correlations. Psychometrika. 2000;65:23-8.", PRESIZE]
      };
    }
  };

  // ===========================================================================
  // 11. ICC
  // ===========================================================================
  C.icc = {
    title: "Intraclass correlation (ICC)",
    subtitle: "ความเที่ยงระหว่างผู้ประเมิน / test–retest — เลือกได้ทั้งแบบความแม่นยำ (Bonett, 2002) และแบบทดสอบสมมติฐาน (Walter et al., 1998)",
    fields: [
      { t: "select", id: "approach", label: "แนวทางการคำนวณ", v: "prec", opts: [["ความแม่นยำ — ความกว้างช่วงเชื่อมั่น", "prec"], ["ทดสอบสมมติฐาน — H₀: ICC = ρ₀", "hyp"]] },
      num("k", "จำนวนผู้ประเมิน / จำนวนครั้งที่วัด (k)", 2, 2, 20, 1),
      when(v => v.approach === "prec", num("rho", "ค่า ICC ที่คาดว่าจะพบ (ρ)", 0.8, 0.01, 0.99, 0.01), num("w", "ความกว้างช่วงเชื่อมั่นทั้งหมด", 0.2, 0.01, 1, 0.01),
        hint("เช่น ρ = 0.80 และ width = 0.20 → ต้องการ CI ประมาณ 0.70–0.90"), CONF),
      when(v => v.approach === "hyp", num("rho0", "ICC ต่ำสุดที่ยอมรับได้ภายใต้ H₀ (ρ₀)", 0.6, 0, 0.98, 0.05), num("rho1", "ICC ที่คาดว่าจะพบ (ρ₁)", 0.8, 0.01, 0.99, 0.01),
        { t: "select", id: "sided", label: "ชนิดการทดสอบ", v: "1", opts: [["ทางเดียว (แนะนำ)", "1"], ["สองทาง", "2"]] }, ALPHA, POWER)
    ],
    compute(v) {
      const k = v.k;
      need(k >= 2, "k ต้องมีค่าอย่างน้อย 2");
      if (v.approach === "prec") {
        const conf = +v.conf, r = SS.iccPrecision(v.rho, k, v.w, conf), n = up(r.n);
        return {
          method: "Bonett (2002) precision approach", groups: [G("ผู้ถูกประเมิน", r.n)],
          params: [["Expected ICC", s(v.rho)], ["Raters / occasions (k)", String(k)], ["Target CI width", s(v.w)], ["Confidence level", pct(conf)]],
          textTh: `การคำนวณขนาดตัวอย่างสำหรับการประมาณค่าสัมประสิทธิ์สหสัมพันธ์ภายในชั้น (ICC) ใช้วิธีของ Bonett (2002) โดยคาดว่าค่า ICC เท่ากับ ${f(v.rho, 2)} จำนวนผู้ประเมิน/การวัดซ้ำ k = ${k} และต้องการความกว้างช่วงเชื่อมั่นร้อยละ ${fmt(conf * 100)} ไม่เกิน ${f(v.w, 2)} (ประมาณ ${f(r.lwr, 2)}–${f(r.upr, 2)}) ต้องใช้ผู้ถูกประเมินอย่างน้อย ${fmt(n)} ราย`,
          textEn: `Using Bonett's (2002) approach for the precision of the intraclass correlation coefficient, with an expected ICC of ${f(v.rho, 2)}, k = ${k} raters/occasions and a desired ${fmt(conf * 100)}% confidence interval width of ${f(v.w, 2)}, a minimum of ${fmt(n)} subjects is required.`,
          formula: R`$$n = 1 + \frac{8\,Z_{1-\alpha/2}^2\,(1-\rho)^2\,\left(1+(k-1)\rho\right)^2}{k(k-1)\,w^2}$$`,
          curve: { fun: r.widthFun, n: r.n, min: 3, target: v.w, xlab: "จำนวนผู้ถูกประเมิน (n)" },
          refs: ["Bonett DG. Sample size requirements for estimating intraclass correlations with desired precision. Stat Med. 2002;21:1331-5.",
            "Koo TK, Li MY. A guideline of selecting and reporting intraclass correlation coefficients for reliability research. J Chiropr Med. 2016;15:155-63."]
        };
      }
      need(v.rho1 > v.rho0, "ρ₁ ต้องมากกว่า ρ₀");
      const a = +v.alpha, pw = +v.power, sd = +v.sided, r = SS.iccTest(v.rho0, v.rho1, k, a, pw, sd), n = up(r.n);
      return {
        method: "Walter, Eliasziw & Donner (1998)", groups: [G("ผู้ถูกประเมิน", r.n)],
        params: [["ICC under H0 (rho0)", s(v.rho0)], ["Expected ICC (rho1)", s(v.rho1)], ["k", String(k)], ["Alpha", `${s(a)} ${sd === 1 ? "(one-sided)" : "(two-sided)"}`], ["Power", pct(pw)]],
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการทดสอบค่าสัมประสิทธิ์สหสัมพันธ์ภายในชั้น (ICC) ใช้วิธีของ Walter, Eliasziw และ Donner (1998) เพื่อทดสอบ H₀: ICC = ${f(v.rho0, 2)} เทียบกับ H₁: ICC = ${f(v.rho1, 2)} จำนวนผู้ประเมิน/การวัดซ้ำ k = ${k} ระดับนัยสำคัญ α = ${s(a)} (${sd === 1 ? "ทางเดียว" : "สองทาง"}) และอำนาจการทดสอบร้อยละ ${fmt(pw * 100)} ต้องใช้ผู้ถูกประเมินอย่างน้อย ${fmt(n)} ราย`,
        textEn: `Using the method of Walter, Eliasziw and Donner (1998), testing H0: ICC = ${f(v.rho0, 2)} against H1: ICC = ${f(v.rho1, 2)} with k = ${k} raters/occasions, a ${sd === 1 ? "one-sided" : "two-sided"} significance level of ${s(a)} and ${fmt(pw * 100)}% power, a minimum of ${fmt(n)} subjects is required.`,
        formula: R`$$C_0 = \frac{1 + k\theta_0}{1 + k\theta_1},\quad \theta = \frac{\rho}{1-\rho}$$$$n = 1 + \frac{2\,(Z_{\alpha} + Z_{\beta})^2\,k}{(\ln C_0)^2\,(k-1)}$$`,
        refs: ["Walter SD, Eliasziw M, Donner A. Sample size and optimal designs for reliability studies. Stat Med. 1998;17:101-10.",
          "Koo TK, Li MY. A guideline of selecting and reporting intraclass correlation coefficients for reliability research. J Chiropr Med. 2016;15:155-63."]
      };
    }
  };

  // ===========================================================================
  // 12. CRONBACH
  // ===========================================================================
  C.cronbach = {
    title: "Cronbach's alpha (Internal consistency)",
    subtitle: "ขนาดตัวอย่างเพื่อประมาณความเชื่อมั่นของแบบสอบถาม ให้ได้ช่วงเชื่อมั่นตามต้องการ (Bonett & Wright, 2015)",
    fields: [num("calpha", "ค่า Cronbach's alpha ที่คาดว่าจะพบ", 0.8, 0.01, 0.99, 0.01), num("k", "จำนวนข้อคำถาม (k)", 10, 2, 500, 1),
      num("w", "ความกว้างช่วงเชื่อมั่นทั้งหมด", 0.1, 0.005, 1, 0.01), CONF],
    compute(v) {
      const conf = +v.conf;
      need(v.k >= 2, "จำนวนข้อต้องมีอย่างน้อย 2");
      const r = SS.cronbach(v.calpha, v.k, v.w, conf), n = up(r.n);
      return {
        method: "Bonett & Wright (2015)", groups: [G("ทั้งหมด", r.n)],
        params: [["Expected alpha", s(v.calpha)], ["Items (k)", String(v.k)], ["Target CI width", s(v.w)], ["Confidence level", pct(conf)], ["Expected CI", `[${f(r.lwr, 3)}, ${f(r.upr, 3)}]`]],
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการประมาณค่าสัมประสิทธิ์แอลฟาของครอนบาค ใช้วิธีของ Bonett และ Wright (2015) โดยคาดว่าค่าแอลฟาเท่ากับ ${f(v.calpha, 2)} จากแบบสอบถาม ${v.k} ข้อ และต้องการความกว้างช่วงเชื่อมั่นร้อยละ ${fmt(conf * 100)} ไม่เกิน ${f(v.w, 2)} ต้องใช้ขนาดตัวอย่างอย่างน้อย ${fmt(n)} คน (ช่วงเชื่อมั่นที่คาดว่าจะได้ ${f(r.lwr, 3)}–${f(r.upr, 3)})`,
        textEn: `Following Bonett and Wright (2015), to estimate a Cronbach's alpha of ${f(v.calpha, 2)} for a ${v.k}-item scale with a ${fmt(conf * 100)}% confidence interval width of ${f(v.w, 2)}, a minimum of ${fmt(n)} participants is required (expected CI ${f(r.lwr, 3)} to ${f(r.upr, 3)}).`,
        formula: R`$$\text{CI} = 1 - \exp\left[\ln(1-\hat\alpha) \pm Z_{1-\alpha_0/2}\sqrt{\frac{2k}{(k-1)(n-2)}}\right]$$`,
        curve: { fun: r.widthFun, n: r.n, min: 4, target: v.w, xlab: "ขนาดตัวอย่าง (n)" },
        refs: ["Bonett DG, Wright TA. Cronbach's alpha reliability: interval estimation, hypothesis testing, and sample size planning. J Organ Behav. 2015;36:3-15."]
      };
    }
  };

  // ===========================================================================
  // 13. SENSITIVITY / SPECIFICITY
  // ===========================================================================
  C.sens_spec = {
    title: "Sensitivity / Specificity",
    subtitle: "ขนาดตัวอย่างสำหรับการศึกษาความแม่นยำของการทดสอบวินิจฉัย (Buderer, 1996) โดยคำนึงถึงความชุกของโรค",
    fields: [
      { t: "radio", id: "metric", label: "ตัวชี้วัดหลัก", v: "sens", opts: [["Sensitivity", "sens"], ["Specificity", "spec"]] },
      num("value", "ค่าที่คาดว่าจะพบ", 0.85, 0.01, 0.99, 0.01), num("prev", "ความชุกของโรคในกลุ่มที่ศึกษา (Prevalence)", 0.2, 0.01, 0.99, 0.01),
      num("d", "ความคลาดเคลื่อนที่ยอมรับได้ (±d)", 0.05, 0.005, 0.3, 0.005),
      { t: "select", id: "method", label: "วิธีสร้างช่วงเชื่อมั่น", opts: PROP_METHODS, v: "wilson" }, CONF,
      hint("ถ้าต้องการให้ได้ทั้ง sensitivity และ specificity ให้คำนวณทั้งสองค่า แล้วใช้ค่า N รวมที่มากกว่า")
    ],
    compute(v) {
      const conf = +v.conf, w = 2 * v.d;
      need(v.prev > 0 && v.prev < 1, "ความชุกต้องอยู่ระหว่าง 0 ถึง 1");
      const r = SS.sensSpec(v.metric, v.value, v.prev, w, conf, v.method);
      const sens = v.metric === "sens", M = sens ? "Sensitivity" : "Specificity", gth = sens ? "ผู้ที่เป็นโรค" : "ผู้ที่ไม่เป็นโรค", gen = sens ? "diseased" : "non-diseased";
      const N = up(r.n);
      return {
        method: `${M} — ${propLabel(v.method)} CI`, groups: [G("ทั้งหมด", r.n)],
        extraBox: [`ต้องมี${gth}อย่างน้อย`, fmt(r.nSub), `= ${fmt(N)} × ${sens ? "prevalence" : "(1 − prevalence)"}`],
        params: [["Metric", M], ["Expected value", s(v.value)], ["Prevalence", s(v.prev)], ["Margin (±d)", s(v.d)], ["CI method", propLabel(v.method)], ["Confidence level", pct(conf)], ["Required in subgroup", fmt(r.nSub)]],
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการศึกษาความแม่นยำของการทดสอบวินิจฉัยตามแนวทางของ Buderer (1996) โดยคาดว่าค่า ${M} เท่ากับ ${f(v.value, 2)} ความชุกของโรคในกลุ่มที่ศึกษาเท่ากับ ${f(v.prev, 2)} และต้องการความคลาดเคลื่อน ±${f(v.d, 2)} ที่ระดับความเชื่อมั่นร้อยละ ${fmt(conf * 100)} (ช่วงเชื่อมั่นแบบ ${propLabel(v.method)}) ต้องมี${gth}อย่างน้อย ${fmt(r.nSub)} คน คิดเป็นขนาดตัวอย่างรวมอย่างน้อย ${fmt(N)} คน`,
        textEn: `Following Buderer (1996), to estimate an expected ${M.toLowerCase()} of ${f(v.value, 2)} within ±${f(v.d, 2)} at a ${fmt(conf * 100)}% confidence level (${propLabel(v.method)} interval), at least ${fmt(r.nSub)} ${gen} participants are needed. Given an expected prevalence of ${f(v.prev, 2)}, a total of at least ${fmt(N)} participants is required.`,
        formula: R`$$n_{\text{sub}} = \frac{Z_{1-\alpha/2}^2\,\widehat{Se}(1-\widehat{Se})}{d^2}\;\text{(Wald)}$$$$N_{\text{Se}} = \frac{n_{\text{sub}}}{\text{prev}},\qquad N_{\text{Sp}} = \frac{n_{\text{sub}}}{1-\text{prev}}$$<p>ถ้าเลือกวิธีอื่น (Wilson, Exact, Agresti–Coull) จะแก้หา \(n_{\text{sub}}\) เชิงตัวเลขให้ช่วงเชื่อมั่นกว้าง 2d</p>`,
        curve: { fun: r.widthFun, n: r.n, min: 10, target: w, xlab: "ขนาดตัวอย่างรวม (N)" },
        refs: ["Buderer NM. Statistical methodology: I. Incorporating the prevalence of disease into the sample size calculation for sensitivity and specificity. Acad Emerg Med. 1996;3:895-900.",
          "Hajian-Tilaki K. Sample size estimation in diagnostic test studies of biomedical informatics. J Biomed Inform. 2014;48:193-204."]
      };
    }
  };

  // ===========================================================================
  // 14. AUC
  // ===========================================================================
  C.auc = {
    title: "พื้นที่ใต้โค้ง ROC (AUC)",
    subtitle: "ขนาดตัวอย่างเพื่อประมาณค่า AUC ให้ได้ช่วงเชื่อมั่นตามต้องการ (Hanley & McNeil, 1982)",
    fields: [num("auc", "ค่า AUC ที่คาดว่าจะพบ", 0.8, 0.51, 0.99, 0.01), num("prev", "ความชุกของโรคในกลุ่มที่ศึกษา (Prevalence)", 0.3, 0.01, 0.99, 0.01),
      num("w", "ความกว้างช่วงเชื่อมั่นทั้งหมด", 0.1, 0.005, 1, 0.01), CONF],
    compute(v) {
      const conf = +v.conf;
      need(v.prev > 0 && v.prev < 1, "ความชุกต้องอยู่ระหว่าง 0 ถึง 1");
      const r = SS.aucCalc(v.auc, v.prev, v.w, conf), N = up(r.n), n1 = up(N * v.prev), n0 = N - n1;
      return {
        method: "Hanley & McNeil (1982)", groups: [G("ทั้งหมด", r.n)],
        extraBox: ["ป่วย / ไม่ป่วย (โดยประมาณ)", `${fmt(n1)} / ${fmt(n0)}`, "แบ่งตามความชุกที่กำหนด"],
        params: [["Expected AUC", s(v.auc)], ["Prevalence", s(v.prev)], ["Target CI width", s(v.w)], ["Confidence level", pct(conf)], ["Expected CI", `[${f(r.lwr, 3)}, ${f(r.upr, 3)}]`]],
        textTh: `การคำนวณขนาดตัวอย่างเพื่อประมาณค่าพื้นที่ใต้โค้ง ROC (AUC) ใช้ค่าความคลาดเคลื่อนมาตรฐานตามวิธีของ Hanley และ McNeil (1982) โดยคาดว่าค่า AUC เท่ากับ ${f(v.auc, 2)} ความชุกของโรคเท่ากับ ${f(v.prev, 2)} และต้องการความกว้างช่วงเชื่อมั่นร้อยละ ${fmt(conf * 100)} ไม่เกิน ${f(v.w, 2)} ต้องใช้ขนาดตัวอย่างรวมอย่างน้อย ${fmt(N)} คน (ผู้ป่วยประมาณ ${fmt(n1)} คน และผู้ไม่ป่วยประมาณ ${fmt(n0)} คน)`,
        textEn: `Using the standard error of Hanley and McNeil (1982), to estimate an expected AUC of ${f(v.auc, 2)} with a ${fmt(conf * 100)}% confidence interval width of ${f(v.w, 2)} and a disease prevalence of ${f(v.prev, 2)}, a total of at least ${fmt(N)} participants (approximately ${fmt(n1)} with and ${fmt(n0)} without the condition) is required.`,
        formula: R`$$Q_1 = \frac{A}{2-A},\quad Q_2 = \frac{2A^2}{1+A}$$$$SE(A) = \sqrt{\frac{A(1-A) + (n_1-1)(Q_1-A^2) + (n_0-1)(Q_2-A^2)}{n_1 n_0}},\quad n_1 = N\cdot\text{prev}$$`,
        curve: { fun: r.widthFun, n: r.n, min: Math.max(3 / v.prev, 3 / (1 - v.prev)), target: v.w, xlab: "ขนาดตัวอย่างรวม (N)" },
        refs: ["Hanley JA, McNeil BJ. The meaning and use of the area under a receiver operating characteristic (ROC) curve. Radiology. 1982;143:29-36.", PRESIZE]
      };
    }
  };

  // ===========================================================================
  // 15. LIKELIHOOD RATIO
  // ===========================================================================
  C.lr = {
    title: "Likelihood ratio (LR+ / LR−)",
    subtitle: "ขนาดตัวอย่างเพื่อประมาณ Likelihood ratio ให้ได้ช่วงเชื่อมั่นตามต้องการ (log method; Simel et al., 1991)",
    fields: [
      { t: "radio", id: "which", label: "ค่าที่ต้องการประมาณ", v: "pos", opts: [["LR+", "pos"], ["LR−", "neg"]] },
      num("sens", "Sensitivity ที่คาดไว้", 0.8, 0.01, 0.99, 0.01), num("spec", "Specificity ที่คาดไว้", 0.76, 0.01, 0.99, 0.01),
      num("prev", "ความชุกของโรคในกลุ่มที่ศึกษา", 0.5, 0.01, 0.99, 0.01), num("w", "ความกว้างช่วงเชื่อมั่นทั้งหมด (บนสเกล LR)", 1, 0.01, null, 0.1),
      hint("แนะนำให้กำหนดความกว้างประมาณ 30–50% ของค่า LR ที่คาดไว้"), CONF
    ],
    compute(v) {
      const conf = +v.conf, wh = v.which;
      need(v.prev > 0 && v.prev < 1, "ความชุกต้องอยู่ระหว่าง 0 ถึง 1");
      const r = SS.lrCalc(v.sens, v.spec, v.prev, v.w, conf, wh), N = up(r.n), L = wh === "pos" ? "LR+" : "LR−";
      return {
        method: "Log method (Simel et al., 1991)", groups: [G("ทั้งหมด", r.n)],
        extraBox: [`${L} ที่คาดไว้`, fmt(r.lr, 2), `CI ที่คาด [${f(r.lwr, 2)}, ${f(r.upr, 2)}]`],
        params: [["Ratio", L], ["Sensitivity", s(v.sens)], ["Specificity", s(v.spec)], ["Prevalence", s(v.prev)], ["Expected LR", fmt(r.lr, 3)],
          ["Target CI width", s(v.w)], ["Confidence level", pct(conf)], ["Expected CI", `[${f(r.lwr, 3)}, ${f(r.upr, 3)}]`]],
        note: v.w > r.lr ? "ความกว้างที่กำหนดมากกว่าค่า LR เอง ช่วงเชื่อมั่นที่ได้จะกว้างมากจนอาจไม่มีประโยชน์ทางคลินิก ลองกำหนดความกว้างประมาณ 30–50% ของค่า LR" : null,
        textTh: `การคำนวณขนาดตัวอย่างเพื่อประมาณค่า ${L} ใช้วิธี log transformation ของ Simel และคณะ (1991) โดยคาดว่า sensitivity เท่ากับ ${f(v.sens, 2)}, specificity เท่ากับ ${f(v.spec, 2)} (${L} = ${f(r.lr, 2)}) และความชุกของโรคเท่ากับ ${f(v.prev, 2)} ต้องการความกว้างช่วงเชื่อมั่นร้อยละ ${fmt(conf * 100)} ไม่เกิน ${f(v.w, 2)} ต้องใช้ขนาดตัวอย่างรวมอย่างน้อย ${fmt(N)} คน (ช่วงเชื่อมั่นที่คาดว่าจะได้ ${f(r.lwr, 2)}–${f(r.upr, 2)})`,
        textEn: `Using the log method of Simel et al. (1991), with an expected sensitivity of ${f(v.sens, 2)} and specificity of ${f(v.spec, 2)} (${L} = ${f(r.lr, 2)}) and a prevalence of ${f(v.prev, 2)}, a total of at least ${fmt(N)} participants is required to obtain a ${fmt(conf * 100)}% confidence interval width of ${f(v.w, 2)} (expected CI ${f(r.lwr, 2)} to ${f(r.upr, 2)}).`,
        formula: R`$$LR^+ = \frac{Se}{1-Sp},\qquad SE(\ln LR^+) = \sqrt{\frac{1-Se}{Se\,n_1} + \frac{Sp}{(1-Sp)\,n_0}}$$$$LR^- = \frac{1-Se}{Sp},\qquad SE(\ln LR^-) = \sqrt{\frac{Se}{(1-Se)\,n_1} + \frac{1-Sp}{Sp\,n_0}}$$$$\text{CI} = \exp\left(\ln LR \pm Z_{1-\alpha/2}\,SE\right),\quad n_1 = N\cdot\text{prev},\; n_0 = N(1-\text{prev})$$`,
        curve: { fun: r.widthFun, n: r.n, min: 10, target: v.w, xlab: "ขนาดตัวอย่างรวม (N)" },
        refs: ["Simel DL, Samsa GP, Matchar DB. Likelihood ratios with confidence: sample size estimation for diagnostic test studies. J Clin Epidemiol. 1991;44:763-70.", PRESIZE]
      };
    }
  };

  // ===========================================================================
  // 16. ROC CURVE — test AUC vs 0.5 or compare two AUCs
  // ===========================================================================
  C.roc = {
    title: "ROC curve: ทดสอบ / เปรียบเทียบ AUC",
    subtitle: "ทดสอบว่า AUC ต่างจาก 0.5 (Obuchowski; pROC::power.roc.test) หรือเปรียบเทียบ AUC ของ 2 การทดสอบ (Hanley & McNeil, 1982/1983)",
    fields: [
      { t: "select", id: "mode", label: "ประเภทการทดสอบ", v: "one", opts: [["1 ROC curve (เทียบกับ AUC = 0.5)", "one"], ["2 ROC curves (เปรียบเทียบ 2 AUC)", "two"]] },
      when(v => v.mode === "one", num("auc1", "AUC ที่คาดว่าจะพบ", 0.80, 0.51, 0.99, 0.01)),
      when(v => v.mode === "two", num("auc_a", "AUC ของการทดสอบที่ 1", 0.85, 0.51, 0.99, 0.01), num("auc_b", "AUC ของการทดสอบที่ 2", 0.70, 0.51, 0.99, 0.01),
        { t: "radio", id: "paired", label: "รูปแบบข้อมูล", v: "yes", stack: true, opts: [["จับคู่ (ทั้งสองการทดสอบทำในผู้ป่วยกลุ่มเดียวกัน)", "yes"], ["อิสระ (คนละกลุ่มกัน)", "no"]] },
        when(v => v.paired === "yes", range("corr", "สหสัมพันธ์ (r) ระหว่าง 2 การทดสอบ", 0, 0.95, 0.5, 0.05),
          hint("ถ้าไม่ทราบ ค่าที่พบบ่อยอยู่ระหว่าง 0.3–0.6"))),
      num("kappa", "อัตราส่วน Controls / Cases (κ)", 1, 0.1, 10, 0.1),
      hint("Cases = กลุ่มที่เป็นโรค, Controls = กลุ่มที่ไม่เป็นโรค เช่น κ = 2 หมายถึงกลุ่มไม่เป็นโรคมากกว่า 2 เท่า"),
      { t: "select", id: "alt", label: "สมมติฐานทางเลือก (H₁)", v: "two.sided", opts: [["สองทาง (Two-sided)", "two.sided"], ["ทางเดียว (One-sided)", "one.sided"]] },
      ALPHA, POWER
    ],
    compute(v) {
      const a = +v.alpha, pw = +v.power, k = v.kappa, two = v.mode === "two", alt = v.alt;
      need(k > 0, "κ (Controls / Cases) ต้องมากกว่า 0");
      let r, fun;
      if (!two) {
        need(v.auc1 > 0.5 && v.auc1 < 1, "AUC ต้องอยู่ระหว่าง 0.5 ถึง 1");
        r = SS.rocOne(v.auc1, a, pw, k, alt);
        fun = p => SS.rocOne(v.auc1, a, p, k, alt);
      } else {
        need(v.auc_a > 0.5 && v.auc_a < 1 && v.auc_b > 0.5 && v.auc_b < 1, "AUC ทั้งสองค่าต้องอยู่ระหว่าง 0.5 ถึง 1");
        need(v.auc_a !== v.auc_b, "AUC ทั้งสองค่าต้องไม่เท่ากัน");
        const pd = v.paired === "yes";
        r = SS.rocTwo(v.auc_a, v.auc_b, a, pw, k, alt, pd, v.corr);
        need(isFinite(r.nCases), "ไม่สามารถคำนวณได้ กรุณาตรวจสอบค่าพารามิเตอร์ (เช่น ผลต่าง AUC อาจน้อยเกินไป)");
        fun = p => SS.rocTwo(v.auc_a, v.auc_b, a, p, k, alt, pd, v.corr);
      }
      const nc = up(r.nCases), nk = up(r.nControls), tot = nc + nk;
      const altT = alt === "two.sided" ? "สองทาง (two-sided test)" : "ทางเดียว (one-sided test)", altE = alt === "two.sided" ? "two-sided" : "one-sided";
      const base = { groups: [G("Cases (กลุ่มเป็นโรค)", r.nCases, "cases"), G("Controls (กลุ่มไม่เป็นโรค)", r.nControls, "controls")],
        curve: { type: "power", fun, power: pw, tab: "กราฟ Power กับขนาดตัวอย่าง", title: "กราฟ Power กับขนาดตัวอย่าง" } };
      if (!two) return Object.assign(base, {
        method: "One ROC curve (Obuchowski; pROC)",
        params: [["Test", "One ROC curve vs AUC = 0.5"], ["Expected AUC", s(v.auc1)], ["Controls / Cases (κ)", s(k)], ["Alternative", altE], ["Alpha", s(a)], ["Power", pct(pw)],
          ["V0 (null variance)", fmt(r.v0, 4)], ["V(AUC)", fmt(r.va, 4)]],
        textTh: `การคำนวณขนาดตัวอย่างสำหรับประเมินความแม่นยำของการทดสอบวินิจฉัยด้วยกราฟ ROC (One ROC curve test) ใช้วิธีของ Obuchowski (สูตรเดียวกับฟังก์ชัน power.roc.test ในแพ็กเกจ pROC ของโปรแกรม R) โดยกำหนดค่าพื้นที่ใต้กราฟ ROC ที่คาดหวัง (Expected AUC) เท่ากับ ${f(v.auc1, 2)} เปรียบเทียบกับค่าสมมติฐานศูนย์ AUC = 0.50 ที่ระดับนัยสำคัญทางสถิติ (alpha) เท่ากับ ${f(a, 2)} กำลังการทดสอบ (power) ร้อยละ ${fmt(pw * 100)} แบบทดสอบ${altT} และอัตราส่วนกลุ่มควบคุมต่อกลุ่มศึกษา (Controls:Cases) เท่ากับ ${f(k, 1)}:1 ต้องใช้กลุ่มศึกษา (Cases) อย่างน้อย ${fmt(nc)} คน และกลุ่มควบคุม (Controls) ${fmt(nk)} คน รวมทั้งสิ้น ${fmt(tot)} คน`,
        textEn: `Sample size calculation for evaluating diagnostic performance using a single ROC curve was performed with the method of Obuchowski (as implemented in the power.roc.test function of the pROC package in R). Assuming an expected area under the ROC curve (AUC) of ${f(v.auc1, 2)} compared with the null hypothesis AUC of 0.50, a ${altE} significance level (alpha) of ${f(a, 2)}, a statistical power of ${fmt(pw * 100)}%, and a control-to-case allocation ratio of ${f(k, 1)}:1, a minimum of ${fmt(nc)} cases and ${fmt(nk)} controls (total N = ${fmt(tot)}) is required.`,
        formula: R`<p>\(H_0: \text{AUC} = 0.50\) vs \(H_1: \text{AUC} \neq 0.50\) — \(n_1\) = จำนวน Cases, \(n_0 = \kappa n_1\) = จำนวน Controls</p>$$n_1 = \frac{\left(Z_{\alpha}\sqrt{V_0} + Z_{\beta}\sqrt{V(\theta)}\right)^2}{(\theta - 0.5)^2}$$$$V_0 = 0.0792\left(1 + \frac{1}{\kappa}\right),\qquad V(\theta) = 0.0099\,e^{-A^2/2}\left[(5A^2 + 8) + \frac{A^2 + 8}{\kappa}\right],\quad A = 1.414\,\Phi^{-1}(\theta)$$<p>ใช้ \(Z_{1-\alpha/2}\) สำหรับการทดสอบสองทาง</p>`,
        refs: ["Obuchowski NA, McClish DK. Sample size determination for diagnostic accuracy studies involving binormal ROC curve indices. Stat Med. 1997;16:1529-42.",
          "Obuchowski NA, Lieber ML, Wians FH. ROC curves in clinical chemistry: uses, misuses, and possible solutions. Clin Chem. 2004;50:1118-25.",
          "Robin X, Turck N, Hainard A, et al. pROC: an open-source package for R and S+ to analyze and compare ROC curves. BMC Bioinformatics. 2011;12:77."]
      });
      const pd = v.paired === "yes", diff = Math.abs(v.auc_a - v.auc_b);
      const dTh = pd ? `ข้อมูลแบบจับคู่ (Paired design) โดยกำหนดค่าสหสัมพันธ์ระหว่างการทดสอบทั้งสอง (r) เท่ากับ ${f(v.corr, 2)}` : "ข้อมูลแบบอิสระต่อกัน (Unpaired / Independent design)";
      const dEn = pd ? `a paired design with an assumed correlation coefficient (r) of ${f(v.corr, 2)} between the two tests` : "an independent (unpaired) design";
      return Object.assign(base, {
        method: "Two ROC curves (Hanley & McNeil)",
        params: [["Test", "Two ROC curves"], ["AUC1", s(v.auc_a)], ["AUC2", s(v.auc_b)], ["Difference", fmt(diff, 3)], ["Design", pd ? `paired (r = ${f(v.corr, 2)})` : "unpaired"],
          ["Controls / Cases (κ)", s(k)], ["Alternative", altE], ["Alpha", s(a)], ["Power", pct(pw)]],
        textTh: `การคำนวณขนาดตัวอย่างสำหรับเปรียบเทียบความแม่นยำระหว่างการทดสอบวินิจฉัย 2 วิธีด้วยกราฟ ROC (Two ROC curves) คำนวณตามวิธีของ Hanley และ McNeil (1982, 1983) โดยกำหนดค่า AUC ของการทดสอบที่ 1 เท่ากับ ${f(v.auc_a, 2)} และ AUC ของการทดสอบที่ 2 เท่ากับ ${f(v.auc_b, 2)} (ผลต่าง = ${f(diff, 2)}) ลักษณะ${dTh} ที่ระดับนัยสำคัญทางสถิติ (alpha) เท่ากับ ${f(a, 2)} กำลังการทดสอบ (power) ร้อยละ ${fmt(pw * 100)} แบบทดสอบ${altT} และอัตราส่วนกลุ่มควบคุมต่อกลุ่มศึกษา (Controls:Cases) เท่ากับ ${f(k, 1)}:1 ต้องใช้กลุ่มศึกษา (Cases) อย่างน้อย ${fmt(nc)} คน และกลุ่มควบคุม (Controls) ${fmt(nk)} คน รวมทั้งสิ้น ${fmt(tot)} คน`,
        textEn: `Sample size calculation for comparing two ROC curves was based on the method of Hanley and McNeil (1982, 1983). Assuming AUC1 = ${f(v.auc_a, 2)} and AUC2 = ${f(v.auc_b, 2)} (absolute difference = ${f(diff, 2)}) under ${dEn}, with a ${altE} significance level (alpha) of ${f(a, 2)}, a statistical power of ${fmt(pw * 100)}%, and a control-to-case ratio of ${f(k, 1)}:1, a minimum of ${fmt(nc)} cases and ${fmt(nk)} controls (total N = ${fmt(tot)}) is required.`,
        note: pd ? null : "การออกแบบแบบอิสระ (คนละกลุ่มผู้ป่วย) ต้องใช้ขนาดตัวอย่างมากกว่าแบบจับคู่ ถ้าทำได้ การให้ผู้ป่วยกลุ่มเดียวกันได้รับทั้งสองการทดสอบจะประหยัดกว่า",
        formula: R`<p>\(H_0: \text{AUC}_1 = \text{AUC}_2\) vs \(H_1: \text{AUC}_1 \neq \text{AUC}_2\)</p>$$\text{Var}(\hat A_i) = \frac{A_i(1-A_i) + (n_1 - 1)(Q_{1i} - A_i^2) + (n_0 - 1)(Q_{2i} - A_i^2)}{n_1 n_0},\quad Q_{1i} = \frac{A_i}{2 - A_i},\; Q_{2i} = \frac{2A_i^2}{1 + A_i}$$$$\text{Paired: } \text{Var}(\hat A_1 - \hat A_2) = \text{Var}(\hat A_1) + \text{Var}(\hat A_2) - 2r\sqrt{\text{Var}(\hat A_1)\text{Var}(\hat A_2)}$$$$\text{Unpaired: } \text{Var}(\hat A_1) + \text{Var}(\hat A_2)$$<p>แก้สมการหา \(n_1\) (Cases) โดย \(n_0 = \kappa n_1\):</p>$$\frac{|A_1 - A_2|}{\sqrt{\text{Var}(\hat A_1 - \hat A_2)}} = Z_{\alpha} + Z_{\beta}$$`,
        refs: ["Hanley JA, McNeil BJ. The meaning and use of the area under a receiver operating characteristic (ROC) curve. Radiology. 1982;143:29-36.",
          "Hanley JA, McNeil BJ. A method of comparing the areas under receiver operating characteristic curves derived from the same cases. Radiology. 1983;148:839-43."]
      });
    }
  };

  const api = { CALCS: C, up, fmt, pct };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Calcs = api;
})(typeof window !== "undefined" ? window : globalThis);
