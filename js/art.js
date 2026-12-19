/* art.js — ไอคอนน่ารักแบบดินปั้น (SVG) โทนสีเดียวกับภาพแบนเนอร์ ใช้ผ่าน Art.icon("ชื่อ") */
(function (root) {
  "use strict";
  const grad = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const r = (x, y, w, h, rx, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
  const line = (d, col, w) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const T = "url(#g-teal)", C = "url(#g-coral)", B = "url(#g-blue)", O = "url(#g-orange)", K = "url(#g-berry)", W = "url(#g-white)";
  const key = (x, y, f = W) => r(x, y, 8, 7, 2.5, f);
  const SYMBOLS = {
    bars: r(5, 50, 54, 8, 4, "#cfe6e4") + r(10, 34, 12, 17, 3.5, T) + r(26, 22, 12, 29, 3.5, T) + r(42, 7, 12, 44, 3.5, T) + line("M14 38v6M30 26v10M46 11v14", "rgba(255,255,255,.45)", 2.4),
    clip: r(10, 9, 44, 50, 8, B) + r(15, 15, 34, 39, 4, W) + r(22, 5, 20, 10, 4, B) + line("M20 25l3 3 5-6M20 35l3 3 5-6M20 45l3 3 5-6", "#3f9d95", 3) + line("M34 25h10M34 35h10M34 45h10", "#7ba3d6", 3),
    trend: r(4, 8, 56, 48, 9, "url(#g-pink)") + line("M12 16v32h40", "#f3a0a8", 3) + line("M19 40l10-12 9 7 13-18", "#ee7166", 4) + [[19, 40], [29, 28], [38, 35], [51, 17]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${C}"/>`).join(""),
    agree: `<circle cx="24" cy="32" r="19" fill="${O}"/><circle cx="41" cy="32" r="19" fill="${T}" fill-opacity=".86"/>` + line("M26.500 32l4.500 5 8-10", "#fff", 4.4) + line("M11 25a15 15 0 0 1 7-7", "rgba(255,255,255,.5)", 2.6),
    lens: line("M42 43l13 13", "#b94f7a", 9) + `<circle cx="27" cy="27" r="21" fill="${K}"/><circle cx="27" cy="27" r="14.500" fill="${W}"/>` + line("M27 20v14M20 27h14", "#ee7166", 5),
    calc: r(11, 4, 42, 56, 9, C) + r(17, 10, 30, 13, 4, "#f6e6db") + key(17, 28) + key(28, 28) + key(39, 28) + key(17, 38) + key(28, 38) + key(17, 48) + key(28, 48) + r(39, 38, 8, 17, 2.5, B)
  };
  const sprite = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>` +
    grad("g-teal", "#6cc3bb", "#3f9d95") + grad("g-coral", "#ffa294", "#ee7166") + grad("g-blue", "#93b9e8", "#6891cd") + grad("g-orange", "#ffc487", "#f4973a") +
    grad("g-berry", "#f39bbb", "#d9678f") + grad("g-white", "#ffffff", "#eeeef6") + grad("g-pink", "#fff5f7", "#fbdbe2") + `</defs>` +
    Object.entries(SYMBOLS).map(([k, v]) => `<symbol id="art-${k}" viewBox="0 0 64 64">${v}</symbol>`).join("") + `</svg>`;
  root.Art = { sprite, icon: (name, cls = "") => `<svg class="art ${cls}" viewBox="0 0 64 64" aria-hidden="true"><use href="#art-${name}"/></svg>` };
})(window);
