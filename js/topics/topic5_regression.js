/* =============================================================================
 * หัวข้อ 5 — Regression (Linear, Logistic, Cox และกฎ EPV)
 * ========================================================================== */
(function (root) {
  "use strict";
  const T = (typeof module !== "undefined" && module.exports) ? require("./common.js") : root.Topics;
  const { S, up, fmt, pct, numS, pctn, fx, need, zAlpha, sidedTh, sidedEn, ratioS, num, select, hint, when, ALPHA, SIDED, POWER, CONF, findN, twoGroups, total, nTtest, curvePower, register } = T;
  const R = String.raw;

  // Multiple linear: F-test ของตัวแปร u ตัว ในแบบจำลองที่มีตัวแปรทั้งหมด p ตัว (lambda = f² × N)
  const nLinear = (f2, u, p, alpha, power) => findN(N => { const w = N - p - 1; return w < 1 ? 0 : S.pfNC(S.qf(1 - alpha, u, w), u, w, f2 * N, false); }, power, p + 2);
  const zz = v => (zAlpha(v.alpha, v.sided) + S.qnorm(v.power)) ** 2;
  // Logistic (Hsieh 1998): X ต่อเนื่อง OR ต่อ 1 SD / X 2 กลุ่ม B = สัดส่วน X = 1
  const nLogCont = v => zz(v) / (v.p0 * (1 - v.p0) * Math.log(v.or) ** 2);
  function nLogBin(v) {
    const P0 = v.p0, B = v.B, P1 = v.or * P0 / (1 - P0 + v.or * P0), Pb = (1 - B) * P0 + B * P1;
    return (zAlpha(v.alpha, v.sided) * Math.sqrt(Pb * (1 - Pb) / B) + S.qnorm(v.power) * Math.sqrt(P0 * (1 - P0) + P1 * (1 - P1) * (1 - B) / B)) ** 2 / ((P0 - P1) ** 2 * (1 - B));
  }
  const is = (...t) => v => t.includes(v.type);

  register("regression", {
    title: "Regression (Linear, Logistic, Cox)",
    subtitle: "การวิเคราะห์ถดถอยหลายตัวแปร: linear, logistic, Cox regression และกฎจำนวนเหตุการณ์ต่อตัวแปร (EPV)",
    fields: [
      select("type", "ชนิดการวิเคราะห์", [["Multiple linear regression", "lin"], ["Logistic regression", "log"], ["Cox regression", "cox"], ["กฎ EPV (Logistic / Cox)", "epv"]]),
      when(is("lin"), num("p", "จำนวนตัวแปรอิสระทั้งหมดในแบบจำลอง", 5, 1, 200, 1), num("u", "จำนวนตัวแปรที่ต้องการทดสอบ", 5, 1, 200, 1),
        select("f2mode", "ระบุขนาดอิทธิพลเป็น", [["Cohen's f²", "f2"], ["R² ของแบบจำลอง", "r2"]]),
        when(v => v.f2mode === "f2", num("f2", "f² (0.02 เล็ก, 0.15 กลาง, 0.35 ใหญ่)", 0.15, 0.001, 10, 0.01)),
        when(v => v.f2mode === "r2", num("r2f", "R² ของแบบจำลองเต็ม", 0.2, 0.001, 0.99, 0.01), num("r2r", "R² ของแบบจำลองที่ไม่มีตัวแปรที่ทดสอบ", 0, 0, 0.98, 0.01), hint("ถ้าทดสอบทุกตัวแปรพร้อมกัน ให้ใส่ช่องหลังเป็น 0"))),
      when(is("log", "cox"), select("x", "ตัวแปรหลักที่สนใจ (X)", [["ตัวแปรต่อเนื่อง", "cont"], ["ตัวแปร 2 กลุ่ม", "bin"]]), when(v => v.x === "bin", num("B", "สัดส่วนของกลุ่ม X = 1", 0.5, 0.01, 0.99, 0.05))),
      when(is("log"), num("p0", "อัตราการเกิดเหตุการณ์ (ที่ค่าเฉลี่ยของ X หรือเมื่อ X = 0)", 0.2, 0.001, 0.999, 0.01), num("or", "Odds ratio (ต่อ 1 SD หรือ X = 1 เทียบ 0)", 1.5, 0.01, 100, 0.1)),
      when(is("cox"), num("pe", "สัดส่วนผู้เกิดเหตุการณ์ตลอดการศึกษา", 0.3, 0.001, 1, 0.05), num("hr", "Hazard ratio (ต่อ 1 SD หรือ X = 1 เทียบ 0)", 1.5, 0.01, 100, 0.1)),
      when(is("log", "cox"), num("rx", "R² ระหว่าง X กับตัวแปรร่วมอื่น", 0.1, 0, 0.95, 0.05), hint("ใช้ปรับเมื่อมีตัวแปรร่วมในแบบจำลอง (0 = ไม่มีตัวแปรร่วม หรือไม่สัมพันธ์กัน)")),
      when(is("epv"), num("k", "จำนวนตัวแปรในแบบจำลอง (นับ dummy ด้วย)", 8, 1, 200, 1), num("ep", "อัตราการเกิดเหตุการณ์", 0.2, 0.001, 0.999, 0.01),
        select("epv", "เหตุการณ์ต่อตัวแปร (EPV)", [["10", "10"], ["15", "15"], ["20", "20"]])),
      when(is("lin", "log", "cox"), ALPHA), when(is("log", "cox"), SIDED), when(is("lin", "log", "cox"), POWER)
    ],
    size(v) {
      const one = (n, o) => Object.assign({ groups: [{ th: "ทั้งหมด", en: "participants", n }] }, o);
      if (v.type === "lin") {
        need(Number.isInteger(v.p) && Number.isInteger(v.u), "จำนวนตัวแปรต้องเป็นจำนวนเต็ม");
        need(v.u <= v.p, "จำนวนตัวแปรที่ต้องการทดสอบ ต้องไม่เกินจำนวนตัวแปรทั้งหมด");
        if (v.f2mode === "r2") need(v.r2f > v.r2r, "R² ของแบบจำลองเต็ม ต้องมากกว่า R² ของแบบจำลองที่ไม่มีตัวแปรที่ทดสอบ");
        const f2 = v.f2mode === "r2" ? (v.r2f - v.r2r) / (1 - v.r2f) : v.f2;
        return one(nLinear(f2, v.u, v.p, v.alpha, v.power), { f2 });
      }
      if (v.type === "log") {
        need(Math.abs(v.or - 1) > 1e-9, "Odds ratio ต้องไม่เท่ากับ 1");
        const raw = v.x === "cont" ? nLogCont(v) : nLogBin(v);
        return one(raw / (1 - v.rx), { raw });
      }
      if (v.type === "cox") {                                                        // Hsieh & Lavori (2000)
        need(Math.abs(v.hr - 1) > 1e-9, "Hazard ratio ต้องไม่เท่ากับ 1");
        const ev = zz(v) / ((v.x === "cont" ? 1 : v.B * (1 - v.B)) * Math.log(v.hr) ** 2) / (1 - v.rx);
        return one(ev / v.pe, { ev });
      }
      return one(v.epv * v.k / Math.min(v.ep, 1 - v.ep), { ev: v.epv * v.k });
    },
    report(v, s) {
      const n = fmt(s.groups[0].n), bin = v.x === "bin", lin = v.type === "lin";
      const abTh = `ที่ระดับนัยสำคัญ ${numS(v.alpha)}${lin ? "" : ` (${sidedTh(v.sided)})`} และอำนาจการทดสอบร้อยละ ${pctn(v.power)}`, abEn = `a ${lin ? "" : sidedEn(v.sided) + " "}significance level of ${numS(v.alpha)} and ${pctn(v.power)}% power`;
      const effTh = (nm, x) => `${nm} เท่ากับ ${numS(x)} ${bin ? `ระหว่างตัวแปร 2 กลุ่ม (สัดส่วน X = 1 ร้อยละ ${pctn(v.B)})` : "ต่อการเพิ่มขึ้น 1 ส่วนเบี่ยงเบนมาตรฐานของตัวแปรหลัก"}`;
      const effEn = (nm, x) => `${nm} of ${numS(x)} ${bin ? `for a binary predictor (${pctn(v.B)}% with X = 1)` : "per one standard deviation increase in the main predictor"}`;
      const abP = [["α", lin ? numS(v.alpha) : `${numS(v.alpha)} (${sidedEn(v.sided)})`], ["Power", pct(v.power)]], xP = [["Predictor", bin ? "Binary" : "Continuous (per 1 SD)"]].concat(bin ? [["Proportion X = 1 (B)", numS(v.B)]] : []);
      if (lin) return {
        method: "Multiple linear regression (F-test)",
        params: [["Total predictors (p)", numS(v.p)], ["Predictors tested (u)", numS(v.u)]].concat(v.f2mode === "r2" ? [["R² full", numS(v.r2f)], ["R² reduced", numS(v.r2r)]] : [], [["Effect size f²", fx(s.f2, 4)]], abP),
        compare: { head: ["Method", "Required n"], rows: [["F-test (ใช้รายงาน)", n], ["Green (1991): 50 + 8p (ทดสอบทั้งแบบจำลอง)", fmt(50 + 8 * v.p)], ["Green (1991): 104 + p (ทดสอบรายตัวแปร)", fmt(104 + v.p)]] },
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการวิเคราะห์ถดถอยเชิงเส้นพหุคูณที่มีตัวแปรอิสระ ${v.p} ตัว เพื่อทดสอบตัวแปร ${v.u} ตัว กำหนดขนาดอิทธิพล f² เท่ากับ ${numS(Math.round(s.f2 * 1e4) / 1e4)} ${abTh} ต้องใช้ขนาดตัวอย่างอย่างน้อย ${n} คน`,
        textEn: `The sample size was calculated for a multiple linear regression with ${v.p} predictors, testing ${v.u} of them with an F-test. Assuming an effect size f² of ${numS(Math.round(s.f2 * 1e4) / 1e4)}, ${abEn}, at least ${n} participants are required.`,
        formula: R`$$f^2 = \frac{R^2_{full}-R^2_{reduced}}{1-R^2_{full}}$$<p>หา N ที่น้อยที่สุดซึ่ง \(F'\) (non-central F) ให้ power ตามกำหนด โดย u = ตัวแปรที่ทดสอบ, p = ตัวแปรทั้งหมด</p>$$1-\beta = P\!\left(F'_{u,\,N-p-1}(\lambda) > F_{1-\alpha;\,u,\,N-p-1}\right),\qquad \lambda = f^2 N$$`,
        refs: ["Cohen J. Statistical Power Analysis for the Behavioral Sciences. 2nd ed. Hillsdale: Lawrence Erlbaum; 1988.", "Green SB. How many subjects does it take to do a regression analysis? Multivariate Behav Res. 1991;26(3):499-510."]
      };
      if (v.type === "log") return {
        method: "Logistic regression (Hsieh)",
        params: xP.concat([["Event rate", numS(v.p0)], ["Odds ratio", numS(v.or)], ["R² with covariates", numS(v.rx)], ["n before R² adjustment", fmt(up(s.raw))]], abP),
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการวิเคราะห์ถดถอยโลจิสติกใช้สูตรของ Hsieh และคณะ (1998) กำหนดอัตราการเกิดเหตุการณ์${bin ? "ในกลุ่มอ้างอิง" : "ที่ค่าเฉลี่ยของตัวแปรหลัก"}ร้อยละ ${pctn(v.p0)} และ ${effTh("odds ratio", v.or)} ปรับด้วยค่า R² ระหว่างตัวแปรหลักกับตัวแปรร่วม ${numS(v.rx)} ${abTh} ต้องใช้ขนาดตัวอย่างอย่างน้อย ${n} คน`,
        textEn: `The sample size for logistic regression was calculated using the method of Hsieh et al. (1998). Assuming an event rate of ${pctn(v.p0)}% ${bin ? "in the reference group" : "at the mean of the main predictor"}, an ${effEn("odds ratio", v.or)}, an R² of ${numS(v.rx)} between the main predictor and the other covariates, ${abEn}, at least ${n} participants are required.`,
        formula: R`<p><b>X ต่อเนื่อง</b> (OR ต่อ 1 SD, P = อัตราเหตุการณ์ที่ค่าเฉลี่ยของ X)</p>$$n = \frac{(Z_{\alpha}+Z_{1-\beta})^2}{P(1-P)(\ln OR)^2}$$<p><b>X 2 กลุ่ม</b> (B = สัดส่วน X = 1, \(\bar P = (1-B)P_0+BP_1\))</p>$$n = \frac{\left[Z_{\alpha}\sqrt{\bar P(1-\bar P)/B}+Z_{1-\beta}\sqrt{P_0(1-P_0)+P_1(1-P_1)(1-B)/B}\right]^2}{(P_0-P_1)^2(1-B)}$$<p><b>ปรับตัวแปรร่วม</b></p>$$n_{adj} = \frac{n}{1-R^2}$$`,
        refs: ["Hsieh FY, Bloch DA, Larsen MD. A simple method of sample size calculation for linear and logistic regression. Stat Med. 1998;17(14):1623-34."]
      };
      const E = fmt(up(s.ev));
      if (v.type === "cox") return {
        method: "Cox regression (Hsieh & Lavori)", extraBox: ["จำนวนเหตุการณ์ที่ต้องเกิด", E, "รวมการปรับด้วย R² แล้ว"],
        params: xP.concat([["Hazard ratio", numS(v.hr)], ["Overall event proportion", numS(v.pe)], ["R² with covariates", numS(v.rx)], ["Events required", E]], abP),
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการวิเคราะห์ Cox proportional hazards regression ใช้สูตรของ Hsieh และ Lavori (2000) กำหนด ${effTh("hazard ratio", v.hr)} ปรับด้วยค่า R² ระหว่างตัวแปรหลักกับตัวแปรร่วม ${numS(v.rx)} ${abTh} ต้องการจำนวนเหตุการณ์อย่างน้อย ${E} เหตุการณ์ เมื่อคาดว่ามีผู้เกิดเหตุการณ์ร้อยละ ${pctn(v.pe)} ต้องใช้ขนาดตัวอย่างอย่างน้อย ${n} คน`,
        textEn: `The sample size for Cox proportional hazards regression was calculated using the method of Hsieh and Lavori (2000). Assuming a ${effEn("hazard ratio", v.hr)}, an R² of ${numS(v.rx)} between the main predictor and the other covariates, ${abEn}, at least ${E} events are required. With an anticipated event proportion of ${pctn(v.pe)}%, at least ${n} participants are required.`,
        formula: R`$$D = \frac{(Z_{\alpha}+Z_{1-\beta})^2}{\sigma_X^2\,(\ln HR)^2\,(1-R^2)},\qquad N = \frac{D}{P_{event}}$$<p>\(\sigma_X^2 = 1\) เมื่อ HR คิดต่อ 1 SD และ \(\sigma_X^2 = B(1-B)\) เมื่อ X มี 2 กลุ่ม</p>`,
        refs: ["Hsieh FY, Lavori PW. Sample-size calculations for the Cox proportional hazards regression model with nonbinary covariates. Control Clin Trials. 2000;21(6):552-60."]
      };
      return {
        method: `Events per variable = ${v.epv}`, extraBox: ["จำนวนเหตุการณ์ที่ต้องเกิด", E, "นับฝั่งผลลัพธ์ที่พบน้อยกว่า"],
        params: [["Predictors (k)", numS(v.k)], ["Event rate", numS(v.ep)], ["EPV", numS(v.epv)], ["Events required", E]],
        compare: { head: ["EPV", "Required n"], rows: [10, 15, 20].map(e => [String(e), fmt(up(e * v.k / Math.min(v.ep, 1 - v.ep)))]), title: "เปรียบเทียบตามค่า EPV" },
        note: "กฎ EPV เป็นเกณฑ์อย่างหยาบ ไม่ได้รับประกัน power หากพัฒนาแบบจำลองทำนาย ควรใช้เกณฑ์ของ Riley และคณะ (2020) และปรึกษานักสถิติ",
        textTh: `การกำหนดขนาดตัวอย่างใช้หลักเกณฑ์จำนวนเหตุการณ์ต่อตัวแปร (events per variable) เท่ากับ ${v.epv} สำหรับแบบจำลองที่มีตัวแปร ${v.k} ตัว ต้องการจำนวนเหตุการณ์อย่างน้อย ${E} เหตุการณ์ เมื่อคาดว่าอัตราการเกิดเหตุการณ์เท่ากับร้อยละ ${pctn(v.ep)} ต้องใช้ขนาดตัวอย่างอย่างน้อย ${n} คน`,
        textEn: `The sample size was based on the events-per-variable criterion of ${v.epv} for a model with ${v.k} predictors, requiring at least ${E} events. With an anticipated event rate of ${pctn(v.ep)}%, at least ${n} participants are required.`,
        formula: R`$$n = \frac{EPV \times k}{\min(P,\,1-P)}$$<p>k = จำนวนพารามิเตอร์ในแบบจำลอง, P = อัตราการเกิดเหตุการณ์</p>`,
        refs: ["Peduzzi P, Concato J, Kemper E, Holford TR, Feinstein AR. A simulation study of the number of events per variable in logistic regression analysis. J Clin Epidemiol. 1996;49(12):1373-9.",
          "Riley RD, Ensor J, Snell KIE, Harrell FE Jr, Martin GP, Reitsma JB, et al. Calculating the sample size required for developing a clinical prediction model. BMJ. 2020;368:m441."]
      };
    },
    curve: v => v.type !== "epv" ? curvePower() : { key: "k", x: Array.from({ length: Math.max(15, 2 * Math.ceil(v.k)) }, (_, i) => i + 1), xlab: "จำนวนตัวแปรในแบบจำลอง", xfmt: x => Number.isInteger(x) ? fmt(x) : "", tab: "กราฟ n กับจำนวนตัวแปร" }
  });
})(typeof window !== "undefined" ? window : globalThis);
