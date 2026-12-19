/* =============================================================================
 * app.js — หน้าเว็บ: เมนู, หน้าแรก, หน้าเครื่องคำนวณ, กราฟ, สูตร, รายงาน PDF
 * ========================================================================== */
(function () {
  "use strict";

  // ---------------- ตั้งค่าที่แก้ไขได้ ----------------
  const CONFIG = {
    BOOKING_URL: "https://snsss0304-droid.github.io/goodnam304/",   // หน้านัดหมายปรึกษานักสถิติ
    CONTACT: "sansanee.sur@mahidol.ac.th",                          // อีเมลติดต่อ
    UNIT: "หน่วยให้คำปรึกษาทางสถิติ",                                    // ชื่อหน่วยงาน
    KICK: "บริการให้คำปรึกษาด้านสถิติและการวิจัย",                      // ข้อความเหนือหัวเรื่องหน้าแรก
    DEPT: "ภาควิชากุมารเวชศาสตร์"                                      // ชื่อภาควิชาใต้หัวเรื่องหน้าแรก
  };
  // -------------------------------------------------

  const { CALCS, up, fmt } = window.Calcs;
  const MENU = [
    ["ประมาณค่า", ["survey", "krejcie", "prop_prec", "mean_prec", "two_prec"]],
    ["ทดสอบสมมติฐาน", ["means_test", "mann_whitney", "one_prop_test", "two_prop_test", "ni", "chisq", "cor_test"]],
    ["ระบาดวิทยา & Regression", ["case_control", "cohort", "survival", "regression"]],
    ["สหสัมพันธ์ & ความเที่ยง", ["cor_prec", "icc", "kappa", "cronbach"]],
    ["การทดสอบวินิจฉัย", ["sens_spec", "auc", "roc", "lr"]]
  ];
  // ไอคอนและสีของแต่ละหมวด (ลำดับเดียวกับ MENU) : ชื่อไอคอนใน art.js, ชื่อสีใน style.css
  const LOOK = [["bars", "teal"], ["clip", "blue"], ["trend", "coral"], ["agree", "orange"], ["lens", "berry"]];
  const GUIDE_COLS = [[0, 4], [1], [2, 3]];             // การจัดหมวดลง 3 คอลัมน์บนหน้าแรก
  const GUIDE = [
    ["ประมาณค่า", [["ต้องการหาความชุก / สัดส่วน / อัตราการเกิด", "prop_prec", "เช่น ความชุกของภาวะซึมเศร้าในผู้สูงอายุ"],
      ["ทำแบบสอบถามสำรวจในประชากร", "survey", "สูตร Cochran หรือ Taro Yamane"],
      ["สำรวจเมื่อทราบจำนวนประชากร ใช้ตาราง Krejcie & Morgan", "krejcie", "Krejcie & Morgan (1970)"],
      ["ต้องการประมาณค่าเฉลี่ย", "mean_prec", "เช่น ค่าเฉลี่ย HbA1c ของผู้ป่วยเบาหวาน"],
      ["ประมาณความแตกต่างระหว่าง 2 กลุ่ม", "two_prec", "Risk difference, Odds ratio, Mean difference"]]],
    ["ทดสอบสมมติฐาน", [["เปรียบเทียบค่าเฉลี่ย 2 กลุ่ม / ก่อน–หลัง / 3 กลุ่มขึ้นไป", "means_test", "t-test, paired t-test, ANOVA"],
      ["เปรียบเทียบ 2 กลุ่ม ข้อมูลไม่แจกแจงปกติ", "mann_whitney", "Mann-Whitney U test"],
      ["เปรียบเทียบสัดส่วน 2 กลุ่ม", "two_prop_test", "เช่น RCT ผลลัพธ์หาย / ไม่หาย รวมการทดสอบความสมมูล"],
      ["การรักษาใหม่ไม่ด้อยกว่า หรือสมมูลกับมาตรฐาน", "ni", "Non-inferiority / Equivalence สัดส่วนหรือค่าเฉลี่ย"],
      ["เทียบสัดส่วนกลุ่มเดียวกับค่ามาตรฐาน", "one_prop_test", "เช่น อัตราสำเร็จเทียบเกณฑ์ 70%"],
      ["ความสัมพันธ์ระหว่างตัวแปรกลุ่ม", "chisq", "Chi-square test ตารางไขว้"],
      ["ความสัมพันธ์ระหว่างตัวแปรต่อเนื่อง", "cor_test", "Pearson correlation"]]],
    ["ระบาดวิทยา & Regression", [["เปรียบเทียบผู้ป่วยกับกลุ่มควบคุมย้อนหลัง", "case_control", "Odds ratio แบบไม่จับคู่หรือจับคู่ 1:1 พร้อม design effect"],
      ["ติดตามกลุ่มสัมผัสกับไม่สัมผัสปัจจัย", "cohort", "Relative risk พร้อม design effect"],
      ["เปรียบเทียบระยะเวลาจนเกิดเหตุการณ์ 2 กลุ่ม", "survival", "Log-rank test, hazard ratio"],
      ["หาปัจจัยที่สัมพันธ์กับผลลัพธ์แบบหลายตัวแปร", "regression", "Linear, logistic, Cox หรือกฎ EPV"]]],
    ["สหสัมพันธ์ & ความเที่ยง", [["ประมาณค่าสหสัมพันธ์ให้แม่นยำ", "cor_prec", "Pearson, Spearman, Kendall"],
      ["ความเที่ยงระหว่างผู้ประเมิน / วัดซ้ำ", "icc", "Intraclass correlation (ICC)"],
      ["ความสอดคล้องระหว่างผู้ประเมิน 2 คน ผล 2 ค่า", "kappa", "Cohen's Kappa"],
      ["ความเชื่อมั่นของแบบสอบถาม", "cronbach", "Cronbach's alpha"]]],
    ["การทดสอบวินิจฉัย", [["ความไว / ความจำเพาะ", "sens_spec", "Sensitivity, Specificity"],
      ["ความสามารถในการจำแนกโรค", "auc", "พื้นที่ใต้โค้ง ROC (AUC)"],
      ["ทดสอบ AUC กับ 0.5 / เปรียบเทียบ AUC 2 การทดสอบ", "roc", "ROC curve power analysis"],
      ["Likelihood ratio ของการทดสอบ", "lr", "LR+ / LR−"]]]
  ];

  // ---------------- helpers ----------------
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ICON = {
    cal: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 9.5h18M9 15l2 2 4-4"/></svg>',
    print: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4.5A1.5 1.5 0 0 1 3 16.5v-5A1.5 1.5 0 0 1 4.5 10h15a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H18"/><rect x="6" y="14" width="12" height="7" rx="1"/></svg>',
    copy: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>'
  };
  const bookingLink = (cls, text = "นัดหมายปรึกษานักสถิติ") =>
    `<a class="${cls}" href="${esc(CONFIG.BOOKING_URL)}" target="_blank" rel="noopener">${ICON.cal}<span>${text}</span></a>`;

  // ---------------- navbar ----------------
  function buildNav() {
    document.body.insertAdjacentHTML("afterbegin", Art.sprite());
    $(".brand").insertAdjacentHTML("afterbegin", Art.icon("calc"));
    const menu = $("#menu");
    menu.innerHTML = `<a href="#/" data-route="home">หน้าแรก</a>` +
      MENU.map(([g, ids], i) => `<div class="dd" data-dd="${i}"><button type="button" aria-expanded="false">${g}</button><div class="dd-panel">` +
        ids.map(id => `<a href="#/calc/${id}" data-route="${id}">${esc(CALCS[id].title)}</a>`).join("") + `</div></div>`).join("") +
      `<a href="#/about" data-route="about">วิธีใช้</a>` + bookingLink("btn btn-sm btn-booking-m");
    const nb = $("#nav-booking");
    nb.href = CONFIG.BOOKING_URL;
    nb.innerHTML = ICON.cal + "<span>นัดปรึกษานักสถิติ</span>";
    menu.querySelectorAll(".dd > button").forEach(b => b.addEventListener("click", e => {
      e.stopPropagation();
      const dd = b.parentElement, open = !dd.classList.contains("open");
      menu.querySelectorAll(".dd.open").forEach(x => { x.classList.remove("open"); x.firstElementChild.setAttribute("aria-expanded", "false"); });
      if (open) { dd.classList.add("open"); b.setAttribute("aria-expanded", "true"); }
    }));
    document.addEventListener("click", () => menu.querySelectorAll(".dd.open").forEach(x => x.classList.remove("open")));
    document.addEventListener("keydown", e => { if (e.key === "Escape") menu.querySelectorAll(".dd.open").forEach(x => x.classList.remove("open")); });
    $("#burger").addEventListener("click", () => {
      const n = $("#nav"), o = !n.classList.contains("open");
      n.classList.toggle("open", o); $("#burger").setAttribute("aria-expanded", String(o));
    });
    $("#footer").innerHTML = `${esc(CONFIG.UNIT)} · <a href="mailto:${esc(CONFIG.CONTACT)}">${esc(CONFIG.CONTACT)}</a> · ` +
      `<a href="${esc(CONFIG.BOOKING_URL)}" target="_blank" rel="noopener">นัดหมายปรึกษานักสถิติ</a><br>` +
      `ผลการคำนวณเป็นค่าเบื้องต้น ควรยืนยันกับนักสถิติก่อนใช้จริง`;
  }
  function markNav(route) {
    document.querySelectorAll("#menu a[data-route]").forEach(a => a.classList.toggle("active", a.dataset.route === route));
    document.querySelectorAll("#menu .dd").forEach(dd => dd.classList.toggle("active", !!dd.querySelector(`a[data-route="${route}"]`)));
    $("#nav").classList.remove("open");
    $("#burger").setAttribute("aria-expanded", "false");
  }

  // ---------------- pages ----------------
  function homePage() {
    const step = (n, t, d) => `<li class="card"><span class="step-num">${n}</span><div><b>${t}</b><div class="sub">${d}</div></div></li>`;
    const group = k => { const [g, items] = GUIDE[k], [ic, col] = LOOK[k];
      return `<div class="card guide-group c-${col}" style="order:${k}"><div class="guide-head">${Art.icon(ic)}<h3>${g}</h3></div>` +
        items.map(([q, id, sub]) => `<a class="guide-item" href="#/calc/${id}"><div class="guide-q">${q}</div><div class="sub">${sub}</div></a>`).join("") + `</div>`; };
    return `<section class="banner"><div class="container"><div class="banner-txt">
        <div class="logo"><img src="img/logo.webp" width="327" height="134" alt="คณะแพทยศาสตร์ศิริราชพยาบาล ภาควิชากุมารเวชศาสตร์ · Siriraj Kids"></div>
        <span class="kick">${esc(CONFIG.KICK)}</span>
        <h1>คำนวณขนาดตัวอย่างก่อนพบนักสถิติ</h1>
        <p class="dept">${esc(CONFIG.DEPT)}</p>
        <p class="lead">สำหรับแพทย์และนักวิจัย ครอบคลุม 24 รูปแบบการศึกษา ได้ทั้งตัวเลขที่ต้องเก็บจริง ข้อความระเบียบวิธีวิจัยไทย/อังกฤษสำหรับโครงร่างและ IRB และรายงาน PDF สำหรับแนบตอนนัดหมาย</p>
        <div class="actions">${bookingLink("btn")}<a class="btn btn-outline" href="#/about">วิธีใช้งาน</a></div>
      </div></div></section>
      <div class="fade"><div class="container">
        <h2 class="section-title">ใช้งาน 3 ขั้นตอน</h2>
        <ol class="steps steps-row">
          ${step(1, "เลือกรูปแบบการศึกษา", "จากคำถามวิจัยด้านล่างหรือเมนูด้านบน")}
          ${step(2, "กรอกค่าจากวรรณกรรมหรือ pilot study", "ได้ขนาดตัวอย่างพร้อมเผื่อ dropout ทันที")}
          ${step(3, "บันทึกรายงาน PDF แล้วนัดหมาย", "แนบรายงานมากับแบบฟอร์มนัดหมาย")}
        </ol>
        <h2 class="section-title">งานวิจัยของคุณต้องการทำอะไร</h2>
        <div class="guide">${GUIDE_COLS.map(c => `<div class="guide-col">${c.map(group).join("")}</div>`).join("")}</div>
      </div></div>`;
  }
  const pageHead = (ic, col, kick, title, sub) =>
    `<div class="page-head c-${col}"><div><span class="kick">${kick}</span><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>${Art.icon(ic, "page-art")}</div>`;
  function aboutPage() {
    return `<div class="container about">
      ${pageHead("calc", "orange", "คู่มือ", "วิธีใช้งานและข้อควรรู้", "อ่านก่อนเริ่มคำนวณ ใช้เวลาไม่ถึง 2 นาที")}
      <div class="card"><h2>วิธีใช้งาน</h2><ol class="steps">
        <li><span class="step-num">1</span><div>เลือกรูปแบบการศึกษาจากหน้าแรกหรือเมนูด้านบน</div></li>
        <li><span class="step-num">2</span><div>กรอกค่าพารามิเตอร์ที่ได้จากการทบทวนวรรณกรรมหรือ pilot study (เช่น สัดส่วน, SD, ขนาดอิทธิพล)</div></li>
        <li><span class="step-num">3</span><div>กำหนดอัตราการสูญหาย (dropout) ที่คาดไว้ ระบบจะปรับขนาดตัวอย่างให้อัตโนมัติด้วยสูตร n / (1 − dropout)</div></li>
        <li><span class="step-num">4</span><div>คัดลอกข้อความในแท็บ <b>ข้อความสำหรับโครงร่างวิจัย</b> หรือกดพิมพ์รายงาน / บันทึกเป็น PDF</div></li>
        <li><span class="step-num">5</span><div>นำผลลัพธ์และรายงานมาปรึกษานักสถิติเพื่อยืนยันก่อนใช้จริง</div></li></ol></div>
      <div class="card"><h2>Power-based หรือ Precision-based?</h2>
        <p><b>Power-based (ทดสอบสมมติฐาน)</b> ใช้เมื่อมีสมมติฐานเปรียบเทียบชัดเจน เช่น ยาใหม่ดีกว่ายาเดิม ต้องระบุขนาดอิทธิพล ระดับนัยสำคัญ (α) และอำนาจการทดสอบ (power)</p>
        <p><b>Precision-based (ประมาณค่า)</b> ใช้เมื่อเป้าหมายคือการประมาณค่า เช่น ความชุก ความไว ค่า ICC ให้ได้ช่วงเชื่อมั่นแคบพอที่จะมีความหมายทางคลินิก (Bland, 2009)</p></div>
      <div class="card"><h2>ข้อควรระวัง</h2><ul>
        <li>ผลการคำนวณขึ้นกับค่าที่กรอก ควรอ้างอิงแหล่งที่มาของทุกค่าในโครงร่างวิจัย</li>
        <li>แบบแผนการวิจัยที่ซับซ้อน เช่น cluster RCT, non-inferiority ที่มีหลายจุดวัด, survival ที่มี competing risks, แบบจำลองทำนาย หรือ repeated measures ควรปรึกษานักสถิติโดยตรง</li>
        <li>หากผลลัพธ์ต่างจากโปรแกรมอื่นเล็กน้อย มักเกิดจากการใช้สูตรประมาณต่างกัน หรือการปัดเศษ</li></ul></div>
      <div class="card"><h2>ติดต่อ</h2><p>${esc(CONFIG.UNIT)}<br>อีเมล: <a href="mailto:${esc(CONFIG.CONTACT)}">${esc(CONFIG.CONTACT)}</a></p>${bookingLink("btn")}</div>
    </div>`;
  }

  // ---------------- form rendering ----------------
  const STATE = {};                       // ค่าที่กรอกของแต่ละหน้า (คงไว้เมื่อสลับหน้า)
  function defaults(fields, out = {}) {
    for (const f of fields) {
      if (f.t === "group") defaults(f.fields, out);
      else if (f.id && !(f.id in out)) out[f.id] = f.v;
    }
    return out;
  }
  function fieldHTML(f, groups) {
    if (f.t === "group") { groups.push(f.show); return `<div data-grp="${groups.length - 1}">${f.fields.map(x => fieldHTML(x, groups)).join("")}</div>`; }
    if (f.t === "hint") return `<p class="hint">${esc(f.text)}</p>`;
    const id = "f-" + f.id;
    if (f.t === "select") return `<div class="field"><label for="${id}">${esc(f.label)}</label><select id="${id}" name="${f.id}">` +
      f.opts.map(([l, v]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("") + `</select></div>`;
    if (f.t === "radio") return `<div class="field" role="radiogroup" aria-label="${esc(f.label)}"><span class="lbl">${esc(f.label)}</span><div class="radios${f.stack ? " stack" : ""}">` +
      f.opts.map(([l, v]) => `<label><input type="radio" name="${f.id}" value="${esc(v)}"> ${esc(l)}</label>`).join("") + `</div></div>`;
    if (f.t === "range") return `<div class="field"><label for="${id}">${esc(f.label)}</label><div class="range-row">` +
      `<input type="range" id="${id}" name="${f.id}" min="${f.min}" max="${f.max}" step="${f.step}" data-num><output for="${id}"></output></div></div>`;
    const attrs = ["min", "max", "step"].filter(k => f[k] !== undefined && f[k] !== null).map(k => `${k}="${f[k]}"`).join(" ");
    return `<div class="field"><label for="${id}">${esc(f.label)}</label><input type="number" inputmode="decimal" id="${id}" name="${f.id}" ${attrs} data-num></div>`;
  }
  const NUMERIC_SELECT = new Set();
  function readForm(form) {
    const v = {};
    form.querySelectorAll("input, select").forEach(el => {
      if (el.type === "radio") { if (el.checked) v[el.name] = el.value; return; }
      if (el.name === "dropout" || el.name === "lang") return;
      v[el.name] = el.hasAttribute("data-num") ? (el.value === "" ? NaN : parseFloat(el.value)) : el.value;
    });
    return v;
  }
  function writeForm(form, v) {
    form.querySelectorAll("input, select").forEach(el => {
      if (!(el.name in v)) return;
      if (el.type === "radio") el.checked = String(v[el.name]) === el.value;
      else el.value = v[el.name];
      if (el.type === "range") el.nextElementSibling.textContent = (+el.value).toFixed(2);
    });
  }

  // ---------------- calculator page ----------------
  let current = null;
  function calcPage(id) {
    const c = CALCS[id];
    const groups = [];
    const st = STATE[id] || (STATE[id] = { v: defaults(c.fields), dropout: 10, lang: "th", tab: "text" });
    const k = Math.max(0, MENU.findIndex(m => m[1].includes(id)));
    const html = `<div class="container calc">
      ${pageHead(LOOK[k][0], LOOK[k][1], MENU[k][0], c.title, c.subtitle)}
      <aside class="card side">
        <h2>กำหนดค่าพารามิเตอร์</h2>
        <form id="calc-form" novalidate>
          ${c.fields.map(f => fieldHTML(f, groups)).join("")}
          <hr>
          <div class="field"><label for="f-dropout">เผื่อการสูญหาย / ไม่ตอบกลับ (Dropout)</label>
            <div class="range-row"><input type="range" id="f-dropout" name="dropout" min="0" max="50" step="1"><output></output></div></div>
          <div class="field"><span class="lbl">ภาษาของข้อความรายงาน</span><div class="radios">
            <label><input type="radio" name="lang" value="th"> ไทย</label><label><input type="radio" name="lang" value="en"> English</label></div></div>
        </form>
        <button class="btn btn-block" id="open-report" type="button">${ICON.print}<span>พิมพ์รายงาน / บันทึกเป็น PDF</span></button>
        <div class="booking-box">ต้องการให้นักสถิติตรวจสอบผล?<br>${bookingLink("")}<br><span class="sub">แนบไฟล์ PDF รายงานนี้มาพร้อมการนัดหมายได้</span></div>
      </aside>
      <section>
        <div id="out"></div>
      </section>
    </div>`;
    $("#app").innerHTML = html;
    const form = $("#calc-form");
    writeForm(form, st.v);
    form.querySelector(`input[name=lang][value=${st.lang}]`).checked = true;
    const dr = $("#f-dropout"); dr.value = st.dropout; dr.nextElementSibling.textContent = st.dropout + "%";
    const applyShow = () => form.querySelectorAll("[data-grp]").forEach(el => { el.hidden = !groups[+el.dataset.grp](st.v); });
    applyShow();
    let timer = null;
    form.addEventListener("input", e => {
      const el = e.target;
      if (el.type === "range") el.nextElementSibling.textContent = el.name === "dropout" ? el.value + "%" : (+el.value).toFixed(2);
      st.v = Object.assign(st.v, readForm(form));
      st.dropout = +dr.value;
      st.lang = form.querySelector("input[name=lang]:checked").value;
      applyShow();
      clearTimeout(timer); timer = setTimeout(() => renderResult(id), el.type === "range" ? 60 : el.name === "lang" ? 0 : 150);
    });
    form.addEventListener("submit", e => e.preventDefault());
    $("#open-report").addEventListener("click", () => openReport(id));
    current = id;
    renderResult(id);
  }

  function compute(id) {
    const st = STATE[id], c = CALCS[id];
    for (const [k, val] of Object.entries(st.v)) if (typeof val === "number" && !isFinite(val)) throw new Error("กรุณากรอกตัวเลขให้ครบทุกช่อง");
    const r = c.compute(Object.assign({}, st.v));
    if (!r.groups.every(g => isFinite(g.n) && g.n > 0)) throw new Error("ไม่สามารถคำนวณได้ด้วยค่าที่กำหนด กรุณาตรวจสอบพารามิเตอร์");
    const d = st.dropout / 100;
    r.req = r.groups.map(g => up(g.n));
    r.fin = r.req.map(n => Math.min(up(n / (1 - d)), r.cap || Infinity));      // r.cap = จำนวนประชากร (ถ้ามี)
    r.totalReq = r.req.reduce((a, b) => a + b, 0);
    r.totalFin = r.fin.reduce((a, b) => a + b, 0);
    r.paragraph = paragraph(r, st);
    return r;
  }
  function paragraph(r, st) {
    const d = st.dropout, multi = r.groups.length > 1, uTh = r.unitTh || "คน", uEn = r.unitEn || "participants";
    if (st.lang === "th") {
      const add = d > 0 ? ` และเมื่อเผื่อการสูญหายของข้อมูล (dropout) ร้อยละ ${d} จึงต้องเก็บข้อมูลทั้งสิ้น ${fmt(r.totalFin)} ${uTh}` +
        (multi ? ` (${r.groups.map((g, i) => `${g.th} ${fmt(r.fin[i])} ${uTh}`).join(", ")})` : "") : "";
      return r.textTh + add;
    }
    const add = d > 0 ? ` Allowing for an anticipated dropout rate of ${d}%, a total of ${fmt(r.totalFin)} ${uEn}` +
      (multi ? ` (${r.groups.map((g, i) => `${g.en || "group " + (i + 1)} = ${fmt(r.fin[i])}`).join(", ")})` : "") + " will be recruited." : "";
    return r.textEn + add;
  }

  const TABS = [["text", "ข้อความสำหรับโครงร่างวิจัย"], ["params", "พารามิเตอร์ & เปรียบเทียบวิธี"], ["formula", "สูตรที่ใช้"], ["curve", "กราฟ n กับความกว้าง CI"], ["refs", "เอกสารอ้างอิง"]];
  function tableHTML(head, rows) {
    return `<table class="t"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>` +
      rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("") + `</tbody></table>`;
  }
  function renderResult(id) {
    if (current !== id) return;
    const st = STATE[id], out = $("#out");
    let r;
    try { r = compute(id); }
    catch (e) { out.innerHTML = `<div class="alert alert-err">${esc(e.message)}</div>`; return; }
    st.last = r;
    const multi = r.groups.length > 1;
    const boxes = `<div class="boxes">
      <div class="vbox main"><div class="t">${multi ? "ขนาดตัวอย่างรวมขั้นต่ำ" : "ขนาดตัวอย่างขั้นต่ำ"}</div><div class="v">${fmt(r.totalReq)}</div><div class="s">${esc(r.method)}</div></div>
      <div class="vbox final"><div class="t">รวมเผื่อ dropout ${st.dropout}%</div><div class="v">${fmt(r.totalFin)}</div><div class="s">จำนวนที่ควรวางแผนเก็บจริง</div></div>
      ${r.extraBox ? `<div class="vbox"><div class="t">${esc(r.extraBox[0])}</div><div class="v">${esc(r.extraBox[1])}</div><div class="s">${esc(r.extraBox[2])}</div></div>` : ""}
    </div>` + (multi ? `<div class="boxes">${r.groups.map((g, i) => `<div class="vbox small"><div class="t">${esc(g.th)}</div><div class="v">${fmt(r.req[i])}</div><div class="s">เผื่อ dropout แล้ว ${fmt(r.fin[i])}</div></div>`).join("")}</div>` : "");
    const tabs = TABS.filter(([k]) => k !== "curve" || r.curve).map(([k, l]) => k === "curve" && r.curve.tab ? [k, r.curve.tab] : [k, l]);
    if (!tabs.some(([k]) => k === st.tab)) st.tab = "text";
    out.innerHTML = boxes + (r.note ? `<div class="alert alert-warn">${esc(r.note)}</div>` : "") +
      `<div class="card tabs"><div class="tablist" role="tablist">${tabs.map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${k === st.tab}">${l}</button>`).join("")}</div>
       <div class="tabpanel" id="tabpanel" role="tabpanel"></div></div>`;
    out.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => {
      st.tab = b.dataset.tab;
      out.querySelectorAll("[data-tab]").forEach(x => x.setAttribute("aria-selected", String(x === b)));
      fillTab(r, st);
    }));
    fillTab(r, st);
  }
  function fillTab(r, st) {
    const p = $("#tabpanel");
    if (st.tab === "text") {
      p.innerHTML = `<p class="methods-text" id="mtext">${esc(r.paragraph)}</p>
        <div class="text-actions"><button class="btn btn-sm btn-outline" id="copy">${ICON.copy}<span>คัดลอกข้อความ</span></button>
        <span class="sub">นำไปใช้ในโครงร่างวิจัย / IRB protocol ได้ทันที</span></div>`;
      $("#copy").addEventListener("click", async e => {
        const b = e.currentTarget;
        try { await navigator.clipboard.writeText(r.paragraph); b.lastChild.textContent = "คัดลอกแล้ว"; }
        catch { const rg = document.createRange(); rg.selectNodeContents($("#mtext")); const s = getSelection(); s.removeAllRanges(); s.addRange(rg); b.lastChild.textContent = "เลือกข้อความแล้ว กดคัดลอก"; }
      });
    } else if (st.tab === "params") {
      p.innerHTML = tableHTML(["Parameter", "Value"], r.params) +
        (r.compare ? `<h3 style="font-size:16px;margin:8px 0 8px">${esc(r.compare.title || "เปรียบเทียบผลจากวิธีอื่น (เพื่อประกอบการตัดสินใจ)")}</h3>` + tableHTML(r.compare.head, r.compare.rows) : "");
    } else if (st.tab === "formula") {
      p.innerHTML = `<div class="formula">${r.formula}</div>`;
      typeset(p);
    } else if (st.tab === "curve") {
      p.innerHTML = `<div class="chart">${chartSVG(r.curve, st.dropout)}</div>`;
    } else {
      p.innerHTML = `<ol class="refs">${r.refs.map(x => `<li>${esc(x)}</li>`).join("")}</ol>`;
    }
  }

  // ---------------- KaTeX (โหลดเมื่อเปิดแท็บสูตรครั้งแรก) ----------------
  let katexP = null;
  function loadKatex() {
    if (katexP) return katexP;
    const base = "vendor/katex/";
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = base + "katex.min.css"; document.head.appendChild(css);
    const js = src => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    katexP = js(base + "katex.min.js").then(() => js(base + "auto-render.min.js"));
    return katexP;
  }
  function typeset(el) {
    loadKatex().then(() => window.renderMathInElement(el, {
      delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\(", right: "\\)", display: false }], throwOnError: false
    })).catch(() => {});
  }

  // ---------------- SVG chart ----------------
  function niceTicks(lo, hi, n = 5) {
    const span = hi - lo, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => span / s <= n) || 10 * mag;
    const t = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) t.push(+v.toFixed(10));
    return t;
  }
  // กราฟเส้นทั่วไป: series = [{pts:[[x,y]], color, dash, label}], hline, point
  function lineChart(o) {
    const W = 760, H = 360, L = 64, Rm = 20, T = 20, B = 56;
    const xs = o.series.flatMap(sr => sr.pts.map(p => p[0])), ys = o.series.flatMap(sr => sr.pts.map(p => p[1])).concat(o.hline != null ? [o.hline] : [], o.point ? [o.point.y] : []);
    const lo = Math.min(...xs), hi = Math.max(...xs);
    let ymin = o.yZero ? 0 : Math.min(...ys), ymax = Math.max(...ys); const pad = (ymax - ymin) * 0.08 || 0.1;
    if (!o.yZero) ymin = Math.max(0, ymin - pad); ymax += pad;
    const X = x => L + (x - lo) / (hi - lo) * (W - L - Rm), Y = y => T + (1 - (y - ymin) / (ymax - ymin)) * (H - T - B);
    const xt = niceTicks(lo, hi, 6), yt = niceTicks(ymin, ymax, 5);
    const grid = yt.map(v => `<line x1="${L}" x2="${W - Rm}" y1="${Y(v)}" y2="${Y(v)}" stroke="#f4e6e3"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${o.yfmt(v, yt)}</text>`).join("") +
      xt.map(v => `<text x="${X(v)}" y="${H - B + 20}" text-anchor="middle">${o.xfmt(v)}</text>`).join("");
    const lines = o.series.map(sr => `<path d="${sr.pts.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("")}" fill="none" stroke="${sr.color}" stroke-width="${sr.width || 3}" ${sr.dash ? `stroke-dasharray="${sr.dash}"` : ""} stroke-linejoin="round"/>`).join("");
    const pt = o.point, lx = pt ? X(pt.x) : 0, ly = pt ? Y(pt.y) : 0, anchorEnd = o.labelLeft !== undefined ? o.labelLeft : lx > W * 0.6;
    const legend = o.series.concat(o.hlineLabel ? [{ color: "#7a6570", dash: "6 5", label: o.hlineLabel, width: 1.5 }] : [])
      .map((sr, i) => `<line x1="0" x2="24" y1="${6 + i * 20}" y2="${6 + i * 20}" stroke="${sr.color}" stroke-width="${sr.width || 3}" ${sr.dash ? `stroke-dasharray="${sr.dash}"` : ""}/><text x="32" y="${10 + i * 20}">${esc(sr.label)}</text>`).join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria)}">${grid}
      <line x1="${L}" x2="${L}" y1="${T}" y2="${H - B}" stroke="#d9c4c0"/><line x1="${L}" x2="${W - Rm}" y1="${H - B}" y2="${H - B}" stroke="#d9c4c0"/>
      ${o.hline != null ? `<line x1="${L}" x2="${W - Rm}" y1="${Y(o.hline)}" y2="${Y(o.hline)}" stroke="#7a6570" stroke-dasharray="6 5"/>` : ""}
      ${lines}
      ${pt ? `<circle cx="${lx}" cy="${ly}" r="7" fill="#F47C0B" stroke="#fff" stroke-width="3"/><text x="${lx + (anchorEnd ? -14 : 14)}" y="${ly - 14}" text-anchor="${anchorEnd ? "end" : "start"}" style="fill:#3a2a33;font-weight:600">${esc(pt.label)}</text>` : ""}
      <text x="${(L + W - Rm) / 2}" y="${H - 10}" text-anchor="middle">${esc(o.xlab)}</text>
      <text transform="translate(16 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">${esc(o.ylab)}</text>
      <g transform="translate(${o.legendLeft ? L + 12 : W - Rm - 230} ${T + 6})">${legend}</g></svg>`;
  }
  function chartSVG(cv, dropout = 0) {
    if (cv.type === "power") return powerChart(cv, dropout);
    if (cv.type === "n") return sizeChart(cv, dropout);
    const n0 = up(cv.n), lo = Math.max(cv.min, n0 * 0.25), hi = Math.max(n0 * 2.5, cv.min + 20);
    const pts = [];
    for (let i = 0; i <= 120; i++) { const n = lo + (hi - lo) * i / 120; let w; try { w = cv.fun(n); } catch { w = NaN; } if (isFinite(w)) pts.push([n, w]); }
    const w0 = cv.fun(n0);
    return lineChart({ series: [{ pts, color: "#B85200", label: "ความกว้างตามขนาดตัวอย่าง" }], hline: cv.target, hlineLabel: "ความกว้างเป้าหมาย",
      point: { x: n0, y: w0, label: `n = ${fmt(n0)} · ความกว้าง ${w0.toFixed(3)}` }, xlab: cv.xlab, ylab: "ความกว้างช่วงเชื่อมั่น (CI width)",
      xfmt: v => fmt(v), yfmt: (v, t) => v.toFixed(Math.min(4, t.length > 1 ? Math.max(0, -Math.floor(Math.log10(t[1] - t[0])) + 1) : 2)),
      aria: "กราฟความกว้างช่วงเชื่อมั่นตามขนาดตัวอย่าง" });
  }
  // กราฟขนาดตัวอย่างของหัวข้อใน js/topics/ : cv.fun(x) คืนค่า n ของแต่ละกลุ่ม
  function sizeChart(cv, dropout) {
    const cap = cv.key === "N" ? x => x : () => Infinity;
    const tot = (x, d) => cv.fun(x).map(n => Math.min(up(n / (1 - d / 100)), cap(x))).reduce((a, b) => a + b, 0);
    const line = d => cv.x.map(x => { try { return [x, tot(x, d)]; } catch { return [x, NaN]; } }).filter(p => isFinite(p[1]));
    const fin = line(dropout), y = tot(cv.at, dropout), down = fin.length > 1 && fin[0][1] > fin[fin.length - 1][1];
    const series = [{ pts: fin, color: "#B85200", label: dropout > 0 ? `รวมเผื่อ dropout ${dropout}%` : "ขนาดตัวอย่างรวม" }];
    if (dropout > 0) series.push({ pts: line(0), color: "#7a6570", dash: "6 5", width: 2, label: "ขั้นต่ำ (ไม่เผื่อ dropout)" });
    return lineChart({ series, yZero: true, legendLeft: !down, labelLeft: !down && cv.at > cv.x[0] + (cv.x[cv.x.length - 1] - cv.x[0]) * 0.15, point: { x: cv.at, y, label: `n = ${fmt(y)}` }, xlab: cv.xlab, ylab: "ขนาดตัวอย่างรวม (n)",
      xfmt: cv.xfmt, yfmt: v => fmt(v), aria: `กราฟขนาดตัวอย่างตาม${cv.xlab}` });
  }
  function powerChart(cv, dropout) {
    const d = dropout / 100, base = [], fin = [];
    for (let p = 0.5; p <= 0.9901; p += 0.01) {
      let o; try { o = cv.fun(+p.toFixed(2)); } catch { continue; }
      if (!isFinite(o.nCases)) continue;
      const c = up(o.nCases), k = up(o.nControls);
      base.push([p, c + k]); fin.push([p, Math.ceil(c / (1 - d)) + Math.ceil(k / (1 - d))]);
    }
    const cur = cv.fun(cv.power), cc = up(cur.nCases), ck = up(cur.nControls), curFin = Math.ceil(cc / (1 - d)) + Math.ceil(ck / (1 - d));
    const series = [{ pts: fin, color: "#B85200", label: dropout > 0 ? `รวมเผื่อ dropout ${dropout}%` : "ขนาดตัวอย่างรวม" }];
    if (dropout > 0) series.push({ pts: base, color: "#7a6570", dash: "6 5", width: 2, label: "ขั้นต่ำ (ไม่เผื่อ dropout)" });
    return lineChart({ series, yZero: true, legendLeft: true, point: { x: cv.power, y: curFin, label: `power ${Math.round(cv.power * 100)}% · N = ${fmt(curFin)}` },
      xlab: "อำนาจการทดสอบ (Power, 1 − β)", ylab: "ขนาดตัวอย่างรวม (Cases + Controls)", xfmt: v => Math.round(v * 100) + "%", yfmt: v => fmt(v),
      aria: "กราฟความสัมพันธ์ระหว่าง power และขนาดตัวอย่าง" });
  }

  // ---------------- report / PDF ----------------
  function openReport(id) {
    const st = STATE[id], r = st.last;
    if (!r) return;
    const th = st.lang === "th", c = CALCS[id], now = new Date();
    const stamp = now.toLocaleDateString("th-TH", { day: "2-digit", month: "2-digit", year: "numeric" }) + " " + now.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
    const resRows = (r.groups.length > 1 ? r.groups.map((g, i) => [th ? g.th : (g.en || "group " + (i + 1)), `${fmt(r.req[i])} (${th ? "เผื่อ dropout" : "with dropout"} ${fmt(r.fin[i])})`]) : [])
      .concat([[th ? "ขนาดตัวอย่างรวมขั้นต่ำ" : "Total required (minimum)", fmt(r.totalReq)],
        [th ? `รวมเผื่อ dropout ${st.dropout}%` : `Total to recruit (dropout ${st.dropout}%)`, fmt(r.totalFin)]]);
    $("#print-area").innerHTML = `
      <h2>${th ? "การคำนวณขนาดตัวอย่าง:" : "Sample size determination:"} ${esc(c.title)}</h2>
      <p class="sub">${esc(stamp)} · ${esc(r.method)}</p>
      <h3>${th ? "1. ผลการคำนวณ" : "1. Result"}</h3>${tableHTML(th ? ["รายการ", "จำนวน"] : ["Item", "n"], resRows)}
      <h3>${th ? "2. พารามิเตอร์ที่ใช้" : "2. Input parameters"}</h3>${tableHTML(["Parameter", "Value"], r.params)}
      ${r.compare ? `<h3>${th ? "เปรียบเทียบวิธีอื่น" : "Comparison of methods"}</h3>` + tableHTML(r.compare.head, r.compare.rows) : ""}
      <h3>${th ? "3. ข้อความสำหรับโครงร่างวิจัย / IRB" : "3. Sample size justification"}</h3><p class="methods-text">${esc(r.paragraph)}</p>
      ${r.curve ? `<h3>${th ? "4. " + (r.curve.title || "กราฟขนาดตัวอย่างกับความกว้างช่วงเชื่อมั่น") : (r.curve.type === "power" ? "4. Power curve" : r.curve.type === "n" ? "4. Sample size curve" : "4. Precision curve")}</h3><div class="chart">${chartSVG(r.curve, st.dropout)}</div>` : ""}
      <h3>${th ? "เอกสารอ้างอิง" : "References"}</h3><ol class="refs sub">${r.refs.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
      <p class="sub">${th ? "หมายเหตุ: ผลนี้เป็นการคำนวณเบื้องต้น ควรยืนยันกับนักสถิติก่อนใช้จริง — นัดหมายปรึกษา: " : "Note: preliminary calculation — please confirm with a statistician. Book a consultation: "}
        <a href="${esc(CONFIG.BOOKING_URL)}">${esc(CONFIG.BOOKING_URL)}</a></p>`;
    $("#report-title").textContent = th ? "รายงานการคำนวณขนาดตัวอย่าง" : "Sample Size Report";
    $("#do-print").textContent = th ? "พิมพ์ / บันทึกเป็น PDF" : "Print / Save as PDF";
    $("#report").showModal();
  }

  // ---------------- router ----------------
  function route() {
    const h = location.hash.replace(/^#/, "") || "/";
    const m = h.match(/^\/calc\/([a-z_]+)/);
    current = null;
    if (m && CALCS[m[1]]) { calcPage(m[1]); markNav(m[1]); document.title = CALCS[m[1]].title + " — Sample Size Calculator"; }
    else if (h.startsWith("/about")) { $("#app").innerHTML = aboutPage(); markNav("about"); document.title = "วิธีใช้ & ติดต่อ — Sample Size Calculator"; }
    else { $("#app").innerHTML = homePage(); markNav("home"); document.title = "Sample Size Calculator — คำนวณขนาดตัวอย่างสำหรับงานวิจัยทางคลินิก"; }
    window.scrollTo(0, 0);
  }

  buildNav();
  document.querySelectorAll("#report [data-close]").forEach(b => b.addEventListener("click", () => $("#report").close()));
  $("#do-print").addEventListener("click", () => {
    // คัดลอกรายงานไปไว้นอก dialog แล้วพิมพ์ (dialog แบบ modal พิมพ์ได้ไม่ครบในบางเบราว์เซอร์)
    $("#print-root").innerHTML = $("#print-area").innerHTML;
    $("#report").close();
    setTimeout(() => window.print(), 50);
  });
  window.addEventListener("hashchange", route);
  route();
})();
