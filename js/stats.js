/* =============================================================================
 * stats.js — ฟังก์ชันการแจกแจงความน่าจะเป็น (ไม่ใช้ไลบรารีภายนอก)
 * ตรวจเทียบกับ R แล้ว (ดู tests/)
 * ========================================================================== */
(function (root) {
  "use strict";
  const LN_SQRT_PI = 0.572364942924700087071713675677;
  const EPS = 2.220446049250313e-16;

  // ---------- log-gamma (Lanczos, g = 7) ----------
  const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    x -= 1;
    let a = LG[0];
    const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += LG[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }

  // ---------- normal ----------
  // Cody (1969) erfc-based, accurate to ~1e-16 relative in both tails
  function pnorm(x, lower = true) {
    const z = x / Math.SQRT2;
    const v = 0.5 * erfc(lower ? -z : z);
    return v;
  }
  function erfc(x) {
    // W. J. Cody rational Chebyshev approximations
    const ax = Math.abs(x);
    let r;
    if (ax < 0.5) {
      const t = x * x;
      const top = (((0.185777706184603153 * t + 3.16112374387056560) * t + 113.864154151050156) * t + 377.485237685302021) * t + 3209.37758913846947;
      const bot = (((t + 23.6012909523441209) * t + 244.024637934444173) * t + 1282.61652607737228) * t + 2844.23683343917062;
      return 1 - x * top / bot;
    }
    if (ax < 4) {
      const top = (((((((2.15311535474403846e-8 * ax + 0.564188496988670089) * ax + 8.88314979438837594) * ax + 66.1191906371416295) * ax + 298.635138197400131) * ax + 881.952221241769090) * ax + 1712.04761263407058) * ax + 2051.07837782607147) * ax + 1230.33935479799725;
      const bot = (((((((ax + 15.7449261107098347) * ax + 117.693950891312499) * ax + 537.181101862009858) * ax + 1621.38957456669019) * ax + 3290.79923573345963) * ax + 4362.61909014324716) * ax + 3439.36767414372164) * ax + 1230.33935480374942;
      r = Math.exp(-ax * ax) * top / bot;
    } else {
      const z = 1 / (ax * ax);
      const top = ((((0.0163153871373020978 * z + 0.305326634961232344) * z + 0.360344899949804439) * z + 0.125781726111229246) * z + 0.0160837851487422766) * z + 0.000658749161529837803;
      const bot = ((((z + 2.56852019228982242) * z + 1.87295284992346725) * z + 0.527905102951428412) * z + 0.0605183413124413191) * z + 0.00233520497626869185;
      r = Math.exp(-ax * ax) / ax * (0.564189583547756287 - z * top / bot);
    }
    return x < 0 ? 2 - r : r;
  }
  // Wichura AS241
  function qnorm(p, lower = true) {
    if (!lower) p = 1 - p;
    if (p <= 0) return -Infinity;
    if (p >= 1) return Infinity;
    const q = p - 0.5;
    let r, val;
    if (Math.abs(q) <= 0.425) {
      r = 0.180625 - q * q;
      return q * (((((((r * 2509.0809287301226727 + 33430.575583588128105) * r + 67265.770927008700853) * r + 45921.953931549871457) * r + 13731.693765509461125) * r + 1971.5909503065514427) * r + 133.14166789178437745) * r + 3.387132872796366608) /
        (((((((r * 5226.495278852545925 + 28729.085735721942674) * r + 39307.89580009271061) * r + 21213.794301586595867) * r + 5394.1960214247511077) * r + 687.1870074920579083) * r + 42.313330701600911252) * r + 1);
    }
    r = q < 0 ? p : 1 - p;
    r = Math.sqrt(-Math.log(r));
    if (r <= 5) {
      r -= 1.6;
      val = (((((((r * 7.7454501427834140764e-4 + 0.0227238449892691845833) * r + 0.24178072517745061177) * r + 1.27045825245236838258) * r + 3.64784832476320460504) * r + 5.7694972214606914055) * r + 4.6303378461565452959) * r + 1.42343711074968357734) /
        (((((((r * 1.05075007164441684324e-9 + 5.475938084995344946e-4) * r + 0.0151986665636164571966) * r + 0.14810397642748007459) * r + 0.68976733498510000455) * r + 1.6763848301838038494) * r + 2.05319162663775882187) * r + 1);
    } else {
      r -= 5;
      val = (((((((r * 2.01033439929228813265e-7 + 2.71155556874348757815e-5) * r + 0.0012426609473880784386) * r + 0.026532189526576123093) * r + 0.29656057182850489123) * r + 1.7848265399172913358) * r + 5.4637849111641143699) * r + 6.6579046435011037772) /
        (((((((r * 2.04426310338993978564e-15 + 1.4215117583164458887e-7) * r + 1.8463183175100546818e-5) * r + 7.868691311456132591e-4) * r + 0.0148753612908506148525) * r + 0.13692988092273580531) * r + 0.59983220655588793769) * r + 1);
    }
    return q < 0 ? -val : val;
  }

  // ---------- regularized incomplete beta I_x(a, b) ----------
  function betacf(x, a, b) {
    const FPMIN = 1e-300;
    let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 10000; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-15) break;
    }
    return h;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const lbt = lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log1p(-x);
    if (x < (a + 1) / (a + b + 2)) return Math.exp(lbt) * betacf(x, a, b) / a;
    return 1 - Math.exp(lbt) * betacf(1 - x, b, a) / b;
  }
  // upper tail 1 - I_x(a,b) computed without cancellation
  function ibetac(x, a, b) { return ibeta(1 - x, b, a); }

  // ---------- regularized lower incomplete gamma P(a, x) ----------
  function gammaP(a, x) {
    if (x <= 0) return 0;
    if (x < a + 1) {
      let sum = 1 / a, del = sum, ap = a;
      for (let n = 0; n < 100000; n++) { ap += 1; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; }
      return sum * Math.exp(-x + a * Math.log(x) - lgamma(a));
    }
    return 1 - gammaQcf(a, x);
  }
  function gammaQcf(a, x) {
    const FPMIN = 1e-300;
    let b = x + 1 - a, c = 1 / FPMIN, d = 1 / b, h = d;
    for (let i = 1; i < 100000; i++) {
      const an = -i * (i - a); b += 2;
      d = an * d + b; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = b + an / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; const del = d * c; h *= del;
      if (Math.abs(del - 1) < 1e-16) break;
    }
    return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
  }
  function gammaQ(a, x) { return x < a + 1 ? 1 - gammaP(a, x) : gammaQcf(a, x); }

  // ---------- root finding (Brent / zeroin) ----------
  function uniroot(f, lo, hi, tol = 1e-12, maxit = 1000) {
    let a = lo, b = hi, fa = f(a), fb = f(b);
    if (fa === 0) return a;
    if (fb === 0) return b;
    if (fa * fb > 0) throw new Error("uniroot: ค่าที่ปลายช่วงไม่ต่างเครื่องหมาย");
    let c = a, fc = fa, d = b - a, e = d;
    for (let it = 0; it < maxit; it++) {
      if (fb * fc > 0) { c = a; fc = fa; d = b - a; e = d; }
      if (Math.abs(fc) < Math.abs(fb)) { a = b; b = c; c = a; fa = fb; fb = fc; fc = fa; }
      const tol1 = 2 * EPS * Math.abs(b) + 0.5 * tol, xm = 0.5 * (c - b);
      if (Math.abs(xm) <= tol1 || fb === 0) return b;
      if (Math.abs(e) >= tol1 && Math.abs(fa) > Math.abs(fb)) {
        let s = fb / fa, p, q, r;
        if (a === c) { p = 2 * xm * s; q = 1 - s; }
        else { q = fa / fc; r = fb / fc; p = s * (2 * xm * q * (q - r) - (b - a) * (r - 1)); q = (q - 1) * (r - 1) * (s - 1); }
        if (p > 0) q = -q; p = Math.abs(p);
        if (2 * p < Math.min(3 * xm * q - Math.abs(tol1 * q), Math.abs(e * q))) { e = d; d = p / q; }
        else { d = xm; e = d; }
      } else { d = xm; e = d; }
      a = b; fa = fb;
      b += Math.abs(d) > tol1 ? d : (xm > 0 ? tol1 : -tol1);
      fb = f(b);
    }
    return b;
  }
  // หา root ของฟังก์ชันที่เพิ่มขึ้นตาม x โดยขยายขอบบนอัตโนมัติ (เหมือน extendInt = "upX")
  function rootUp(f, lo, hi) {
    let h = hi, it = 0;
    while (f(h) < 0 && it++ < 60) h *= 2;
    return uniroot(f, lo, h);
  }
  function quantile(cdf, p, lo, hi) {
    let L = lo, H = hi, it = 0;
    while (cdf(L) > p && it++ < 200) L = L < 0 ? L * 2 : (L === 0 ? -1 : L / 2);
    it = 0;
    while (cdf(H) < p && it++ < 200) H = H > 0 ? H * 2 : 1;
    return uniroot(x => cdf(x) - p, L, H, 1e-13);
  }

  // ---------- t / F / chi-square / beta / binomial ----------
  function pt(t, df, lower = true) {
    const x = df / (df + t * t);
    const tail = 0.5 * ibeta(x, df / 2, 0.5);        // P(T > |t|)
    const lowerP = t < 0 ? tail : 1 - tail;
    return lower ? lowerP : (t < 0 ? 1 - tail : tail);
  }
  function qt(p, df, lower = true) {
    if (!lower) p = 1 - p;
    if (p === 0.5) return 0;
    if (p < 0.5) return -qt(1 - p, df);
    return quantile(t => pt(t, df), p, 0, 10);
  }
  function pf(f, d1, d2, lower = true) {
    if (f <= 0) return lower ? 0 : 1;
    const x = d1 * f / (d1 * f + d2);
    return lower ? ibeta(x, d1 / 2, d2 / 2) : ibetac(x, d1 / 2, d2 / 2);
  }
  function qf(p, d1, d2, lower = true) {
    if (!lower) p = 1 - p;
    // หา x ใน beta แล้วแปลงกลับเป็น F
    const x = qbeta(p, d1 / 2, d2 / 2);
    return (d2 * x) / (d1 * (1 - x));
  }
  function pchisq(x, k, lower = true) {
    if (x <= 0) return lower ? 0 : 1;
    return lower ? gammaP(k / 2, x / 2) : gammaQ(k / 2, x / 2);
  }
  function qchisq(p, k, lower = true) {
    if (!lower) p = 1 - p;
    return quantile(x => pchisq(x, k), p, 0, Math.max(1, k * 3));
  }
  function qbeta(p, a, b) {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    return uniroot(x => ibeta(x, a, b) - p, 0, 1, 1e-15);
  }
  // binomial: P(X <= x)
  function pbinom(x, n, p, lower = true) {
    x = Math.floor(x);
    if (x < 0) return lower ? 0 : 1;
    if (x >= n) return lower ? 1 : 0;
    const v = ibeta(p, x + 1, n - x);                  // P(X > x)
    return lower ? 1 - v : v;
  }
  function pbinomUpper(x, n, p) {                      // P(X > x) without cancellation
    x = Math.floor(x);
    if (x < 0) return 1;
    if (x >= n) return 0;
    return ibeta(p, x + 1, n - x);
  }
  function pbinomLower(x, n, p) {                      // P(X <= x) without cancellation
    x = Math.floor(x);
    if (x < 0) return 0;
    if (x >= n) return 1;
    return ibeta(1 - p, n - x, x + 1);
  }

  // ---------- non-central distributions ----------
  function poisW(j, mu) { return Math.exp(-mu + j * Math.log(mu) - lgamma(j + 1)); }
  function pchisqNC(x, k, ncp, lower = true) {
    if (ncp === 0) return pchisq(x, k, lower);
    const mu = ncp / 2, jmax = Math.ceil(mu + 12 * Math.sqrt(mu) + 60);
    let s = 0;
    for (let j = 0; j <= jmax; j++) s += poisW(j, mu) * pchisq(x, k + 2 * j, lower);
    return s;
  }
  function pfNC(f, d1, d2, ncp, lower = true) {
    if (ncp === 0) return pf(f, d1, d2, lower);
    if (f <= 0) return lower ? 0 : 1;
    const y = d1 * f / (d1 * f + d2), mu = ncp / 2, jmax = Math.ceil(mu + 12 * Math.sqrt(mu) + 60);
    let s = 0;
    for (let j = 0; j <= jmax; j++) {
      const w = poisW(j, mu);
      s += w * (lower ? ibeta(y, d1 / 2 + j, d2 / 2) : ibetac(y, d1 / 2 + j, d2 / 2));
    }
    return s;
  }
  // non-central t, Lenth (1989) AS 243 — แบบเดียวกับ R pnt()
  function ptNC(t, df, delta, lower = true) {
    if (delta === 0) return pt(t, df, lower);
    let tt = t, del = delta, negdel = false;
    if (t < 0) { negdel = true; tt = -t; del = -delta; }
    const x = t * t / (t * t + df);
    let tnc = 0;
    if (x > 0) {
      const lambda = del * del;
      let p = 0.5 * Math.exp(-0.5 * lambda);
      let q = Math.sqrt(2 / Math.PI) * p * del;
      let s = 0.5 - p;
      if (s < 1e-7) s = -0.5 * Math.expm1(-0.5 * lambda);
      let a = 0.5;
      const b = 0.5 * df;
      const rxb = Math.pow(1 - x, b);
      const albeta = LN_SQRT_PI + lgamma(b) - lgamma(0.5 + b);
      let xodd = ibeta(x, a, b);
      let godd = 2 * rxb * Math.exp(a * Math.log(x) - albeta);
      let tn = b * x;
      let xeven = tn < EPS ? tn : 1 - rxb;
      let geven = tn * rxb;
      tnc = p * xodd + q * xeven;
      for (let it = 1; it <= 1000; it++) {
        a += 1;
        xodd -= godd; xeven -= geven;
        godd *= x * (a + b - 1) / a;
        geven *= x * (a + b - 0.5) / (a + 0.5);
        p *= lambda / (2 * it);
        q *= lambda / (2 * it + 1);
        tnc += p * xodd + q * xeven;
        s -= p;
        if (s < -1e-10) break;
        if (s <= 0 && it > 1) break;
        const errbd = 2 * s * (xodd - godd);
        if (Math.abs(errbd) < 1e-12) break;
      }
    }
    tnc += pnorm(-del);
    const lowerTail = !negdel;
    let res = lowerTail ? Math.min(tnc, 1) : 1 - tnc; // res = P(T <= t)
    if (!lowerTail) res = Math.max(0, res);
    return lower ? res : 1 - res;
  }

  const api = { lgamma, pnorm, qnorm, ibeta, ibetac, gammaP, gammaQ, uniroot, rootUp, pt, qt, pf, qf, pchisq, qchisq,
    qbeta, pbinom, pbinomUpper, pbinomLower, pchisqNC, pfNC, ptNC };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Stats = api;
})(typeof window !== "undefined" ? window : globalThis);
