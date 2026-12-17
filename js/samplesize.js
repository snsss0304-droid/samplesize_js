/* =============================================================================
 * samplesize.js — สูตรคำนวณขนาดตัวอย่างทั้งหมด (แปลงจากเวอร์ชัน R ที่ตรวจสอบแล้ว)
 * ทุกฟังก์ชันคืน object ที่มี n (ยังไม่ปัดเศษ) และรายละเอียดประกอบ
 * ========================================================================== */
(function (root) {
  "use strict";
  const S = (typeof module !== "undefined" && module.exports) ? require("./stats.js") : root.Stats;
  const { qnorm, pnorm, qt, pt, qf, pchisq, qchisq, qbeta, lgamma, uniroot, rootUp, ptNC, pfNC, pchisqNC } = S;

  const zq = conf => qnorm(1 - (1 - conf) / 2);
  const ESh = (p1, p2) => 2 * Math.asin(Math.sqrt(p1)) - 2 * Math.asin(Math.sqrt(p2));
  function ESw2(P) { // P: 2D array
    const rs = P.map(r => r.reduce((a, b) => a + b, 0));
    const cs = P[0].map((_, j) => P.reduce((a, r) => a + r[j], 0));
    let s = 0;
    for (let i = 0; i < P.length; i++) for (let j = 0; j < P[0].length; j++) {
      const p0 = rs[i] * cs[j]; s += (P[i][j] - p0) ** 2 / p0;
    }
    return Math.sqrt(s);
  }

  // หาค่า n (ต่อเนื่อง) ที่ทำให้ width(n) = target สำหรับ width ที่ลดลงตาม n
  function solveN(wf, target, lower = 2, upper = 1e7) {
    const g = n => wf(n) - target;
    if (g(lower) <= 0) return lower;
    if (g(upper) > 0) return NaN;
    return uniroot(g, lower, upper, 1e-8);
  }
  function searchIntN(cond, from = 2, to = 20000) {
    for (let n = from; n <= to; n++) if (cond(n)) return n;
    return NaN;
  }

  // ---------------- power (สูตรเดียวกับแพ็กเกจ pwr) ----------------
  function tPower(df, ncp, sig, alt) {
    if (alt === "two.sided") { const q = qt(sig / 2, df, false); return ptNC(q, df, ncp, false) + ptNC(-q, df, ncp); }
    if (alt === "greater") return ptNC(qt(sig, df, false), df, ncp, false);
    return ptNC(qt(sig, df), df, ncp);
  }
  function pwTn(d, sig, power, type, alt) {
    const ts = type === "two.sample" ? 2 : 1;
    return rootUp(n => tPower((n - 1) * ts, Math.sqrt(n / ts) * d, sig, alt) - power, 2 + 1e-10, 1000);
  }
  function pwT2nN1(d, r, sig, power, alt) {
    return rootUp(n1 => tPower(n1 + r * n1 - 2, d / Math.sqrt(1 / n1 + 1 / (r * n1)), sig, alt) - power,
      Math.max(2, 2 / r) + 1e-6, 1000);
  }
  function pwAnovaN(k, f, sig, power) {
    return rootUp(n => { const d1 = k - 1, d2 = (n - 1) * k;
      return pfNC(qf(sig, d1, d2, false), d1, d2, k * n * f * f, false) - power; }, 2 + 1e-10, 1000);
  }
  function pwChisqN(w, df, sig, power) {
    const crit = qchisq(sig, df, false);
    return rootUp(N => pchisqNC(crit, df, N * w * w, false) - power, 1 + 1e-10, 1000);
  }
  function pwPn(h, sig, power, alt) {
    let f;
    if (alt === "two.sided") { const z = qnorm(sig / 2, false); f = n => pnorm(h * Math.sqrt(n) - z) + pnorm(-h * Math.sqrt(n) - z); }
    else if (alt === "greater") f = n => pnorm(h * Math.sqrt(n) - qnorm(sig, false));
    else f = n => pnorm(-h * Math.sqrt(n) - qnorm(sig, false));
    return rootUp(n => f(n) - power, 1e-6, 1000);
  }
  function pwRn(r, sig, power, alt) {
    const f = n => {
      if (alt === "two.sided") {
        const ttt = qt(sig / 2, n - 2, false), rc = Math.sqrt(ttt * ttt / (ttt * ttt + n - 2));
        const zr = Math.atanh(r) + r / (2 * (n - 1)), zrc = Math.atanh(rc);
        return pnorm((zr - zrc) * Math.sqrt(n - 3)) + pnorm((-zr - zrc) * Math.sqrt(n - 3));
      }
      const rr = alt === "less" ? -r : r;
      const ttt = qt(sig, n - 2, false), rc = Math.sqrt(ttt * ttt / (ttt * ttt + n - 2));
      const zr = Math.atanh(rr) + rr / (2 * (n - 1)), zrc = Math.atanh(rc);
      return pnorm((zr - zrc) * Math.sqrt(n - 3));
    };
    return rootUp(n => f(n) - power, 4, 1000);
  }

  // ---------------- 1) survey ----------------
  function survey(formula, p, e, conf, N) {
    const z = zq(conf), n0 = z * z * p * (1 - p) / (e * e);
    const n = formula === "cochran_inf" ? n0 : formula === "cochran_fin" ? n0 / (1 + (n0 - 1) / N) : N / (1 + N * e * e);
    return { n, n0, z };
  }

  // ---------------- 2) single proportion precision ----------------
  function propCI(p, n, conf, method) {
    const z = zq(conf), a = 1 - conf, x = n * p;
    if (method === "wald") { const h = z * Math.sqrt(p * (1 - p) / n); return [p - h, p + h]; }
    if (method === "wilson") {
      const ctr = (x + z * z / 2) / (n + z * z), h = z / (n + z * z) * Math.sqrt(n * p * (1 - p) + z * z / 4);
      return [ctr - h, ctr + h];
    }
    if (method === "agresti-coull") {
      const nt = n + z * z, ptl = (x + z * z / 2) / nt, h = z * Math.sqrt(ptl * (1 - ptl) / nt);
      return [ptl - h, ptl + h];
    }
    return [qbeta(a / 2, x, n - x + 1), qbeta(1 - a / 2, x + 1, n - x)];
  }
  function propPrecision(p, width, conf, method) {
    const wf = n => { const c = propCI(p, n, conf, method); return c[1] - c[0]; };
    const n = solveN(wf, width, 1.0001);
    const ci = propCI(p, Math.ceil(n), conf, method);
    return { n, lwr: ci[0], upr: ci[1], widthFun: wf, z: zq(conf) };
  }

  // ---------------- 3) mean precision ----------------
  function meanPrecision(sd, width, conf) {
    const wf = n => 2 * qt(1 - (1 - conf) / 2, n - 1) * sd / Math.sqrt(n);
    const n = solveN(wf, width, 2);
    return { n, widthFun: wf, nZ: (2 * zq(conf) * sd / width) ** 2 };
  }

  // ---------------- 4) two-group precision ----------------
  function rdCI(p1, p2, n1, r, conf, method) {
    const n2 = r * n1, d = p1 - p2, z = zq(conf);
    if (method === "wald") { const h = z * Math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2); return [d - h, d + h]; }
    const w1 = propCI(p1, n1, conf, "wilson"), w2 = propCI(p2, n2, conf, "wilson");
    return [d - Math.sqrt((p1 - w1[0]) ** 2 + (w2[1] - p2) ** 2), d + Math.sqrt((w1[1] - p1) ** 2 + (p2 - w2[0]) ** 2)];
  }
  function orCI(p1, p2, n1, r, conf) {
    const n2 = r * n1, z = zq(conf), lor = Math.log(p1 / (1 - p1) / (p2 / (1 - p2)));
    const se = Math.sqrt(1 / (n1 * p1) + 1 / (n1 * (1 - p1)) + 1 / (n2 * p2) + 1 / (n2 * (1 - p2)));
    return [Math.exp(lor - z * se), Math.exp(lor + z * se)];
  }
  function mdCI(delta, sd1, sd2, n1, r, conf) {
    const n2 = r * n1, se = Math.sqrt(sd1 * sd1 / n1 + sd2 * sd2 / n2), tq = qt(1 - (1 - conf) / 2, n1 + n2 - 2);
    return [delta - tq * se, delta + tq * se];
  }
  function twoPrecision(type, width, r, conf, o) {
    const cif = type === "rd" ? n1 => rdCI(o.p1, o.p2, n1, r, conf, o.method)
      : type === "or" ? n1 => orCI(o.p1, o.p2, n1, r, conf)
        : n1 => mdCI(o.delta, o.sd1, o.sd2, n1, r, conf);
    const wf = n1 => { const c = cif(n1); return c[1] - c[0]; };
    const n1 = solveN(wf, width, 2);
    const ci = cif(Math.ceil(n1));
    const est = type === "rd" ? o.p1 - o.p2 : type === "or" ? (o.p1 / (1 - o.p1)) / (o.p2 / (1 - o.p2)) : o.delta;
    return { n: n1, n1, n2: r * n1, lwr: ci[0], upr: ci[1], widthFun: wf, est };
  }

  // ---------------- 5) means tests ----------------
  function meansTest(test, es, alpha, power, k, alt, r) {
    if (test === "anova") return { n: pwAnovaN(k, es, alpha, power) };
    if (test === "two_sample" && r !== 1) return { n: pwT2nN1(es, r, alpha, power, alt) };
    const type = test === "two_sample" ? "two.sample" : test === "paired" ? "paired" : "one.sample";
    return { n: pwTn(es, alpha, power, type, alt) };
  }

  // ---------------- 6) single proportion test ----------------
  // pmf ของ binomial ในรูปที่ไม่ underflow + ผลรวมสะสมทั้งสองด้าน
  function binomTables(n, p) {
    const lp = Math.log(p), lq = Math.log1p(-p), lnf = lgamma(n + 1);
    const pmf = new Float64Array(n + 1);
    for (let x = 0; x <= n; x++) pmf[x] = Math.exp(lnf - lgamma(x + 1) - lgamma(n - x + 1) + x * lp + (n - x) * lq);
    const L = new Float64Array(n + 1), U = new Float64Array(n + 2); // L[x]=P(X<=x), U[x]=P(X>=x)
    let s = 0; for (let x = 0; x <= n; x++) { s += pmf[x]; L[x] = s; }
    s = 0; for (let x = n; x >= 0; x--) { s += pmf[x]; U[x] = s; }
    U[n + 1] = 0;
    return { pmf, L, U };
  }
  function binomPower(n, p0, p1, alpha, alt) {
    const T0 = binomTables(n, p0), T1 = binomTables(n, p1);
    const firstUp = lim => { for (let x = 0; x <= n; x++) if (T0.U[x] <= lim) return x; return null; };
    const lastLow = lim => { let r = null; for (let x = 0; x <= n; x++) if (T0.L[x] <= lim) r = x; return r; };
    if (alt === "greater") { const cu = firstUp(alpha); return cu === null ? { power: 0, alpha: 0 } : { power: T1.U[cu], alpha: T0.U[cu] }; }
    if (alt === "less") { const cl = lastLow(alpha); return cl === null ? { power: 0, alpha: 0 } : { power: T1.L[cl], alpha: T0.L[cl] }; }
    const cl = lastLow(alpha / 2), cu = firstUp(alpha / 2);
    let pw = 0, al = 0;
    if (cl !== null) { pw += T1.L[cl]; al += T0.L[cl]; }
    if (cu !== null) { pw += T1.U[cu]; al += T0.U[cu]; }
    return { power: pw, alpha: al };
  }
  function binomTostPower(n, p0, delta, p1, alpha) {
    const pL = p0 - delta, pU = p0 + delta;
    const TL = binomTables(n, pL), TU = binomTables(n, pU), T1 = binomTables(n, p1);
    let cL = null; for (let x = 0; x <= n; x++) if (TL.U[x] <= alpha) { cL = x; break; }
    let cU = null; for (let x = 0; x <= n; x++) if (TU.L[x] <= alpha) cU = x;
    if (cL === null || cU === null || cL > cU) return { power: 0, alpha: 0 };
    const between = T => { let s = 0; for (let x = cL; x <= cU; x++) s += T.pmf[x]; return s; };
    return { power: between(T1), alpha: Math.max(between(TL), between(TU)) };
  }
  function onePropTest(p0, p1, alpha, power, alt, delta) {
    if (alt === "equivalence") {
      const nEx = searchIntN(n => binomTostPower(n, p0, delta, p1, alpha).power >= power, 5);
      const pa = binomTostPower(nEx, p0, delta, p1, alpha);
      const hL = Math.abs(ESh(p1, p0 - delta)), hU = Math.abs(ESh(p1, p0 + delta));
      const pos = Math.abs(p1 - p0) < 1e-9 ? 1 - (1 - power) / 2 : power;
      const nH = ((qnorm(1 - alpha) + qnorm(pos)) / Math.min(hL, hU)) ** 2;
      return { n: nEx, nExact: nEx, nH, h: Math.min(hL, hU), achievedPower: pa.power, achievedAlpha: pa.alpha };
    }
    const h = ESh(p1, p0), nH = pwPn(h, alpha, power, alt);
    const nEx = searchIntN(n => binomPower(n, p0, p1, alpha, alt).power >= power, 2);
    const pa = binomPower(nEx, p0, p1, alpha, alt);
    return { n: nEx, nExact: nEx, nH, h, achievedPower: pa.power, achievedAlpha: pa.alpha };
  }

  // ---------------- 7) two proportions ----------------
  function fmRmle(p1, p2, d0, r) {
    const th = r, a = 1 + th, b = -(1 + th + p1 + th * p2 + d0 * (th + 2));
    const cc = d0 * d0 + d0 * (2 * p1 + th + 1) + p1 + th * p2, d = -p1 * d0 * (1 + d0);
    const v = (b / (3 * a)) ** 3 - (b * cc) / (6 * a * a) + d / (2 * a);
    let u = Math.sign(v) * Math.sqrt((b / (3 * a)) ** 2 - cc / (3 * a));
    if (u === 0) u = 1e-12;
    const w = (Math.PI + Math.acos(Math.min(Math.max(v / u ** 3, -1), 1))) / 3;
    const p1t = 2 * u * Math.cos(w) - b / (3 * a);
    return [p1t, p1t - d0];
  }
  function twoPropTest(p1, p2, alpha, power, r, alt, delta) {
    const q1 = 1 - p1, q2 = 1 - p2;
    if (alt === "equivalence") {
      const dt = p1 - p2, pos = Math.abs(dt) < 1e-9 ? 1 - (1 - power) / 2 : power;
      const za = qnorm(1 - alpha), zb = qnorm(pos), v1 = p1 * q1 + p2 * q2 / r;
      const side = (d0, num) => { const t = fmRmle(p1, p2, d0, r), v0 = t[0] * (1 - t[0]) + t[1] * (1 - t[1]) / r;
        return ((za * Math.sqrt(v0) + zb * Math.sqrt(v1)) / num) ** 2; };
      const nFM = Math.max(side(-delta, dt + delta), side(delta, delta - dt));
      const nUn = (za + zb) ** 2 * v1 / Math.min(delta - dt, delta + dt) ** 2;
      return { n: nFM, nPrimary: nFM, nSecondary: nUn };
    }
    const za = alt === "two.sided" ? qnorm(1 - alpha / 2) : qnorm(1 - alpha), zb = qnorm(power);
    const D = Math.abs(p1 - p2), pbar = (p1 + r * p2) / (1 + r), qbar = 1 - pbar;
    const nNoCC = (za * Math.sqrt((1 + 1 / r) * pbar * qbar) + zb * Math.sqrt(p1 * q1 + p2 * q2 / r)) ** 2 / D ** 2;
    const nCC = nNoCC / 4 * (1 + Math.sqrt(1 + 2 * (r + 1) / (nNoCC * r * D))) ** 2;
    const h = ESh(p1, p2), nH = ((za + zb) / h) ** 2 * (1 + 1 / r);
    return { n: nCC, nPrimary: nCC, nSecondary: nH, nNoCC, h };
  }

  // ---------------- 8) chi-square ----------------
  const chisq = (w, df, alpha, power) => ({ n: pwChisqN(w, df, alpha, power) });
  function wFrom2x2(p1, p0, r) {
    const g1 = 1 / (1 + r), g2 = r / (1 + r);
    return ESw2([[g1 * p1, g1 * (1 - p1)], [g2 * p0, g2 * (1 - p0)]]);
  }

  // ---------------- 9) correlation ----------------
  const corTest = (r, alpha, power, alt) => ({ n: pwRn(r, alpha, power, alt) });
  function corCI(r, n, conf, method) {
    const z = zq(conf), zr = Math.atanh(r);
    const se = method === "pearson" ? 1 / Math.sqrt(n - 3) : method === "spearman" ? Math.sqrt((1 + r * r / 2) / (n - 3)) : Math.sqrt(0.437 / (n - 4));
    return [Math.tanh(zr - z * se), Math.tanh(zr + z * se)];
  }
  function corPrecision(r, width, conf, method) {
    const wf = n => { const c = corCI(r, n, conf, method); return c[1] - c[0]; };
    const n = solveN(wf, width, method === "kendall" ? 4.0001 : 3.0001);
    const ci = corCI(r, Math.ceil(n), conf, method);
    return { n, lwr: ci[0], upr: ci[1], widthFun: wf };
  }

  // ---------------- 10) ICC ----------------
  function iccPrecision(rho, k, width, conf) {
    const z = zq(conf), A = (1 - rho) ** 2 * (1 + (k - 1) * rho) ** 2;
    const n = 8 * z * z * A / (k * (k - 1) * width * width) + 1;
    const wf = n => 2 * z * Math.sqrt(2 * A / (k * (k - 1) * (n - 1)));
    return { n, widthFun: wf, lwr: rho - width / 2, upr: rho + width / 2 };
  }
  function iccTest(rho0, rho1, k, alpha, power, sided) {
    const za = qnorm(1 - alpha / sided), zb = qnorm(power);
    const C0 = (1 + k * rho0 / (1 - rho0)) / (1 + k * rho1 / (1 - rho1));
    return { n: 1 + 2 * (za + zb) ** 2 * k / (Math.log(C0) ** 2 * (k - 1)), C0 };
  }

  // ---------------- 11) Cronbach ----------------
  function cronbCI(ca, k, n, conf) {
    const z = zq(conf), se = Math.sqrt(2 * k / ((k - 1) * (n - 2))), b = Math.log(1 - ca);
    return [1 - Math.exp(b + z * se), 1 - Math.exp(b - z * se)];
  }
  function cronbach(ca, k, width, conf) {
    const wf = n => { const c = cronbCI(ca, k, n, conf); return c[1] - c[0]; };
    const n = solveN(wf, width, 2.0001);
    const ci = cronbCI(ca, k, Math.ceil(n), conf);
    return { n, lwr: ci[0], upr: ci[1], widthFun: wf };
  }

  // ---------------- 12) diagnostic ----------------
  function sensSpec(metric, value, prev, width, conf, method) {
    const sub = propPrecision(value, width, conf, method);
    const frac = metric === "sens" ? prev : 1 - prev, nSub = Math.ceil(sub.n);
    const wf = ntot => { const c = propCI(value, ntot * frac, conf, method); return c[1] - c[0]; };
    return { n: nSub / frac, nSub, lwr: sub.lwr, upr: sub.upr, widthFun: wf, frac };
  }
  function aucSE(auc, n1, n2) {
    const q1 = auc / (2 - auc), q2 = 2 * auc * auc / (1 + auc);
    return Math.sqrt((auc * (1 - auc) + (n1 - 1) * (q1 - auc * auc) + (n2 - 1) * (q2 - auc * auc)) / (n1 * n2));
  }
  function aucCalc(auc, prev, width, conf) {
    const z = zq(conf), wf = n => 2 * z * aucSE(auc, n * prev, n * (1 - prev));
    const n = solveN(wf, width, Math.max(2 / prev, 2 / (1 - prev)) + 0.01);
    const se = aucSE(auc, Math.ceil(n) * prev, Math.ceil(n) * (1 - prev));
    return { n, n1: n * prev, n2: n * (1 - prev), lwr: auc - z * se, upr: Math.min(1, auc + z * se), widthFun: wf };
  }
  function lrCI(sens, spec, prev, n, conf, which) {
    const z = zq(conf), n1 = n * prev, n0 = n * (1 - prev);
    let lr, se;
    if (which === "pos") { lr = sens / (1 - spec); se = Math.sqrt((1 - sens) / (sens * n1) + spec / ((1 - spec) * n0)); }
    else { lr = (1 - sens) / spec; se = Math.sqrt(sens / ((1 - sens) * n1) + (1 - spec) / (spec * n0)); }
    return [Math.exp(Math.log(lr) - z * se), Math.exp(Math.log(lr) + z * se)];
  }
  function lrCalc(sens, spec, prev, width, conf, which) {
    const wf = n => { const c = lrCI(sens, spec, prev, n, conf, which); return c[1] - c[0]; };
    const n = solveN(wf, width, 2);
    const ci = lrCI(sens, spec, prev, Math.ceil(n), conf, which);
    const lr = which === "pos" ? sens / (1 - spec) : (1 - sens) / spec;
    return { n, lr, lwr: ci[0], upr: ci[1], widthFun: wf };
  }

  // ---------------- 13) ROC curves ----------------
  // 1 ROC เทียบ AUC = 0.5 : Obuchowski (สูตรเดียวกับ pROC::power.roc.test)
  function varThetaObuchowski(theta, kappa) {
    const A = qnorm(theta) * 1.414;
    return 0.0099 * Math.exp(-A * A / 2) * ((5 * A * A + 8) + (A * A + 8) / kappa);
  }
  function rocOne(auc, alpha, power, kappa, alt) {
    const za = qnorm(1 - (alt === "two.sided" ? alpha / 2 : alpha)), zb = qnorm(power);
    const v0 = 0.0792 * (1 + 1 / kappa), va = varThetaObuchowski(auc, kappa);
    const nCases = (za * Math.sqrt(v0) + zb * Math.sqrt(va)) ** 2 / (auc - 0.5) ** 2;
    return { n: nCases, nCases, nControls: kappa * nCases, v0, va };
  }
  // 2 ROC : Hanley & McNeil (1982, 1983) พร้อมสหสัมพันธ์ r สำหรับข้อมูลจับคู่
  function rocTwo(auc1, auc2, alpha, power, kappa, alt, paired, r) {
    const q = a => [a / (2 - a), 2 * a * a / (1 + a)];
    const [q11, q21] = q(auc1), [q12, q22] = q(auc2);
    const za = alt === "two.sided" ? qnorm(1 - alpha / 2) : qnorm(1 - alpha), zb = qnorm(power);
    const diff = Math.abs(auc1 - auc2);
    const varDiff = n => {
      const n0 = kappa * n;
      const v1 = (auc1 * (1 - auc1) + (n - 1) * (q11 - auc1 * auc1) + (n0 - 1) * (q21 - auc1 * auc1)) / (n * n0);
      const v2 = (auc2 * (1 - auc2) + (n - 1) * (q12 - auc2 * auc2) + (n0 - 1) * (q22 - auc2 * auc2)) / (n * n0);
      return paired ? v1 + v2 - 2 * r * Math.sqrt(v1 * v2) : v1 + v2;
    };
    const obj = n => diff / Math.sqrt(varDiff(n)) - (za + zb);
    let nCases;
    try { nCases = uniroot(obj, 2, 1e6, 1e-10); } catch (e) { nCases = NaN; }
    return { n: nCases, nCases, nControls: kappa * nCases };
  }

  const api = { rocOne, rocTwo, varThetaObuchowski, zq, ESh, ESw2, solveN, pwTn, pwT2nN1, pwAnovaN, pwChisqN, pwPn, pwRn, survey, propCI, propPrecision,
    meanPrecision, twoPrecision, meansTest, binomPower, binomTostPower, onePropTest, twoPropTest, chisq, wFrom2x2,
    corTest, corPrecision, iccPrecision, iccTest, cronbach, sensSpec, aucCalc, lrCalc };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SS = api;
})(typeof window !== "undefined" ? window : globalThis);
