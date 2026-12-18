/* eslint-disable -- a static mockup for the browser, outside the app */
// One stage, every frame a pure function of the scroll `s`: each variant draws the way from the hero to the pinned
// Drops over one screen, and from there the site's real card stack takes over (src/motion/drops/dropsTimeline.ts).
import { createField } from "./stars.js";
import { createName } from "./name.js";

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const V = q.get("v") || "hoy";
const el = Object.fromEntries(["track", "stage", "hero", "stars", "inner", "mark", "heroShade", "drops", "tag", "cta", "t", "frame", "cut", "ground", "layout", "sill", "pause", "cur", "kind", "bars"].map((k) => [k, $(k)]));
const cards = [...document.querySelectorAll(".card")];
const shades = cards.map((c) => c.querySelector(".shade"));
const infos = [...document.querySelectorAll(".info")];
const fills = [...el.bars.querySelectorAll("i")];
const sillLinks = [...el.sill.querySelectorAll("a")];
const KINDS = ["CASE STUDY", "SIDE PROJECT", "CASE STUDY"];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const span = (p, a, b) => clamp((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const out2 = (t) => 1 - (1 - t) ** 2;
const ty = (node, y) => (node.style.transform = `translate3d(0,${y}px,0)`);

const name = createName(el.mark);
const field = createField(el.stars);
let W = 0, H = 0;
let dolly = 0, trail = 0, starsOn = true;
const siteDolly = (s) => smooth(clamp(s / (H * 0.45)));

/* ---------- the site's card stack, from the moment Drops pins ---------- */
const SLIDE = 0.45;
function stack(u) {
  const n = cards.length;
  let a = 0;
  for (let i = 1; i < n; i++) if (u >= i + SLIDE / 2) a = i;
  cards.forEach((c, i) => {
    let depth = 0;
    for (let k = i + 1; k < n; k++) depth += out2(clamp((u - k) / SLIDE));
    const inn = i ? clamp((u - i) / SLIDE) : 1;
    const y = i ? H * (1 - out2(inn)) : 0;
    c.style.transform = `translate3d(0,${y - 14 * depth}px,0) scale(${1 - 0.06 * depth})`;
    c.style.setProperty("--open", i ? smooth(inn) : 1);
    c.style.opacity = 1;
    shades[i].style.opacity = 0.4 * Math.min(1, depth);
    c.classList.toggle("covered", i < a);
  });
  fills.forEach((f, i) => (f.style.transform = `scaleX(${clamp(u - i)})`));
  infos.forEach((x, i) => x.classList.toggle("on", i === a));
  sillLinks.forEach((x, i) => x.classList.toggle("on", i === a));
  el.cur.textContent = `0${a + 1}`;
  el.kind.textContent = KINDS[a];
}

/* ---------- the ways in ---------- */
const flow = (s) => {
  ty(el.hero, -s);
  ty(el.stars, Math.min(s, H)); // the field stays in the viewport, cut by the hero
  ty(el.drops, Math.max(0, H - s));
};

const variants = {
  /* What the site does today: both sections move with the page, only the camera flies. */
  hoy(p, s) { flow(s); dolly = siteDolly(s); },

  /* 1 · The hero holds still and Drops slides over it, the way each card slides over the one before. */
  cubrir(p, s) {
    ty(el.drops, H - s);
    el.heroShade.style.opacity = 0.5 * p;
  },

  /* 2 · The page moves as today; the first card's name opens to its full width as it comes in, like the other cards. */
  apertura(p, s) {
    flow(s);
    dolly = siteDolly(s);
    cards[0].style.setProperty("--open", smooth(span(p, 0.35, 1)));
  },

  /* 3 · The hero's text fades as it leaves, so the cloud is alone for a moment before Drops. */
  fundido(p, s) {
    flow(s);
    dolly = siteDolly(s);
    const o = 1 - smooth(span(p, 0.08, 0.5));
    el.inner.style.opacity = o;
    el.inner.style.visibility = o ? "" : "hidden";
  },

  /* From north.cloud: the text leaves, the cloud stays, and a frame opens until it is the first card. */
  marco(p, s) {
    ty(el.inner, -s);
    dolly = siteDolly(s);
    const t = smooth(span(p, 0.22, 0.94));
    const a = box.start, b = box.card;
    const x = a.x + (b.x - a.x) * t, w = a.w + (b.w - a.w) * t;
    // Its top edge never climbs over the name: it follows the name up until it reaches the card's.
    const y = Math.max(a.y + (b.y - a.y) * t, box.end - s + 18), h = a.y + a.h + (b.y + b.h - a.y - a.h) * t - y;
    const on = span(p, 0.22, 0.3);
    el.frame.style.cssText = `transform:translate(${x}px,${y}px);width:${w}px;height:${h}px;opacity:${on * (1 - span(p, 0.94, 1))}`;
    // The card is already in its place: the frame is a window onto it. Past the end nothing is clipped (its shadow shows).
    cards[0].style.clipPath = p < 1 ? `inset(${y - b.y}px ${b.x + b.w - x - w}px ${b.y + b.h - y - h}px ${x - b.x}px)` : "";
    cards[0].style.opacity = on;
    const rest = smooth(span(p, 0.86, 1));
    for (const n of [el.ground, aside, el.bars]) n.style.opacity = rest;
  },

  /* From vault.hyperiux.com: the cloud stays, and Drops comes over it as a narrower panel that widens to the edges. */
  panel(p, s) {
    ty(el.inner, -s);
    dolly = siteDolly(s);
    el.drops.style.transform = `translate3d(0,${H - s}px,0) scale(${0.84 + 0.16 * smooth(span(p, 0.15, 1))})`;
  },

  /* From santalarch.com: the name goes out at a fixed line; when nothing is left of it, a hard cut to Drops. */
  corte(p, s) {
    ty(el.inner, -s);
    dolly = siteDolly(s);
    const line = H / 2;
    for (const [n, top] of [[el.cta, box.cta], [el.t, box.t]]) n.style.clipPath = `inset(${Math.max(0, line - top + s)}px -20px -20px -20px)`;
    el.cut.style.opacity = span(p, 0, 0.08);
    const cut = p >= 0.86;
    el.drops.style.visibility = cut ? "" : "hidden";
    el.cut.style.visibility = cut ? "hidden" : "";
  },

  /* From genomines.com: the hero pulls in from the edges into a card, like the project cards, and leaves whole. */
  tarjeta(p, s) {
    const t = smooth(span(p, 0, 0.4)), k = 1 - 0.1 * t;
    el.hero.style.transform = `translate3d(0,${-s}px,0) scale(${k})`;
    el.hero.style.boxShadow = `${5 * t}px ${5 * t}px 0 var(--acc-line)`;
    el.hero.querySelector(".edge").style.opacity = t;
    ty(el.stars, Math.min(s / k, H));
    ty(el.drops, Math.max(0, H - s));
    dolly = siteDolly(s);
  },
};

/* ---------- third round: the principle behind each reference, not its shape ---------- */
let flip = null;
Object.assign(variants, {
  /* Drops' own heading is the bottom edge of the first screen; it rides up with the page and docks as the top bar. */
  umbral(p, s) {
    ty(el.hero, -s);
    ty(el.stars, Math.min(s, H));
    ty(el.drops, L - s);
    dolly = siteDolly(s);
    el.sill.style.setProperty("--go", 1 - span(p, 0, 0.3));
  },

  /* The hero holds still while the name's purple rises over it; what it covers swaps its colours. */
  relevo(p, s) {
    const lead = Math.max(0, H - 1.7 * s), tail = Math.min(H, L - s);
    flip.style.clipPath = `inset(${lead}px 0 ${H - tail}px 0)`;
    ty(el.drops, tail);
  },

  /* The page moves as today; the cloud answers the scroll: its particles draw out into vertical lines. */
  estela(p, s) {
    flow(s);
    trail = smooth(span(p, 0, 0.55));
  },

  /* The page moves as today over a still cloud, with one sentence alone on screen before Drops. */
  pausa(p, s) {
    ty(el.inner, -s);
    ty(el.pause, 1.22 * H - s);
    ty(el.drops, Math.min(H, L - s));
    dolly = siteDolly(s);
  },
});
const variant = variants[V] || variants.hoy;
const LENGTH = { corte: 0.7, relevo: 1.25, pausa: 1.6 }; // screens from the hero to the pinned Drops
if (V === "umbral") el.sill.querySelector(".sill-title").append($("w"));
const aside = document.querySelector(".aside");
const box = {}; // where things rest, measured in layout()
el.stage.classList.add(`v-${V}`);

/* ---------- measuring ---------- */
function fitCards() {
  for (const c of cards) {
    const h = c.querySelector("h3"), rows = [...h.children];
    h.style.setProperty("--open", 1);
    h.style.setProperty("--fs", "100px");
    const at = (r, wd) => (r.style.setProperty("--wd", wd), r.offsetWidth);
    const aw = h.clientWidth, ah = h.clientHeight;
    const fs = Math.min(ah / rows.length / 0.82, (100 * aw * 0.985) / Math.max(...rows.map((r) => at(r, 50))));
    h.style.setProperty("--fs", `${fs}px`);
    for (const r of rows) {
      let lo = 50, hi = 150;
      if (at(r, 150) > aw * 0.985) { for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; at(r, m) > aw * 0.985 ? (hi = m) : (lo = m); } } else lo = 150;
      r.style.setProperty("--wd", lo);
    }
    h.style.removeProperty("--open");
  }
}
const plain = () => innerWidth < 768 || matchMedia("(prefers-reduced-motion: reduce)").matches;
let L = 1;
function layout() {
  const still = plain();
  document.documentElement.classList.toggle("plain", still);
  for (const n of [el.hero, el.drops, el.stars, el.inner, el.pause, ...cards]) n.style.transform = "";
  for (const n of [el.cta, el.t, cards[0]]) n.style.clipPath = "";
  for (const n of [el.drops, el.hero]) n.style.visibility = "";
  for (const n of [el.ground, aside, el.bars]) n.style.opacity = "";
  W = el.stage.clientWidth;
  H = still ? innerHeight : el.stage.clientHeight;
  const sill = V === "umbral" ? el.sill.offsetHeight : 0;
  name.layout(W, H - sill);
  fitCards();
  const s = Math.min(devicePixelRatio || 1, 1.25);
  field.resize(Math.round(W * s), Math.round((still ? el.hero.clientHeight : H) * s));
  L = H * (LENGTH[V] || 1) - sill;
  if (V === "relevo") {
    flip?.remove();
    flip = document.createElement("div");
    flip.className = "flip";
    flip.inert = true;
    flip.setAttribute("aria-hidden", "true");
    const copy = el.inner.cloneNode(true);
    for (const n of [copy, ...copy.querySelectorAll("[id]")]) n.removeAttribute("id");
    flip.append(copy);
    el.inner.after(flip);
  }
  const at = (n) => { const r = n.getBoundingClientRect(), o = el.stage.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; };
  box.card = at(cards[0]);
  box.cta = at(el.cta).y;
  box.t = at(el.t).y;
  box.end = box.t + el.t.offsetHeight;
  box.start = { w: W * 0.14, h: H * 0.1, x: W * 0.43, y: H * 0.84 };
  el.track.style.height = `${L + 2.4 * H + H}px`;
  last = null;
}

/* ---------- frame ---------- */
let last = null, was = "", clock = 2, then = 0, lit = 0;
function frame(now) {
  const dt = then ? Math.min(0.05, (now - then) / 1000) : 0;
  then = now;
  clock += dt;
  if (!plain()) {
    const s = scrollY;
    if (s !== last) {
      last = s;
      const p = clamp(s / L);
      stack(Math.max(0, (s - L) / (0.8 * H)));
      starsOn = p < 1;
      el.hero.style.visibility = starsOn ? "" : "hidden";
      variant(p, Math.min(s, L));
      lit = 0;
      parent?.postMessage?.({ p, s: s / H }, location.origin);
    }
  } else { starsOn = scrollY < H; dolly = trail = 0; }
  if (starsOn && now - lit > 33 && (!matchMedia("(prefers-reduced-motion: reduce)").matches || !was)) {
    lit = now;
    was = "drawn";
    field.render(clock, innerWidth < 768, dolly, trail);
  }
  requestAnimationFrame(frame);
}

/* ---------- scroll ---------- */
const lenis = plain() ? null : new Lenis({ lerp: 0.1 });
if (lenis) { const tick = (t) => { lenis.raf(t); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
window.play = () => {
  if (!lenis) return scrollTo({ top: H, behavior: "smooth" });
  lenis.scrollTo(0, { immediate: true, force: true });
  setTimeout(() => lenis.scrollTo(L + 0.25 * H, { duration: 3.4, easing: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2), force: true }), 500);
};
window.seek = (p) => { lenis ? lenis.scrollTo(p * L, { immediate: true, force: true }) : scrollTo(0, p * H); };
document.querySelector("[data-go]").addEventListener("click", (e) => { e.preventDefault(); window.play(); });
sillLinks.forEach((a, i) => a.addEventListener("click", (e) => {
  e.preventDefault();
  if (!lenis) return cards[i].scrollIntoView({ block: "center" });
  lenis.scrollTo(L + (i ? i + 0.5 : 0) * 0.8 * H, { duration: 1.4 });
}));
document.querySelector("[data-stay]").addEventListener("click", (e) => e.preventDefault());

await Promise.all(["400 40px Anton", "900 40px Anybody", "400 16px 'JetBrains Mono'", "500 16px 'JetBrains Mono'", "400 16px Inter"].map((f) => document.fonts.load(f, "BAYROLMUÑZ+").catch(() => {})));
layout();
lenis?.resize();
let rz = 0;
addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { layout(); lenis?.resize(); }, 120); });
if (q.has("p")) window.seek(+q.get("p"));
requestAnimationFrame(frame);
document.documentElement.dataset.ready = "";
