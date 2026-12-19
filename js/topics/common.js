/* =============================================================================
 * common.js — ตัวช่วยที่หัวข้อ 1–6 ใช้ร่วมกัน: ช่องกรอก, ตรวจค่า, หา n, ลงทะเบียนเครื่องคำนวณ
 *   แต่ละหัวข้อกำหนด: fields (ช่องกรอก), size (สูตร), report (ข้อความ), curve (กราฟ)
 * ========================================================================== */
(function (root) {
  "use strict";
  const node = typeof module !== "undefined" && module.exports;
  const S = node ? require("../stats.js") : root.Stats;
  const { CALCS, up, fmt, pct } = node ? require("../calculators.js") : root.Calcs;

  const numS = x => String(+(+x).toPrecision(6));            // 0.025 -> "0.025"
  const pctn = x => numS(x * 100);                           // 0.025 -> "2.5"
  const fx = (x, d) => Number(x).toFixed(d);
  const need = (ok, msg) => { if (!ok) throw new Error(msg); };
  const zAlpha = (alpha, sided = 2) => S.qnorm(1 - alpha / sided);
  const sidedTh = s => s === 2 ? "สองทาง" : "ทางเดียว", sidedEn = s => s === 2 ? "two-sided" : "one-sided";
  const ratioS = r => "1:" + numS(r);

  // ---------- ช่องกรอก (รูปแบบเดียวกับ calculators.js) ----------
  const num = (id, label, v, min = null, max = null, step = "any") => ({ t: "num", id, label, v, min, max, step });
  const select = (id, label, opts, v = opts[0][1]) => ({ t: "select", id, label, opts, v });
  const hint = text => ({ t: "hint", text });
  const when = (show, ...fields) => ({ t: "group", show, fields });
  const ALPHA = select("alpha", "ระดับนัยสำคัญ (α)", [["0.05", "0.05"], ["0.01", "0.01"], ["0.10", "0.1"]]);
  const SIDED = select("sided", "การทดสอบ", [["สองทาง (Two-sided)", "2"], ["ทางเดียว (One-sided)", "1"]]);
  const POWER = select("power", "อำนาจการทดสอบ (Power, 1 − β)", [["80%", "0.8"], ["85%", "0.85"], ["90%", "0.9"], ["95%", "0.95"]]);
  const CONF = select("conf", "ระดับความเชื่อมั่น (Confidence level)", [["95%", "0.95"], ["90%", "0.9"], ["99%", "0.99"]]);
  const NUMERIC = ["alpha", "sided", "power", "conf", "chi", "epv"];

  // ตรวจช่วงค่าเฉพาะช่องที่แสดงอยู่
  function check(fields, v) {
    for (const f of fields) {
      if (f.t === "group") { if (f.show(v)) check(f.fields, v); continue; }
      if (f.t !== "num") continue;
      const x = v[f.id];
      need(typeof x === "number" && isFinite(x), `กรุณากรอกตัวเลขในช่อง “${f.label}”`);
      if (f.min !== null) need(x >= f.min, `ช่อง “${f.label}” ต้องไม่น้อยกว่า ${numS(f.min)}`);
      if (f.max !== null) need(x <= f.max, `ช่อง “${f.label}” ต้องไม่เกิน ${numS(f.max)}`);
    }
  }

  // ---------- หา n จำนวนเต็มที่น้อยที่สุดที่ power(n) >= target ----------
  function findN(power, target, lo = 2, maxN = 1e7) {
    const ok = n => power(n) >= target;
    if (ok(lo)) return lo;
    let hi = lo;
    do { hi *= 2; need(hi <= 2 * maxN, `ขนาดตัวอย่างที่ต้องการเกิน ${fmt(maxN)} กรุณาตรวจสอบขนาดอิทธิพลที่กำหนด`); } while (!ok(hi));
    lo = hi / 2;
    while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (ok(mid)) hi = mid; else lo = mid; }
    return hi;
  }
  // n กลุ่มที่ 1 -> [n1, n2] ตามอัตราส่วน (ปัดกลุ่มแรกก่อน เพื่อรักษาอัตราส่วน)
  const twoGroups = (n1, ratio) => { const a = up(n1); return [a, up(a * ratio)]; };
  const total = (n1, ratio) => { const g = twoGroups(n1, ratio); return g[0] + g[1]; };
  // t-test อิสระ 2 กลุ่ม คืนค่า n กลุ่มที่ 1
  function nTtest(d, alpha, sided, power, ratio) {
    return findN(n1 => {
      const n2 = Math.ceil(n1 * ratio), df = n1 + n2 - 2, ncp = Math.abs(d) / Math.sqrt(1 / n1 + 1 / n2), tc = S.qt(1 - alpha / sided, df);
      return S.ptNC(tc, df, ncp, false) + (sided === 2 ? S.ptNC(-tc, df, ncp) : 0);
    }, power);
  }

  // ---------- กราฟ n ตามอำนาจการทดสอบ ----------
  const POWERS = Array.from({ length: 49 }, (_, i) => +(0.5 + i / 100).toFixed(2));
  const curvePower = () => ({ key: "power", x: POWERS, xlab: "อำนาจการทดสอบ (Power, 1 − β)", xfmt: p => Math.round(p * 100) + "%", tab: "กราฟ Power กับขนาดตัวอย่าง" });

  // ---------- ลงทะเบียนเครื่องคำนวณเข้ากับเว็บหลัก ----------
  function register(id, def) {
    const size = v => { const s = def.size(v); s.groups = s.groups.map(g => Object.assign({}, g, { n: up(g.n) })); return s; };
    CALCS[id] = {
      title: def.title, subtitle: def.subtitle, fields: def.fields,
      compute(raw) {
        const v = Object.assign({}, raw);
        NUMERIC.forEach(k => { if (k in v) v[k] = +v[k]; });
        check(def.fields, v);
        const s = size(v), r = def.report(v, s), cv = def.curve(v);
        r.groups = s.groups;
        if (def.cap) r.cap = def.cap(v);
        if (cv) r.curve = { type: "n", key: cv.key, x: cv.x, at: v[cv.key], fun: x => size(Object.assign({}, v, { [cv.key]: x })).groups.map(g => g.n),
          xlab: cv.xlab, xfmt: cv.xfmt, tab: cv.tab, title: cv.tab };
        return r;
      }
    };
  }

  const api = { S, up, fmt, pct, numS, pctn, fx, need, zAlpha, sidedTh, sidedEn, ratioS, num, select, hint, when, ALPHA, SIDED, POWER, CONF,
    findN, twoGroups, total, nTtest, curvePower, register, CALCS };
  if (node) module.exports = api; else root.Topics = api;
})(typeof window !== "undefined" ? window : globalThis);
