/* =============================================================================
 * หัวข้อ 6 — Mann-Whitney U test และ Krejcie & Morgan (2 หน้าในไฟล์เดียว)
 * ========================================================================== */
(function (root) {
  "use strict";
  const T = (typeof module !== "undefined" && module.exports) ? require("./common.js") : root.Topics;
  const { S, up, fmt, pct, numS, pctn, fx, need, zAlpha, sidedTh, sidedEn, ratioS, num, select, hint, when, ALPHA, SIDED, POWER, CONF, findN, twoGroups, total, nTtest, curvePower, register } = T;
  const R = String.raw;

  // Noether (1987): ps = P(X < Y), ratio = n2 / n1; คืนค่า n กลุ่มที่ 1
  const noether = (ps, v) => { const c = 1 / (1 + v.ratio); return (zAlpha(v.alpha, v.sided) + S.qnorm(v.power)) ** 2 / (12 * c * (1 - c) * (ps - 0.5) ** 2) * c; };
  // Krejcie & Morgan (1970)
  const krejcie = (N, P, d, chi2) => chi2 * N * P * (1 - P) / (d * d * (N - 1) + chi2 * P * (1 - P));
  const isM = v => v.mode === "mean";

  register("mann_whitney", {
    title: "Mann-Whitney U test",
    subtitle: "เปรียบเทียบ 2 กลุ่มอิสระเมื่อข้อมูลไม่แจกแจงปกติหรือเป็นลำดับ (Wilcoxon rank-sum test)",
    fields: [
      select("mode", "ระบุขนาดอิทธิพลจาก", [["ค่าเฉลี่ยและ SD", "mean"], ["ความน่าจะเป็น P(X < Y)", "p"]]),
      when(isM, num("m1", "ค่าเฉลี่ยกลุ่มที่ 1", 50), num("m2", "ค่าเฉลี่ยกลุ่มที่ 2", 55), num("sd1", "SD กลุ่มที่ 1", 10, 0.000001), num("sd2", "SD กลุ่มที่ 2", 10, 0.000001),
        hint("ถ้ามีเฉพาะ median (IQR) ประมาณได้ว่า ค่าเฉลี่ย ≈ median และ SD ≈ (Q3 − Q1) / 1.35 หากข้อมูลไม่เบ้มาก")),
      when(v => !isM(v), num("ps", "P(X < Y): โอกาสที่ค่าจากกลุ่ม 2 มากกว่ากลุ่ม 1", 0.65, 0.01, 0.99, 0.01), hint("0.50 = ไม่แตกต่าง, 0.56 เล็ก, 0.64 กลาง, 0.71 ใหญ่ คำนวณจาก pilot ได้ด้วย U / (n₁n₂)")),
      num("ratio", "อัตราส่วน n กลุ่มที่ 2 ต่อ กลุ่มที่ 1", 1, 0.1, 10, 0.5), ALPHA, SIDED, POWER
    ],
    size(v) {
      const ps = isM(v) ? S.pnorm((v.m2 - v.m1) / Math.sqrt(v.sd1 ** 2 + v.sd2 ** 2)) : v.ps;
      need(Math.abs(ps - 0.5) > 1e-6, isM(v) ? "ค่าเฉลี่ยของสองกลุ่มต้องไม่เท่ากัน" : "P(X < Y) ต้องไม่เท่ากับ 0.5");
      const g = twoGroups(noether(ps, v), v.ratio);
      return { groups: [{ th: "กลุ่มที่ 1", en: "group 1", n: g[0] }, { th: "กลุ่มที่ 2", en: "group 2", n: g[1] }], ps, d: Math.SQRT2 * S.qnorm(ps) };
    },
    report(v, s) {
      const [a, b] = s.groups.map(g => g.n), tn = nTtest(s.d, v.alpha, v.sided, v.power, v.ratio), tot = n => fmt(total(n, v.ratio)), ms = (m, sd) => `${numS(m)} (SD ${numS(sd)})`;
      const srcTh = isM(v) ? `ค่าเฉลี่ยกลุ่มที่ 1 และ 2 เท่ากับ ${ms(v.m1, v.sd1)} และ ${ms(v.m2, v.sd2)} ซึ่งเทียบเท่า P(X < Y) = ${fx(s.ps, 3)}` : `ความน่าจะเป็นที่ค่าจากกลุ่มที่ 2 มากกว่ากลุ่มที่ 1 เท่ากับ ${numS(v.ps)}`;
      const srcEn = isM(v) ? `means of ${ms(v.m1, v.sd1)} and ${ms(v.m2, v.sd2)} in groups 1 and 2, equivalent to P(X < Y) = ${fx(s.ps, 3)}` : `a probability of ${numS(v.ps)} that an observation from group 2 exceeds one from group 1`;
      return {
        method: "Noether (1987)",
        params: (isM(v) ? [["Group 1 mean (SD)", `${numS(v.m1)} (${numS(v.sd1)})`], ["Group 2 mean (SD)", `${numS(v.m2)} (${numS(v.sd2)})`]] : []).concat([["P(X < Y)", fx(s.ps, 4)], ["Equivalent Cohen's d (normal data)", fx(s.d, 3)],
          ["Allocation (group 1:2)", ratioS(v.ratio)], ["α", `${numS(v.alpha)} (${sidedEn(v.sided)})`], ["Power", pct(v.power)]]),
        compare: { head: ["Method", "Total N"], rows: [["Noether (ใช้รายงาน)", fmt(a + b)], ["t-test ÷ ARE 0.955 (ข้อมูลใกล้ปกติ)", tot(tn * Math.PI / 3)], ["t-test ÷ ARE 0.864 (กรณีแย่ที่สุด)", tot(tn / 0.864)], ["t-test (ถ้าข้อมูลแจกแจงปกติ)", tot(tn)]] },
        textTh: `การคำนวณขนาดตัวอย่างสำหรับการเปรียบเทียบ 2 กลุ่มอิสระด้วยสถิติ Mann-Whitney U test ใช้สูตรของ Noether (1987) โดยคาดว่า${srcTh} อัตราส่วนกลุ่มที่ 1 ต่อกลุ่มที่ 2 เท่ากับ ${ratioS(v.ratio)} ที่ระดับนัยสำคัญ ${numS(v.alpha)} (${sidedTh(v.sided)}) และอำนาจการทดสอบร้อยละ ${pctn(v.power)} ต้องใช้กลุ่มที่ 1 อย่างน้อย ${fmt(a)} คน และกลุ่มที่ 2 อย่างน้อย ${fmt(b)} คน รวม ${fmt(a + b)} คน`,
        textEn: `The sample size for comparing two independent groups with the Mann-Whitney U test was calculated using Noether's (1987) formula. Assuming ${srcEn}, an allocation ratio of ${ratioS(v.ratio)}, a ${sidedEn(v.sided)} significance level of ${numS(v.alpha)} and ${pctn(v.power)}% power, at least ${fmt(a)} participants in group 1 and ${fmt(b)} in group 2 are required (total ${fmt(a + b)}).`,
        note: Math.abs(s.ps - 0.5) > 0.3 ? "ขนาดอิทธิพลใหญ่มาก สูตร Noether อาจคลาดเคลื่อนเมื่อ P(X < Y) ห่างจาก 0.5 มาก ควรเทียบกับวิธีอื่นในแท็บเปรียบเทียบ" : null,
        formula: R`<p>\(c = n_1/N\), \(p'' = P(X \lt Y)\)</p>$$N = \frac{(Z_{\alpha}+Z_{1-\beta})^2}{12\,c(1-c)\,(p''-0.5)^2}$$<p>เมื่อระบุค่าเฉลี่ยและ SD จะแปลงโดยสมมติการแจกแจงปกติ</p>$$p'' = \Phi\!\left(\frac{\mu_2-\mu_1}{\sqrt{\sigma_1^2+\sigma_2^2}}\right)$$<p><b>วิธีเทียบ</b> ปรับจาก t-test ด้วย asymptotic relative efficiency (ARE)</p>$$n_{MW} = \frac{n_{t}}{ARE},\quad ARE = 3/\pi \approx 0.955$$`,
        refs: ["Noether GE. Sample size determination for some common nonparametric tests. J Am Stat Assoc. 1987;82(398):645-7.", "Hodges JL Jr, Lehmann EL. The efficiency of some nonparametric competitors of the t-test. Ann Math Stat. 1956;27(2):324-35."]
      };
    },
    curve: curvePower
  });

  register("krejcie", {
    title: "Krejcie & Morgan",
    subtitle: "ขนาดตัวอย่างสำหรับงานสำรวจเมื่อทราบจำนวนประชากร ตามสูตรและตารางของ Krejcie & Morgan (1970)",
    fields: [
      num("N", "จำนวนประชากร (N)", 1000, 2, 1e9, 10), num("P", "สัดส่วนที่คาดในประชากร (P)", 0.5, 0.01, 0.99, 0.05), num("d", "ความคลาดเคลื่อนที่ยอมรับได้ (d)", 0.05, 0.005, 0.3, 0.01),
      hint("ตารางต้นฉบับใช้ P = 0.50 และ d = 0.05"),
      select("chi", "ระดับความเชื่อมั่น (χ², df = 1)", [["95% (χ² = 3.841)", "3.841"], ["90% (χ² = 2.706)", "2.706"], ["99% (χ² = 6.635)", "6.635"]])
    ],
    cap: v => v.N,                                                                   // จำนวนที่เก็บรวม dropout ไม่เกินจำนวนประชากร
    size(v) {
      need(Number.isInteger(v.N), "จำนวนประชากรต้องเป็นจำนวนเต็ม");
      const raw = krejcie(v.N, v.P, v.d, v.chi);
      return { groups: [{ th: "ทั้งหมด", en: "participants", n: Math.min(up(raw), v.N) }], raw };
    },
    report(v, s) {
      const n = s.groups[0].n, conf = { 3.841: 95, 2.706: 90, 6.635: 99 }[v.chi], std = v.P === 0.5 && v.d === 0.05 && v.chi === 3.841;
      const n0 = S.qnorm(1 - (1 - conf / 100) / 2) ** 2 * v.P * (1 - v.P) / v.d ** 2, tbl = Math.round(s.raw);
      return {
        method: "Krejcie & Morgan (1970)", extraBox: ["สัดส่วนของประชากร", fx(n / v.N * 100, 1) + "%", `จากประชากร ${fmt(v.N)} คน`],
        params: [["Population (N)", fmt(v.N)], ["Population proportion (P)", numS(v.P)], ["Degree of accuracy (d)", numS(v.d)], ["Confidence level", conf + "%"], ["Chi-square (df = 1)", numS(v.chi)], ["Unrounded n", fmt(s.raw, 2)]],
        compare: { head: ["Method", "Required n"], rows: [["Krejcie & Morgan (ใช้รายงาน)", fmt(n)], ["Cochran + finite population correction", fmt(up(n0 / (1 + (n0 - 1) / v.N)))]].concat(conf === 95 ? [["Taro Yamane (p = 0.5)", fmt(up(v.N / (1 + v.N * v.d ** 2)))]] : []) },
        textTh: `การกำหนดขนาดกลุ่มตัวอย่างใช้สูตรของ Krejcie และ Morgan (1970) จากประชากรจำนวน ${fmt(v.N)} คน กำหนดสัดส่วนของลักษณะที่สนใจในประชากรเท่ากับ ${numS(v.P)} ความคลาดเคลื่อนที่ยอมรับได้ ${numS(v.d)} และระดับความเชื่อมั่นร้อยละ ${conf} (χ² = ${numS(v.chi)}) ได้ขนาดกลุ่มตัวอย่างอย่างน้อย ${fmt(n)} คน`,
        textEn: `The sample size was determined using the formula of Krejcie and Morgan (1970) for a population of ${fmt(v.N)}. With a population proportion of ${numS(v.P)}, a degree of accuracy of ${numS(v.d)} and a ${conf}% confidence level (chi-square = ${numS(v.chi)}), a minimum of ${fmt(n)} participants is required.`,
        note: std && tbl !== n ? `ตารางต้นฉบับปัดเศษแบบปกติ จึงแสดง ${fmt(tbl)} คน ส่วนเว็บนี้ปัดขึ้นเสมอ ได้ ${fmt(n)} คน ทั้งสองค่าใช้อ้างอิงสูตรเดียวกันได้` : null,
        formula: R`$$s = \frac{\chi^2\,N\,P(1-P)}{d^2(N-1)+\chi^2\,P(1-P)}$$<p>s = ขนาดตัวอย่าง, \(\chi^2\) = ค่าไคสแควร์ที่ df = 1, N = จำนวนประชากร, P = สัดส่วนในประชากร, d = ความคลาดเคลื่อน</p>`,
        refs: ["Krejcie RV, Morgan DW. Determining sample size for research activities. Educ Psychol Meas. 1970;30(3):607-10."]
      };
    },
    curve(v) {
      const lo = Math.max(2, Math.round(v.N * 0.1)), hi = v.N * 3;
      return { key: "N", x: [...new Set(Array.from({ length: 60 }, (_, i) => Math.round(lo + (hi - lo) * i / 59)))], xlab: "จำนวนประชากร (N)", xfmt: x => fmt(x), tab: "กราฟ n กับจำนวนประชากร" };
    }
  });
})(typeof window !== "undefined" ? window : globalThis);
