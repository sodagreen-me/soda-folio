/* SODA·FOLIO — 样张 v2 */

const root = document.documentElement;
const KEY = "folio-theme";

function applyTheme(v) {
  root.dataset.theme = v === "dark" ? "dark" : "light";
  document.querySelectorAll("[data-theme-toggle]").forEach((b) => {
    b.textContent = v === "dark" ? "浅色" : "深色";
    b.setAttribute("aria-pressed", String(v === "dark"));
    b.title = v === "dark" ? "切换到浅色" : "切换到深色";
  });
}

applyTheme(localStorage.getItem(KEY) || "light");

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-theme-toggle]");
  if (!b) return;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem(KEY, next);
  applyTheme(next);
});

/* 光谱：行 = 专辑，列 = 曲目；深色块 = 吴青峰作词，绿块 = 他人作词 */
const ALBUMS = [
  { year: 2005, name: "同名专辑", tracks: 11, other: [4, 9] },
  { year: 2006, name: "小宇宙", tracks: 11, other: [] },
  { year: 2007, name: "无与伦比的美丽", tracks: 11, other: [7] },
  { year: 2009, name: "春·日光", tracks: 12, other: [] },
  { year: 2009, name: "夏/狂热", tracks: 12, other: [3] },
  { year: 2011, name: "你在烦恼什么", tracks: 12, other: [] },
  { year: 2013, name: "秋:故事", tracks: 14, other: [5, 11] },
  { year: 2015, name: "冬 未了", tracks: 15, other: [2] },
  { year: 2022, name: "不同名专辑", tracks: 21, other: [13, 17] },
  { year: 2022, name: "小宇宙 · 绿版", tracks: 21, other: [14] },
  { year: 2023, name: "无与伦比 · 绿版", tracks: 21, other: [9] },
  { year: 2024, name: "春·日光 · 绿版", tracks: 21, other: [] },
];

const NS = "http://www.w3.org/2000/svg";
function el(n, a) {
  const e = document.createElementNS(NS, n);
  for (const k in a) e.setAttribute(k, a[k]);
  return e;
}

function draw(svg) {
  const GL = 108, GR = 4, ROW = 22, BAR = 10, CELL = 17, W = 728;
  const H = ALBUMS.length * ROW + 12;
  const maxT = Math.max(...ALBUMS.map((a) => a.tracks));
  const span = Math.min(CELL, (W - GL - GR) / maxT);

  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "创作光谱：每行一张专辑，每格一首歌，绿色表示作词不是吴青峰");

  ALBUMS.forEach((al, i) => {
    const y = i * ROW + 4;

    const n = el("text", { x: 0, y: y + BAR - 1, class: "lb" });
    n.textContent = al.name;
    svg.appendChild(n);

    const yr = el("text", { x: GL - 20, y: y + BAR - 1, class: "lb", "text-anchor": "end" });
    yr.textContent = al.year;
    svg.appendChild(yr);

    svg.appendChild(el("line", { x1: 0, y1: y + BAR + 4, x2: W, y2: y + BAR + 4, class: "gl" }));

    for (let t = 1; t <= al.tracks; t++) {
      const g = el("g", {});
      const tip = el("title", {});
      tip.textContent = `${al.name} · 第 ${t} 首 · ${al.other.includes(t) ? "他人作词" : "吴青峰作词"}`;
      g.appendChild(tip);
      g.appendChild(
        el("rect", {
          x: GL + (t - 1) * span,
          y,
          width: Math.max(span - 3, 2),
          height: BAR,
          rx: 1,
          class: al.other.includes(t) ? "m2" : "m1",
        })
      );
      svg.appendChild(g);
    }
  });
}

document.querySelectorAll("svg[data-spectrum]").forEach(draw);
