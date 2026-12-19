/* =============================================================================
 * หัวข้อ 3 — Survival analysis (log-rank test เปรียบเทียบ 2 กลุ่ม)
 * ========================================================================== */
(function (root) {
  "use strict";
  const T = (typeof module !== "undefined" && module.exports) ? require("./common.js") : root.Topics;
  const { S, up, fmt, pct, numS, pctn, fx, need, zAlpha, sidedTh, sidedEn, ratioS, num, select, hint, when, ALPHA, SIDED, POWER, CONF, findN, twoGroups, total, nTtest, curvePower, register } = T;
  const R = String.raw;

  // k = n กลุ่มทดลอง / n กลุ่มควบคุม
  const zz = v => (zAlpha(v.alpha, v.sided) + S.qnorm(v.power)) ** 2;
  const schoenfeld = v => { const p = v.ratio / (1 + v.ratio); return zz(v) / (p * (1 - p) * Math.log(v.hr) ** 2); };
  const freedman = v => zz(v) * (1 + v.ratio * v.hr) ** 2 / (v.ratio * (1 - v.hr) ** 2);
  // โอกาสเกิดเหตุการณ์ภายในการศึกษา: exponential, รับเข้าสม่ำเสมอนาน A แล้วติดตามต่ออีก F
  const eventProb = (l, A, F) => A <= 0 ? 1 - Math.exp(-l * F) : 1 - (Math.exp(-l * F) - Math.exp(-l * (A + F))) / (l * A);

  register("survival", {
    title: "Survival (Log-rank test)",
    subtitle: "เปรียบเทียบระยะเวลาจนเกิดเหตุการณ์ระหว่าง 2 กลุ่ม หาทั้งจำนวนเหตุการณ์และจำนวนผู้เข้าร่วมที่ต้องใช้",
    fields: [
      num("hr", "Hazard ratio (กลุ่มทดลอง ÷ กลุ่มควบคุม)", 0.65, 0.01, 50, 0.05),
      select("mode", "ข้อมูลที่มีเกี่ยวกับการเกิดเหตุการณ์", [["Median survival ของกลุ่มควบคุม", "med"], ["อัตรารอดชีพ ณ เวลาหนึ่งของกลุ่มควบคุม", "st"], ["สัดส่วนผู้เกิดเหตุการณ์รวมทั้งการศึกษา", "pe"]]),
      when(v => v.mode === "med", num("med", "Median survival กลุ่มควบคุม (เดือน)", 12, 0.001, 10000, 1)),
      when(v => v.mode === "st", num("s0", "อัตรารอดชีพของกลุ่มควบคุม (0–1)", 0.6, 0.001, 0.999, 0.01), num("t0", "ณ เดือนที่", 24, 0.001, 10000, 1)),
      when(v => v.mode === "pe", num("pe", "สัดส่วนผู้เกิดเหตุการณ์รวมสองกลุ่ม (0–1)", 0.5, 0.001, 1, 0.05)),
      when(v => v.mode !== "pe", num("A", "ระยะเวลารับผู้เข้าร่วม (เดือน)", 24, 0, 1000, 1), num("F", "ติดตามต่อหลังรับคนสุดท้าย (เดือน)", 12, 0.001, 1000, 1)),
      num("ratio", "อัตราส่วน n กลุ่มทดลอง ต่อ กลุ่มควบคุม", 1, 0.1, 10, 0.5),
      select("method", "สูตรจำนวนเหตุการณ์", [["Schoenfeld", "sch"], ["Freedman", "fre"]]), ALPHA, SIDED, POWER
    ],
    size(v) {
      need(Math.abs(v.hr - 1) > 1e-9, "Hazard ratio ต้องไม่เท่ากับ 1");
      let p0 = v.pe, p1 = v.pe;
      if (v.mode !== "pe") { const l0 = v.mode === "med" ? Math.log(2) / v.med : -Math.log(v.s0) / v.t0; p0 = eventProb(l0, v.A, v.F); p1 = eventProb(l0 * v.hr, v.A, v.F); }
      const pbar = (p0 + v.ratio * p1) / (1 + v.ratio), ev = { sch: schoenfeld(v), fre: freedman(v) }, nc = m => ev[m] / pbar / (1 + v.ratio), g = twoGroups(nc(v.method), v.ratio);
      return { groups: [{ th: "กลุ่มควบคุม", en: "control group", n: g[0] }, { th: "กลุ่มทดลอง", en: "experimental group", n: g[1] }], ev, nc, p0, p1, pbar };
    },
    report(v, s) {
      const [a, b] = s.groups.map(g => g.n), D = up(s.ev[v.method]), mn = v.method === "sch" ? "Schoenfeld" : "Freedman", tl = v.mode !== "pe";
      const srcTh = { med: `median survival ของกลุ่มควบคุมเท่ากับ ${numS(v.med)} เดือน`, st: `อัตรารอดชีพของกลุ่มควบคุมที่ ${numS(v.t0)} เดือนเท่ากับร้อยละ ${pctn(v.s0)}`, pe: `สัดส่วนผู้เกิดเหตุการณ์รวมเท่ากับร้อยละ ${pctn(v.pe)}` }[v.mode];
      const srcEn = { med: `a median survival of ${numS(v.med)} months in the control group`, st: `a ${numS(v.t0)}-month survival of ${pctn(v.s0)}% in the control group`, pe: `an overall event proportion of ${pctn(v.pe)}%` }[v.mode];
      return {
        method: `Log-rank test (${mn})`, extraBox: ["จำนวนเหตุการณ์ที่ต้องเกิด", fmt(D), "ตัวกำหนด power ที่แท้จริงของการศึกษา"],
        params: [["Hazard ratio", numS(v.hr)]].concat(v.mode === "med" ? [["Control median survival (months)", numS(v.med)]] : v.mode === "st" ? [["Control survival", `${numS(v.s0)} at ${numS(v.t0)} months`]] : [],
          tl ? [["Accrual (months)", numS(v.A)], ["Additional follow-up (months)", numS(v.F)], ["Event probability: control", fx(s.p0, 4)], ["Event probability: experimental", fx(s.p1, 4)]] : [],
          [["Overall event probability", fx(s.pbar, 4)], ["Allocation (control:experimental)", ratioS(v.ratio)], ["α", `${numS(v.alpha)} (${sidedEn(v.sided)})`], ["Power", pct(v.power)], ["Events required", fmt(D)]]),
        compare: { head: ["Method", "Events", "Total N"], rows: [["Schoenfeld", "sch"], ["Freedman", "fre"]].map(([n, m]) => [n, fmt(up(s.ev[m])), fmt(total(s.nc(m), v.ratio))]) },
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการเปรียบเทียบระยะเวลาจนเกิดเหตุการณ์ด้วย log-rank test ใช้สูตรของ ${mn} กำหนด hazard ratio เท่ากับ ${numS(v.hr)} โดยคาดว่า ${srcTh}${tl ? ` ระยะเวลารับผู้เข้าร่วม ${numS(v.A)} เดือน และติดตามต่ออีก ${numS(v.F)} เดือน` : ""} ที่ระดับนัยสำคัญ ${numS(v.alpha)} (${sidedTh(v.sided)}) และอำนาจการทดสอบร้อยละ ${pctn(v.power)} ต้องการจำนวนเหตุการณ์อย่างน้อย ${fmt(D)} เหตุการณ์ คิดเป็นกลุ่มควบคุมอย่างน้อย ${fmt(a)} คน และกลุ่มทดลองอย่างน้อย ${fmt(b)} คน รวม ${fmt(a + b)} คน`,
        textEn: `The sample size for comparing time-to-event outcomes with the log-rank test was calculated using the ${mn} formula. Assuming a hazard ratio of ${numS(v.hr)}, ${srcEn}${tl ? `, an accrual period of ${numS(v.A)} months with ${numS(v.F)} months of additional follow-up` : ""}, a ${sidedEn(v.sided)} significance level of ${numS(v.alpha)} and ${pctn(v.power)}% power, at least ${fmt(D)} events are required, corresponding to ${fmt(a)} participants in the control group and ${fmt(b)} in the experimental group (total ${fmt(a + b)}).`,
        note: tl ? "คำนวณภายใต้ proportional hazards, การรอดชีพแบบ exponential และการรับผู้เข้าร่วมสม่ำเสมอ ผู้ที่ขาดการติดตามให้เผื่อที่ช่อง Dropout" : null,
        formula: R`<p>k = n กลุ่มทดลองต่อกลุ่มควบคุม, D = จำนวนเหตุการณ์</p><p><b>Schoenfeld</b></p>$$D = \frac{(Z_{\alpha}+Z_{1-\beta})^2(1+k)^2}{k\,(\ln HR)^2}$$` +
          R`<p><b>Freedman</b></p>$$D = \frac{(Z_{\alpha}+Z_{1-\beta})^2(1+k\,HR)^2}{k\,(1-HR)^2}$$` +
          R`<p><b>แปลงเป็นจำนวนคน</b> (A = ระยะรับเข้า, F = ระยะติดตามต่อ)</p>$$N = \frac{D}{\bar P},\quad P_i = 1-\frac{e^{-\lambda_i F}-e^{-\lambda_i(A+F)}}{\lambda_i A},\quad \lambda_0=\frac{\ln 2}{\text{median}},\;\lambda_1 = HR\,\lambda_0$$`,
        refs: ["Schoenfeld DA. Sample-size formula for the proportional-hazards regression model. Biometrics. 1983;39(2):499-503.",
          "Freedman LS. Tables of the number of patients required in clinical trials using the logrank test. Stat Med. 1982;1(2):121-9."]
      };
    },
    curve: curvePower
  });
})(typeof window !== "undefined" ? window : globalThis);
