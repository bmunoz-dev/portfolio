/* eslint-disable -- a static mockup for the browser, outside the app */
// The stretched name (src/components/hero/nameRows.ts + HeroName.tsx), at rest, with its geometry exposed so a
// variant can place each letter itself.
const WIDTHS = [[138, 60, 150, 76, 124, 64], [150, 58, 134, 72, 150]];
const restCurve = (x) => 0.57 + 0.075 * Math.sin(6.2 * x * 0.95 + 0.7) + 0.03 * Math.sin(6.2 * x * 2.1 + 2.1);
function share(row, a, b) {
  let v = row ? -1 : 2;
  for (let k = 0; k <= 6; k++) {
    const s = restCurve(a + ((b - a) * k) / 6);
    v = row ? Math.max(v, s) : Math.min(v, s);
  }
  return v;
}
export function createName(mark) {
  const rows = ["BAYROL", "MUÑOZ"];
  mark.innerHTML = rows.map((w, r) => [...w].map((ch, i) =>
    `<span class="cell" data-row="${r}"><span class="glyph" style="--w:${WIDTHS[r][i]}">${ch}</span></span>`).join("")).join("");
  const els = [...mark.querySelectorAll(".cell")];
  const api = { cells: [], W: 0, HB: 0 };
  api.layout = (W, H) => {
    const c2d = document.createElement("canvas").getContext("2d");
    c2d.font = '900 100px Anybody';
    const h = c2d.measureText("H");
    const asc = h.fontBoundingBoxAscent, desc = h.fontBoundingBoxDescent, half = (100 - (asc + desc)) / 2;
    api.W = mark.clientWidth;
    const narrow = W < 768;
    api.HB = Math.round(narrow ? Math.max(150, H * 0.2) : Math.min(H * 0.36, api.W * 0.26));
    mark.style.height = `${api.HB}px`;
    const gapX = Math.max(3, api.W * 0.005);
    const gapY = Math.max(4, api.HB * 0.03);
    api.cells = els.map((el) => ({ el, glyph: el.firstElementChild, row: +el.dataset.row }));
    for (const r of [0, 1]) {
      const row = api.cells.filter((c) => c.row === r);
      row.forEach((c) => (c.glyph.style.fontSize = "100px"));
      const w100 = row.map((c) => c.glyph.offsetWidth);
      const size = ((api.W - gapX * (row.length - 1)) / w100.reduce((a, b) => a + b, 0)) * 100;
      let x = 0;
      row.forEach((c, i) => {
        const a = c2d.measureText(c.glyph.textContent).actualBoundingBoxAscent;
        c.ink = (a / 100) * size;
        c.w = (w100[i] * size) / 100;
        c.x = x;
        x += c.w + gapX;
        c.glyph.style.fontSize = `${size}px`;
        c.glyph.style.top = `${-((half + asc - a) / 100) * size}px`;
        c.el.style.width = `${c.w}px`;
        c.el.style.height = `${c.ink}px`;
        const split = share(r, c.x / api.W, (c.x + c.w) / api.W) * api.HB;
        c.top = r ? split + gapY / 2 : 0;
        c.h = r ? api.HB - c.top : split - gapY / 2;
      });
    }
    api.rest();
  };
  /** Places every letter through a map of the block's own y (0..HB) to a new y. */
  api.press = (g) => {
    for (const c of api.cells) {
      const a = g(c.top), b = g(c.top + c.h);
      c.el.style.transform = `translate(${c.x}px,${a}px) scaleY(${Math.max(0.0001, (b - a) / c.ink)})`;
      c.el.style.opacity = "";
    }
  };
  api.rest = () => api.press((y) => y);
  return api;
}
