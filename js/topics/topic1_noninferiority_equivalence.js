/* =============================================================================
 * หัวข้อ 1 — Non-inferiority / Equivalence (ค่าเฉลี่ย และ สัดส่วน)
 * ========================================================================== */
(function (root) {
  "use strict";
  const T = (typeof module !== "undefined" && module.exports) ? require("./common.js") : root.Topics;
  const { S, up, fmt, pct, numS, pctn, fx, need, zAlpha, sidedTh, sidedEn, ratioS, num, select, hint, when, ALPHA, SIDED, POWER, CONF, findN, twoGroups, total, nTtest, curvePower, register } = T;
  const R = String.raw;

  // eps = ผลต่างจริงที่คาด (กลุ่มใหม่ − กลุ่มควบคุม), delta = ขอบเขต (> 0), ratio = n ใหม่ / n ควบคุม; คืนค่า n กลุ่มควบคุม
  const gapOf = (eps, delta, better) => delta + (better === "high" ? eps : -eps);
  function niMean(eps, sd, delta, alpha, power, ratio, type, better) {                // t-test / TOST (non-central t)
    const parts = nc => { const nt = Math.ceil(nc * ratio), df = nc + nt - 2; return { se: sd * Math.sqrt(1 / nc + 1 / nt), df, tc: S.qt(1 - alpha, df) }; };
    if (type === "ni") return findN(nc => { const a = parts(nc); return S.ptNC(a.tc, a.df, gapOf(eps, delta, better) / a.se, false); }, power);
    return findN(nc => { const a = parts(nc); return Math.max(0, S.ptNC(-a.tc, a.df, (eps - delta) / a.se) - S.ptNC(a.tc, a.df, (eps + delta) / a.se)); }, power);
  }
  function niZ(eps, v1, delta, alpha, power, type, better) {                          // สูตรประมาณ Z; v1 = ความแปรปรวนรวม
    const za = S.qnorm(1 - alpha);
    if (type === "ni") return (za + S.qnorm(power)) ** 2 * v1 / gapOf(eps, delta, better) ** 2;
    return findN(n => { const se = Math.sqrt(v1 / n); return S.pnorm((delta - eps) / se - za) + S.pnorm((delta + eps) / se - za) - 1; }, power);
  }
  function niFM(pT, pC, delta, alpha, power, ratio, better) {                         // Farrington–Manning (restricted MLE)
    const s0 = better === "high" ? -delta : delta, th = 1 / ratio, a = 1 + th, b = -(1 + th + pT + th * pC + s0 * (th + 2));
    const c = s0 * s0 + s0 * (2 * pT + th + 1) + pT + th * pC, d = -pT * s0 * (1 + s0);
    const v = b ** 3 / (27 * a ** 3) - b * c / (6 * a * a) + d / (2 * a), u = (v >= 0 ? 1 : -1) * Math.sqrt(b * b / (9 * a * a) - c / (3 * a));
    const w = (Math.PI + Math.acos(Math.max(-1, Math.min(1, v / u ** 3)))) / 3, p1 = 2 * u * Math.cos(w) - b / (3 * a), p2 = p1 - s0;
    const V = (x, y) => x * (1 - x) + y * (1 - y) / th;
    return (S.qnorm(1 - alpha) * Math.sqrt(V(p1, p2)) + S.qnorm(power) * Math.sqrt(V(pT, pC))) ** 2 / (pT - pC - s0) ** 2 / ratio;
  }

  register("ni", {
    title: "Non-inferiority / Equivalence",
    subtitle: "แสดงว่าการรักษาใหม่ไม่ด้อยกว่า หรือสมมูลกับการรักษามาตรฐาน ภายในขอบเขต (margin) ที่กำหนดไว้ล่วงหน้า",
    fields: [
      select("type", "วัตถุประสงค์", [["ไม่ด้อยกว่า (Non-inferiority)", "ni"], ["สมมูล (Equivalence, TOST)", "eq"]]),
      select("outcome", "ชนิดผลลัพธ์", [["สัดส่วน / ร้อยละ (Proportion)", "prop"], ["ค่าเฉลี่ย (Mean)", "mean"]]),
      when(v => v.type === "ni", select("better", "ผลลัพธ์ที่ดีคือ", [["ค่ายิ่งมากยิ่งดี เช่น อัตราหาย", "high"], ["ค่ายิ่งน้อยยิ่งดี เช่น อัตราแทรกซ้อน", "low"]])),
      when(v => v.outcome === "prop", num("pc", "สัดส่วนที่คาดในกลุ่มควบคุม (pC)", 0.85, 0.001, 0.999, 0.01), num("pt", "สัดส่วนที่คาดในกลุ่มใหม่ (pT)", 0.85, 0.001, 0.999, 0.01),
        num("dp", "ขอบเขต (margin, δ) เป็นผลต่างสัดส่วน", 0.1, 0.001, 0.9, 0.01)),
      when(v => v.outcome === "mean", num("eps", "ผลต่างค่าเฉลี่ยที่คาด (ใหม่ − ควบคุม)", 0), num("sd", "ส่วนเบี่ยงเบนมาตรฐานร่วม (SD)", 10, 0.000001),
        num("dm", "ขอบเขต (margin, δ) หน่วยเดียวกับข้อมูล", 5, 0.000001)),
      hint("กรอก margin เป็นค่าบวก และต้องมีเหตุผลทางคลินิกรองรับ ถ้าไม่มีข้อมูล มักสมมติว่าสองกลุ่มให้ผลเท่ากัน"),
      num("ratio", "อัตราส่วน n กลุ่มใหม่ ต่อ กลุ่มควบคุม", 1, 0.1, 10, 0.5),
      select("alpha", "ระดับนัยสำคัญทางเดียว (α)", [["0.025", "0.025"], ["0.05", "0.05"], ["0.01", "0.01"]]),
      hint("Non-inferiority มักใช้ 0.025 ทางเดียว (CI 95%) ส่วน Equivalence มักใช้ 0.05 ต่อข้าง (CI 90%)"), POWER
    ],
    size(v) {
      const prop = v.outcome === "prop", eps = prop ? v.pt - v.pc : v.eps, delta = prop ? v.dp : v.dm, be = v.better;
      const v1 = prop ? v.pc * (1 - v.pc) + v.pt * (1 - v.pt) / v.ratio : v.sd ** 2 * (1 + 1 / v.ratio);
      if (v.type === "eq") need(Math.abs(eps) < delta, `ผลต่างที่คาด (${numS(eps)}) ต้องอยู่ภายในขอบเขต ±${numS(delta)} จึงจะสรุปว่าสมมูลได้`);
      else need(gapOf(eps, delta, be) > 1e-9, "กลุ่มใหม่ที่คาดไว้แย่กว่ากลุ่มควบคุมเกินขอบเขต δ จึงไม่มีทางสรุปว่าไม่ด้อยกว่าได้");
      const z = niZ(eps, v1, delta, v.alpha, v.power, v.type, be), main = prop ? z : niMean(eps, v.sd, delta, v.alpha, v.power, v.ratio, v.type, be), g = twoGroups(main, v.ratio);
      return { groups: [{ th: "กลุ่มควบคุม", en: "control group", n: g[0] }, { th: "กลุ่มใหม่", en: "new treatment group", n: g[1] }], z, eps, delta, v1 };
    },
    report(v, s) {
      const ni = v.type === "ni", prop = v.outcome === "prop", be = v.better, [a, b] = s.groups.map(g => g.n), tot = n => fmt(total(n, v.ratio));
      const rows = prop ? [["Wald (unpooled) — ใช้รายงาน", tot(s.z)]] : [["t-test (non-central t) — ใช้รายงาน", fmt(a + b)], ["สูตรประมาณ Z", tot(s.z)]];
      if (prop && ni) rows.push(["Farrington–Manning (score test)", tot(niFM(v.pt, v.pc, v.dp, v.alpha, v.power, v.ratio, be))]);
      if (prop && !ni) rows.push(["Chow et al. (สูตรปิด, อนุรักษ์นิยม)", tot((S.qnorm(1 - v.alpha) + S.qnorm(1 - (1 - v.power) / 2)) ** 2 * s.v1 / (v.dp - Math.abs(s.eps)) ** 2)]);
      const asTh = prop ? `สัดส่วนของผลลัพธ์ในกลุ่มควบคุมและกลุ่มใหม่เท่ากับร้อยละ ${pctn(v.pc)} และ ${pctn(v.pt)} ตามลำดับ` : `ผลต่างค่าเฉลี่ยระหว่างกลุ่มเท่ากับ ${numS(v.eps)} และส่วนเบี่ยงเบนมาตรฐานเท่ากับ ${numS(v.sd)}`;
      const asEn = prop ? `expected proportions of ${pctn(v.pc)}% in the control group and ${pctn(v.pt)}% in the new treatment group` : `an expected mean difference of ${numS(v.eps)} and a common standard deviation of ${numS(v.sd)}`;
      const mgTh = prop ? `ร้อยละ ${pctn(s.delta)}` : numS(s.delta), mgEn = prop ? `${pctn(s.delta)} percentage points` : numS(s.delta), pm = ni ? "" : "±";
      const few = prop && Math.min(v.pc * a, (1 - v.pc) * a, v.pt * b, (1 - v.pt) * b) < 5, favours = ni && prop && (be === "high" ? v.pt > v.pc : v.pt < v.pc);
      return {
        method: (ni ? "Non-inferiority" : "Equivalence (TOST)") + (prop ? ", 2 proportions" : ", 2 means (t-test)"),
        params: [["Objective", ni ? "Non-inferiority" : "Equivalence (TOST)"]].concat(ni ? [["Better outcome", be === "high" ? "Higher" : "Lower"]] : [],
          prop ? [["Control proportion (pC)", numS(v.pc)], ["New treatment proportion (pT)", numS(v.pt)]] : [["Expected mean difference", numS(v.eps)], ["SD", numS(v.sd)]],
          [["Margin (δ)", numS(s.delta)], ["One-sided α", numS(v.alpha)], ["Power", pct(v.power)], ["Allocation (control:new)", ratioS(v.ratio)]]),
        compare: { head: ["Method", "Total N"], rows },
        textTh: `การคำนวณขนาดตัวอย่างเพื่อทดสอบ${ni ? "ความไม่ด้อยกว่า (non-inferiority)" : "ความสมมูล (equivalence) ด้วยวิธี two one-sided tests (TOST)"} กำหนดขอบเขต (margin) ${pm}${mgTh} โดยคาดว่า${asTh} ที่ระดับนัยสำคัญทางเดียว ${numS(v.alpha)}${ni ? "" : " ต่อข้าง"} และอำนาจการทดสอบร้อยละ ${pctn(v.power)} อัตราส่วนกลุ่มควบคุมต่อกลุ่มใหม่ ${ratioS(v.ratio)} ต้องใช้กลุ่มควบคุมอย่างน้อย ${fmt(a)} คน และกลุ่มใหม่อย่างน้อย ${fmt(b)} คน รวม ${fmt(a + b)} คน`,
        textEn: `The sample size was calculated to demonstrate ${ni ? "non-inferiority" : "equivalence using two one-sided tests (TOST)"} with a margin of ${pm}${mgEn}. Assuming ${asEn}, a one-sided significance level of ${numS(v.alpha)}${ni ? "" : " for each test"}, ${pctn(v.power)}% power and a control-to-new allocation ratio of ${ratioS(v.ratio)}, at least ${fmt(a)} participants in the control group and ${fmt(b)} in the new treatment group are required (total ${fmt(a + b)}).`,
        note: few ? "จำนวนเหตุการณ์ที่คาดในบางกลุ่มน้อยกว่า 5 ราย สูตรประมาณแบบปกติอาจคลาดเคลื่อน ควรปรึกษานักสถิติเรื่องวิธี exact"
          : favours ? "กำหนดให้กลุ่มใหม่ดีกว่ากลุ่มควบคุม ทำให้ขนาดตัวอย่างลดลงมาก ควรมีหลักฐานรองรับสมมติฐานนี้" : null,
        formula: R`<p><b>Non-inferiority</b> (ε = กลุ่มใหม่ − กลุ่มควบคุม, k = อัตราส่วน n ใหม่ต่อควบคุม, กรณีค่ามากดีกว่า)</p>` +
          (prop ? R`$$n_C = \frac{(Z_{1-\alpha}+Z_{1-\beta})^2}{(\varepsilon+\delta)^2}\left[p_C(1-p_C)+\frac{p_T(1-p_T)}{k}\right]$$`
            : R`$$n_C \approx \frac{(Z_{1-\alpha}+Z_{1-\beta})^2\,\sigma^2\,(1+1/k)}{(\varepsilon+\delta)^2}$$<p>ค่าที่รายงานหาจาก non-central t distribution โดยตรง จึงมากกว่าสูตรประมาณเล็กน้อย</p>`) +
          R`<p>กรณีค่าน้อยดีกว่า แทน \(\varepsilon\) ด้วย \(-\varepsilon\)</p><p><b>Equivalence (TOST)</b> หา n ที่น้อยที่สุดซึ่งให้ power ตามกำหนด</p>` +
          R`$$1-\beta = \Phi\!\left(\frac{\delta-\varepsilon}{SE}-Z_{1-\alpha}\right)+\Phi\!\left(\frac{\delta+\varepsilon}{SE}-Z_{1-\alpha}\right)-1$$`,
        refs: ["Chow SC, Shao J, Wang H, Lokhnygina Y. Sample Size Calculations in Clinical Research. 3rd ed. Boca Raton: CRC Press; 2018.",
          prop ? "Farrington CP, Manning G. Test statistics and sample size formulae for comparative binomial trials with null hypothesis of non-zero risk difference or non-unity relative risk. Stat Med. 1990;9(12):1447-54."
            : "Julious SA. Sample sizes for clinical trials with normal data. Stat Med. 2004;23(12):1921-86.",
          "Piaggio G, Elbourne DR, Pocock SJ, Evans SJW, Altman DG. Reporting of noninferiority and equivalence randomized trials: extension of the CONSORT 2010 statement. JAMA. 2012;308(24):2594-604."]
      };
    },
    curve: curvePower
  });
})(typeof window !== "undefined" ? window : globalThis);
