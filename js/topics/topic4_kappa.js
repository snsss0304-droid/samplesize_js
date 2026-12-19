/* =============================================================================
 * หัวข้อ 4 — Cohen's Kappa (ผู้ประเมิน 2 คน ผลเป็น 2 กลุ่ม)
 * ========================================================================== */
(function (root) {
  "use strict";
  const T = (typeof module !== "undefined" && module.exports) ? require("./common.js") : root.Topics;
  const { S, up, fmt, pct, numS, pctn, fx, need, zAlpha, sidedTh, sidedEn, ratioS, num, select, hint, when, ALPHA, SIDED, POWER, CONF, findN, twoGroups, total, nTtest, curvePower, register } = T;
  const R = String.raw;

  // ความแปรปรวนเชิงเส้นกำกับของ kappa ต่อ 1 หน่วยตัวอย่าง (Fleiss, Cohen & Everitt 1969)
  const agree = (k, r1, r2) => { const pe = r1 * r2 + (1 - r1) * (1 - r2); return { pe, po: k * (1 - pe) + pe }; };
  function kappaVar(k, r1, r2) {
    const { pe, po } = agree(k, r1, r2), p11 = (po - 1 + r1 + r2) / 2, p12 = r1 - p11, p21 = r2 - p11, p22 = 1 - r1 - r2 + p11;
    need(Math.min(p11, p12, p21, p22) >= -1e-9, `ค่า κ = ${numS(k)} เป็นไปไม่ได้เมื่อผู้ประเมินให้ผลบวก ${pctn(r1)}% และ ${pctn(r2)}% กรุณาปรับสัดส่วนให้ใกล้กันขึ้นหรือลด κ`);
    const a = 1 - pe, b = 1 - po;
    return (p11 * (a - (r1 + r2) * b) ** 2 + p22 * (a - (2 - r1 - r2) * b) ** 2 + b * b * (p12 * (r2 + 1 - r1) ** 2 + p21 * (r1 + 1 - r2) ** 2) - (po * pe - 2 * pe + po) ** 2) / a ** 4;
  }
  const kappaN = v => v.goal === "test"
    ? ((zAlpha(v.alpha, v.sided) * Math.sqrt(kappaVar(v.k0, v.r1, v.r2)) + S.qnorm(v.power) * Math.sqrt(kappaVar(v.k1, v.r1, v.r2))) / (v.k1 - v.k0)) ** 2
    : (S.qnorm(1 - (1 - v.conf) / 2) / v.d) ** 2 * kappaVar(v.k1, v.r1, v.r2);
  const level = k => k <= 0 ? "poor" : k <= 0.2 ? "slight" : k <= 0.4 ? "fair" : k <= 0.6 ? "moderate" : k <= 0.8 ? "substantial" : "almost perfect";
  const isT = v => v.goal === "test", isC = v => v.goal === "ci";

  register("kappa", {
    title: "Cohen's Kappa",
    subtitle: "ความสอดคล้องระหว่างผู้ประเมิน 2 คน เมื่อผลประเมินมี 2 ค่า เช่น พบ / ไม่พบ",
    fields: [
      select("goal", "วัตถุประสงค์", [["ทดสอบว่า κ สูงกว่าค่าต่ำสุดที่ยอมรับ", "test"], ["ประมาณค่า κ ให้แม่นยำ (Precision)", "ci"]]),
      num("k1", "κ ที่คาดว่าจะพบ (κ₁)", 0.8, 0.01, 0.99, 0.05),
      when(isT, num("k0", "κ ภายใต้ H₀ (ค่าต่ำสุดที่ยอมรับได้, κ₀)", 0.6, 0, 0.98, 0.05)), when(isC, num("d", "ความคลาดเคลื่อนที่ยอมรับได้ (±d)", 0.1, 0.01, 0.5, 0.01)),
      num("r1", "สัดส่วนที่ผู้ประเมินคนที่ 1 ให้ผลบวก", 0.3, 0.01, 0.99, 0.05), num("r2", "สัดส่วนที่ผู้ประเมินคนที่ 2 ให้ผลบวก", 0.3, 0.01, 0.99, 0.05),
      hint("ถ้าไม่มีข้อมูล ใช้ความชุกของลักษณะที่ประเมินทั้งสองช่อง ยิ่งห่างจาก 0.50 ยิ่งต้องใช้ตัวอย่างมาก"),
      when(isT, ALPHA, SIDED, POWER), when(isC, CONF)
    ],
    size(v) {
      if (isT(v)) need(v.k1 - v.k0 > 1e-9, "κ ที่คาดว่าจะพบ ต้องมากกว่า κ ภายใต้ H₀");
      return { groups: [{ th: "ทั้งหมด", en: "subjects", n: kappaN(v) }] };
    },
    report(v, s) {
      const n = s.groups[0].n, t = isT(v);
      const rows = [0.1, 0.2, 0.3, 0.4, 0.5].map(p => { let x; try { x = fmt(up(kappaN(Object.assign({}, v, { r1: p, r2: p })))); } catch (e) { x = "-"; } return [pct(p), x]; });
      return {
        method: t ? "Test of kappa (Cantor 1996)" : "Kappa confidence interval", unitTh: "ราย", unitEn: "subjects",
        extraBox: ["ระดับความสอดคล้องที่คาด", numS(v.k1), `${level(v.k1)} (Landis & Koch)`],
        params: [["Expected kappa (κ1)", numS(v.k1)], t ? ["Null kappa (κ0)", numS(v.k0)] : ["Margin of error (±d)", numS(v.d)], ["Positive rate, rater 1", numS(v.r1)], ["Positive rate, rater 2", numS(v.r2)],
          ["Expected agreement (Po)", fx(agree(v.k1, v.r1, v.r2).po, 3)]].concat(t ? [["α", `${numS(v.alpha)} (${sidedEn(v.sided)})`], ["Power", pct(v.power)]] : [["Confidence level", pct(v.conf)]]),
        compare: { head: ["Positive rate (both raters)", "Required n"], rows, title: "ผลของความชุกต่อขนาดตัวอย่าง (ค่าอื่นคงเดิม)" },
        textTh: t ? `การคำนวณขนาดตัวอย่างเพื่อทดสอบความสอดคล้องระหว่างผู้ประเมิน 2 คนด้วยสถิติ Cohen's kappa คาดว่าค่า kappa เท่ากับ ${numS(v.k1)} เทียบกับค่าต่ำสุดที่ยอมรับได้ ${numS(v.k0)} โดยผู้ประเมินคนที่ 1 และ 2 ให้ผลบวกร้อยละ ${pctn(v.r1)} และ ${pctn(v.r2)} ที่ระดับนัยสำคัญ ${numS(v.alpha)} (${sidedTh(v.sided)}) และอำนาจการทดสอบร้อยละ ${pctn(v.power)} ต้องใช้ตัวอย่างอย่างน้อย ${fmt(n)} ราย ซึ่งทุกรายได้รับการประเมินจากผู้ประเมินทั้งสองคน`
          : `การคำนวณขนาดตัวอย่างเพื่อประมาณค่าความสอดคล้องระหว่างผู้ประเมิน 2 คนด้วยสถิติ Cohen's kappa คาดว่าค่า kappa เท่ากับ ${numS(v.k1)} โดยผู้ประเมินคนที่ 1 และ 2 ให้ผลบวกร้อยละ ${pctn(v.r1)} และ ${pctn(v.r2)} กำหนดความคลาดเคลื่อนที่ยอมรับได้ ±${numS(v.d)} ที่ระดับความเชื่อมั่นร้อยละ ${pctn(v.conf)} ต้องใช้ตัวอย่างอย่างน้อย ${fmt(n)} ราย ซึ่งทุกรายได้รับการประเมินจากผู้ประเมินทั้งสองคน`,
        textEn: t ? `The sample size was calculated to test inter-rater agreement between two raters using Cohen's kappa. Assuming an expected kappa of ${numS(v.k1)} against a null value of ${numS(v.k0)}, positive rating rates of ${pctn(v.r1)}% and ${pctn(v.r2)}% for the two raters, a ${sidedEn(v.sided)} significance level of ${numS(v.alpha)} and ${pctn(v.power)}% power, at least ${fmt(n)} subjects, each assessed by both raters, are required.`
          : `The sample size was calculated to estimate Cohen's kappa between two raters. Assuming an expected kappa of ${numS(v.k1)} and positive rating rates of ${pctn(v.r1)}% and ${pctn(v.r2)}% for the two raters, at least ${fmt(n)} subjects, each assessed by both raters, are required to estimate kappa within ±${numS(v.d)} at a ${pctn(v.conf)}% confidence level.`,
        note: n < 30 ? "ขนาดตัวอย่างที่ได้น้อยกว่า 30 ราย สูตรนี้อาศัยการประมาณสำหรับตัวอย่างขนาดใหญ่ ควรใช้อย่างน้อย 30 ราย" : !t && v.k1 + v.d > 1 ? "ขอบบนของช่วงเชื่อมั่นที่คาดเกิน 1 ควรลดค่า ±d" : null,
        formula: R`$$\kappa = \frac{P_o-P_e}{1-P_e}$$<p><b>ทดสอบสมมติฐาน</b></p>$$n = \left[\frac{Z_{\alpha}\sqrt{Q_0}+Z_{1-\beta}\sqrt{Q_1}}{\kappa_1-\kappa_0}\right]^2$$<p><b>ประมาณค่า</b></p>$$n = \frac{Z_{1-\alpha/2}^2\,Q_1}{d^2}$$` +
          R`<p>Q คือความแปรปรวนของ \(\hat\kappa\) ต่อหนึ่งหน่วยตัวอย่าง (\(\pi_{ij}\) = สัดส่วนในแต่ละช่อง, \(\pi_{1\cdot},\pi_{\cdot1}\) = สัดส่วนผลบวกของผู้ประเมินแต่ละคน)</p>` +
          R`$$\begin{aligned}Q = \frac{1}{(1-P_e)^4}\Big\{&\sum_i \pi_{ii}\big[(1-P_e)-(\pi_{\cdot i}+\pi_{i\cdot})(1-P_o)\big]^2\\ &+(1-P_o)^2\sum_{i\ne j}\pi_{ij}(\pi_{\cdot i}+\pi_{j\cdot})^2-(P_oP_e-2P_e+P_o)^2\Big\}\end{aligned}$$`,
        refs: ["Cantor AB. Sample-size calculations for Cohen's kappa. Psychol Methods. 1996;1(2):150-3.",
          "Fleiss JL, Cohen J, Everitt BS. Large sample standard errors of kappa and weighted kappa. Psychol Bull. 1969;72(5):323-7.",
          "Landis JR, Koch GG. The measurement of observer agreement for categorical data. Biometrics. 1977;33(1):159-74."]
      };
    },
    curve(v) {
      if (isT(v)) return curvePower();
      const lo = Math.max(0.02, v.d * 0.5), hi = v.d * 2;
      return { key: "d", x: Array.from({ length: 41 }, (_, i) => lo + (hi - lo) * i / 40), xlab: "ความคลาดเคลื่อนที่ยอมรับได้ (±d)", xfmt: numS, tab: "กราฟ n กับความคลาดเคลื่อน" };
    }
  });
})(typeof window !== "undefined" ? window : globalThis);
