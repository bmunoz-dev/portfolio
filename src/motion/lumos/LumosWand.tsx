"use client";

import { useEffect, useId, useRef, type RefObject } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getDive, onDive } from "../hero/diveStore";
import { useMotion } from "../MotionProvider";
import s from "./Lumos.module.css";
import { diveRadius, idlePoint, lightRadius, smooth, stepMotes, tiltFor, wandScale, type Mote } from "./lumosMath";

type Props = {
  /** The hero stage: pointer events, size and visibility are read from it. */
  stageRef: RefObject<HTMLElement | null>;
  /** The revealed layer: its mask follows `--lumos-x`, `--lumos-y` and `--lumos-r`, written here every frame. */
  xrayRef: RefObject<HTMLElement | null>;
  dict: Dictionary;
};

/** static → drawn once, moved only by a fine pointer; pointer → follows it, drifts when idle; auto → always drifts. */
type Mode = "static" | "pointer" | "auto";

const MOTES = 48;
const FRAME_MS = 1000 / 60;
const T_PER_FRAME = 0.008;
const FOLLOW = 0.12;
const BOOST_EASE = 0.06;
const TILT_EASE = 0.07;
const IDLE_AFTER_MS = 4000;
const MAXIMA_MS = 1400;
const HIDE_BELOW_SCROLL = 8;
const CONTROLS = "a, button, [role=tab]";
/** Tip to pommel end, in wand units (before `wandScale`). */
const WAND_LENGTH = 214;
/** Radius of the bloom element in CSS (Lumos.module.css), scaled to the light every frame. */
const BLOOM_R = 250;
/** Up to this dive the hero counts as at the top: the scrub settles a hair above 0, and the light must follow again. */
const DIVE_TOP = 0.001;
/** Past this dive the wand is no longer the cursor (the site cursor label comes back). */
const DIVE_HIDDEN = 0.02;
/** From this dive on the light is fully open and the ring gone: nothing the wand draws changes any more. */
const DIVE_STILL = 0.66;
/** The light's mask at rest (Hero.module.css): solid to 30% of the radius, 0.55 at 62%. */
const CORE_REST = 30;
const MID_REST = 62;

// Wand geometry from the approved preview, in wand units: the tip sits at the origin, the wand runs along +x.
const SHAFT = "M5 -1 Q70 -2.7 136 -3.7 L136 3.7 Q70 2.7 5 1 Z";
const GRIP =
  "M141 -4.9 C152 -6 160 -4.5 171 -5.5 C183 -6.6 193 -5.7 201 -5 L201 5 C193 5.7 183 6.6 171 5.5 C160 4.5 152 6 141 4.9 Z";
const CARVES = Array.from({ length: 7 }, (_, i) => 144 + i * 8);

const n = (v: number) => v.toFixed(2);
/** An opacity rounded to hundredths, written as "1" and "0" at the ends. */
const op = (v: number) => String(Math.round(v * 100) / 100);

/**
 * The Lumos wand: a lit wand over the hero whose light unmasks the revealed layer. The SVG is rendered once; every
 * frame only writes transforms, mote attributes and the mask variables. The loop runs only while the stage is on
 * screen and the tab is visible.
 *
 * Without the pin (touch, narrow, reduced motion) the wand fades out once the page scrolls. In the pinned hero
 * (`full`) scrolling is the descent instead (diveStore): the light's origin freezes where the wand is, the light opens
 * until it covers the stage with a ring on its soft edge, and the wand fades; back at the top it follows again.
 */
export function LumosWand({ stageRef, xrayRef, dict }: Props) {
  const { reduced, finePointer, full } = useMotion();
  const mode: Mode = reduced ? "static" : finePointer ? "pointer" : "auto";
  const id = useId().replace(/[^\w-]/g, "");
  const url = (name: string) => `url(#${id}-${name})`;

  const bloomRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const bodyRef = useRef<SVGGElement>(null);
  const shadowRef = useRef<SVGGElement>(null);
  const wandRef = useRef<SVGGElement>(null);
  const motesRef = useRef<SVGGElement>(null);
  const tipRef = useRef<SVGGElement>(null);
  const haloRef = useRef<SVGGElement>(null);
  const flareHRef = useRef<SVGGElement>(null);
  const flareVRef = useRef<SVGGElement>(null);
  const labelRef = useRef<SVGGElement>(null);
  const hintRef = useRef<SVGTextElement>(null);
  const maximaRef = useRef<SVGTextElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const xray = xrayRef.current;
    const bloom = bloomRef.current;
    const svg = svgRef.current;
    const ring = ringRef.current;
    const body = bodyRef.current;
    const shadow = shadowRef.current;
    const wand = wandRef.current;
    const tip = tipRef.current;
    const halo = haloRef.current;
    const flareH = flareHRef.current;
    const flareV = flareVRef.current;
    const label = labelRef.current;
    const hint = hintRef.current;
    const maxima = maximaRef.current;
    const motesGroup = motesRef.current;
    if (!stage || !xray || !bloom || !svg || !ring || !body || !shadow || !wand || !tip || !halo || !flareH || !flareV || !label || !hint || !maxima || !motesGroup)
      return;
    const circles = [...motesGroup.children] as SVGCircleElement[];
    const animated = mode !== "static";

    let w = 0;
    let h = 0;
    let k = 1;
    const measure = () => {
      const r = stage.getBoundingClientRect();
      w = r.width;
      h = r.height;
      k = wandScale(w);
    };
    measure();

    let t = 0;
    let { x, y } = idlePoint(0, w, h);
    let tx = x;
    let ty = y;
    let px = x;
    let ang = tiltFor(0);
    let boost = 0;
    let boostTo = 0;
    let boostTimer = 0;
    let pointerIn = false;
    let lastMove = 0;
    let motes: Mote[] = [];
    let motesShown = 0;
    let maximaShown: boolean | null = null;
    let moteClock = 0;
    let onScreen = true;
    let hidden = false;
    let marked: boolean | null = null;
    // In the pinned hero: how far it has descended (0 = at the top). While above 0 the light's origin stays put.
    let dive = full ? getDive(stage) : 0;
    // Last values written for the descent, so a still frame writes nothing new.
    let fadeShown = "";
    let ringShown = "";
    let edgeShown = "";
    let loop = 0;
    let last = 0;
    let pending = 0;

    // The descent: the light opens from the frozen origin to past the farthest corner, its mask narrows to a soft
    // edge (`feather`) with the ring half way across it, and the wand (with its tint) hands over to them and fades.
    const drawDive = (r: number, handover: number) => {
      const feather = Math.min(140, r * 0.35);
      const fade = op(1 - handover);
      if (fade !== fadeShown) {
        fadeShown = fade;
        body.setAttribute("opacity", fade);
      }
      const ringOpacity = op((1 - smooth(0.35, 0.66, dive)) * smooth(0, 0.04, dive));
      if (ringOpacity !== "0" || ringShown !== "0") {
        ringShown = ringOpacity;
        ring.setAttribute("opacity", ringOpacity);
        ring.setAttribute("cx", n(x));
        ring.setAttribute("cy", n(y));
        ring.setAttribute("r", n(Math.max(0, r - feather / 2)));
      }
      const core = CORE_REST + ((100 * (r - feather)) / r - CORE_REST) * handover;
      const mid = MID_REST + ((100 * (r - feather / 2)) / r - MID_REST) * handover;
      const edge = `${core.toFixed(1)}%|${mid.toFixed(1)}%`;
      if (edge !== edgeShown) {
        edgeShown = edge;
        xray.style.setProperty("--lumos-core", `${core.toFixed(1)}%`);
        xray.style.setProperty("--lumos-mid", `${mid.toFixed(1)}%`);
      }
    };

    const draw = () => {
      const base = lightRadius(w, h, boost, t);
      let r = base;
      let handover = 0;
      if (full) {
        r = diveRadius(base, Math.hypot(Math.max(x, w - x), Math.max(y, h - y)), dive);
        handover = smooth(0, 0.18, dive);
        drawDive(r, handover);
      }
      xray.style.setProperty("--lumos-x", `${x.toFixed(1)}px`);
      xray.style.setProperty("--lumos-y", `${y.toFixed(1)}px`);
      xray.style.setProperty("--lumos-r", `${r.toFixed(1)}px`);
      // The tint belongs to the wand's own light: it shrinks away with the wand instead of washing the open stage.
      const bloomR = base * (1 - handover);
      bloom.style.transform = `translate(${n(x)}px, ${n(y)}px) scale(${((bloomR * 0.95) / BLOOM_R).toFixed(3)})`;

      const pose = `translate(${n(x)} ${n(y)}) rotate(${n(ang)}) scale(${n(k)})`;
      wand.setAttribute("transform", pose);
      shadow.setAttribute("transform", `translate(16 24) ${pose}`);
      tip.setAttribute("transform", `translate(${n(x)} ${n(y)}) scale(${n(k)})`);
      // The halo grows with the pulse; the flares only get longer, never thicker.
      const pulse = n(1 + 0.07 * Math.sin(t * 9) + boost * 3);
      halo.setAttribute("transform", `scale(${pulse})`);
      flareH.setAttribute("transform", `scale(${pulse} 1)`);
      flareV.setAttribute("transform", `scale(1 ${pulse})`);

      const rad = (ang * Math.PI) / 180;
      label.setAttribute(
        "transform",
        `translate(${n(x + Math.cos(rad) * WAND_LENGTH * k + 14)} ${n(y + Math.sin(rad) * WAND_LENGTH * k + 20)})`,
      );
      const isMaxima = boost > 0.05;
      if (isMaxima !== maximaShown) {
        maximaShown = isMaxima;
        hint.setAttribute("opacity", isMaxima ? "0" : "1");
        maxima.setAttribute("opacity", isMaxima ? "1" : "0");
      }

      motes.forEach((m, i) => {
        const c = circles[i];
        c.setAttribute("cx", n(m.x));
        c.setAttribute("cy", n(m.y));
        c.setAttribute("r", n(m.r));
        c.setAttribute("opacity", n(m.life));
      });
      for (let i = motes.length; i < motesShown; i++) circles[i].setAttribute("opacity", "0");
      motesShown = motes.length;
    };

    // Motes live in 60 Hz steps, whatever the display rate.
    const stepMotesOnce = (vx: number) => {
      if (Math.random() < 0.3)
        motes.push({
          x: x + (Math.random() - 0.5) * 6,
          y,
          vx: (Math.random() - 0.5) * 0.3,
          vy: -0.25 - Math.random() * 0.45,
          life: 1,
          r: 0.7 + Math.random() * 1.4,
          phase: Math.random() * 6,
          decay: 0.008,
        });
      // Sparks fly off a fast-moving tip.
      if (Math.abs(vx) > 3 && Math.random() < 0.6)
        motes.push({
          x,
          y,
          vx: -vx * 0.15 + (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          life: 0.7,
          r: 0.6 + Math.random(),
          phase: 0,
          decay: 0.025,
        });
      motes = stepMotes(motes.slice(-MOTES), t);
    };

    const tick = (now: number) => {
      loop = 0;
      if (!shouldRun()) return;
      const f = last ? Math.min((now - last) / FRAME_MS, 4) : 1;
      last = now;
      const ease = (rate: number) => 1 - Math.pow(1 - rate, f);
      t += T_PER_FRAME * f;
      if (mode === "auto" || !pointerIn || now - lastMove > IDLE_AFTER_MS) ({ x: tx, y: ty } = idlePoint(t, w, h));
      // Descending, the light's origin stays where the wand was when the dive left the top.
      if (dive <= DIVE_TOP) {
        x += (tx - x) * ease(FOLLOW);
        y += (ty - y) * ease(FOLLOW);
      }
      boost += (boostTo - boost) * ease(BOOST_EASE);
      const vx = (x - px) / f;
      px = x;
      ang += (tiltFor(vx) - ang) * ease(TILT_EASE);
      for (moteClock += f; moteClock >= 1; moteClock -= 1) stepMotesOnce(vx);
      draw();
      loop = requestAnimationFrame(tick);
    };

    // Deep in the descent nothing moves until the dive changes (onDive draws that frame).
    const shouldRun = () => animated && onScreen && !hidden && dive < DIVE_STILL && document.visibilityState === "visible";
    const sync = () => {
      if (shouldRun()) {
        if (!loop) {
          last = 0;
          loop = requestAnimationFrame(tick);
        }
      } else if (loop) {
        cancelAnimationFrame(loop);
        loop = 0;
      }
    };
    // Static mode draws on demand, at most once a frame.
    const requestDraw = () => {
      if (!pending)
        pending = requestAnimationFrame(() => {
          pending = 0;
          draw();
        });
    };

    const setBoost = (on: boolean) => {
      boostTo = on ? 1 : 0;
      if (!animated) {
        boost = boostTo;
        requestDraw();
      }
    };

    // While the wand is hidden or the hero descends, it is not the cursor: the site cursor label comes back (isWandZone).
    const mark = () => {
      const on = hidden || dive > DIVE_HIDDEN;
      if (on === marked) return;
      marked = on;
      stage.toggleAttribute("data-wand-hidden", on);
    };

    const applyHidden = () => {
      const o = hidden ? "0" : "1";
      mark();
      svg.style.opacity = o;
      bloom.style.opacity = o;
      xray.style.opacity = o;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || mode === "auto" || (mode === "static" && !finePointer)) return;
      const r = stage.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      pointerIn = true;
      lastMove = performance.now();
      if (!animated) {
        x = tx;
        y = ty;
        requestDraw();
      }
    };
    const onLeave = () => {
      pointerIn = false;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button > 0) return;
      if (e.target instanceof Element && e.target.closest(CONTROLS)) return;
      window.clearTimeout(boostTimer);
      setBoost(true);
      boostTimer = window.setTimeout(() => setBoost(false), MAXIMA_MS);
    };
    // A touch that turns into a scroll is not a tap: the light goes back.
    const onCancel = () => {
      window.clearTimeout(boostTimer);
      if (boostTo) setBoost(false);
    };
    const onDiveChange = (value: number) => {
      dive = value;
      mark();
      sync();
      if (!loop) requestDraw();
    };
    const onScroll = () => {
      const next = window.scrollY > HIDE_BELOW_SCROLL;
      if (next === hidden) return;
      hidden = next;
      applyHidden();
      sync();
    };
    const onResize = () => {
      const [w0, h0] = [w, h];
      measure();
      if (w === w0 && h === h0) return;
      if (!animated && !pointerIn) ({ x, y } = idlePoint(0, w, h));
      // Static mode, or deep in the descent: no loop will pick the new size up.
      if (!loop) requestDraw();
    };

    stage.addEventListener("pointermove", onMove, { passive: true });
    stage.addEventListener("pointerleave", onLeave);
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointercancel", onCancel);
    // In the pinned hero scrolling is the descent, not a reason to hide.
    const offDive = full ? onDive(stage, onDiveChange) : null;
    if (!full) window.addEventListener("scroll", onScroll, { passive: true });
    // The stage can change size without a window resize (fonts, the pin, a mobile toolbar): watch the stage itself.
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
    if (ro) ro.observe(stage);
    else window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", sync);
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting;
            sync();
          });
    io?.observe(stage);

    hidden = !full && window.scrollY > HIDE_BELOW_SCROLL;
    applyHidden();
    draw();
    sync();

    return () => {
      offDive?.();
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", sync);
      ro?.disconnect();
      io?.disconnect();
      cancelAnimationFrame(loop);
      cancelAnimationFrame(pending);
      window.clearTimeout(boostTimer);
      stage.removeAttribute("data-wand-hidden");
      // A mode change keeps the same SVG and layer: leave no motes frozen on it and no descent behind.
      for (let i = 0; i < motesShown; i++) circles[i].setAttribute("opacity", "0");
      body.setAttribute("opacity", "1");
      ring.setAttribute("opacity", "0");
      xray.style.removeProperty("--lumos-core");
      xray.style.removeProperty("--lumos-mid");
    };
  }, [mode, finePointer, full, stageRef, xrayRef]);

  return (
    <>
      <div ref={bloomRef} className={s.bloom} aria-hidden="true" />
      <svg ref={svgRef} className={s.wand} aria-hidden="true" focusable="false">
        <defs>
          <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {/* The shaft and the grip are lit like cylinders: a bright band above the axis, dark below. */}
          <linearGradient id={`${id}-shaft`} gradientUnits="userSpaceOnUse" x1="0" y1="-4" x2="0" y2="4">
            <stop offset="0" stopColor="#3e3e46" />
            <stop offset=".28" stopColor="#f4f4f7" />
            <stop offset=".5" stopColor="#a4a4ae" />
            <stop offset=".8" stopColor="#3a3a42" />
            <stop offset="1" stopColor="#141418" />
          </linearGradient>
          <linearGradient id={`${id}-grip`} gradientUnits="userSpaceOnUse" x1="0" y1="-7" x2="0" y2="7">
            <stop offset="0" stopColor="#3a3542" />
            <stop offset=".28" stopColor="#9a92b2" />
            <stop offset=".55" stopColor="#2c2933" />
            <stop offset="1" stopColor="#09090c" />
          </linearGradient>
          <linearGradient id={`${id}-ferrule`} gradientUnits="userSpaceOnUse" x1="0" y1="-5" x2="0" y2="5">
            <stop offset="0" stopColor="#5b3fbf" />
            <stop offset=".3" stopColor="#e3d6ff" />
            <stop offset=".6" stopColor="#9b6bff" />
            <stop offset="1" stopColor="#2d1d63" />
          </linearGradient>
          <radialGradient id={`${id}-light`}>
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".14" stopColor="#efe6ff" stopOpacity=".95" />
            <stop offset=".4" stopColor="#9b6bff" stopOpacity=".42" />
            <stop offset="1" stopColor="#9b6bff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-gem`} cx=".35" cy=".35">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".3" stopColor="#c9b2ff" />
            <stop offset=".7" stopColor="#9b6bff" />
            <stop offset="1" stopColor="#2d1d63" />
          </radialGradient>
          <linearGradient id={`${id}-flare`} x1="0" x2="1">
            <stop offset="0" stopColor="#9b6bff" stopOpacity="0" />
            <stop offset=".5" stopColor="#ffffff" />
            <stop offset="1" stopColor="#9b6bff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* The edge of the opening light while the pinned hero descends (hidden at the top). */}
        <circle ref={ringRef} className={s.ring} r="0" opacity="0" data-lumos-ring />

        {/* Everything that is the wand itself: it fades as the hero descends, the ring stays. */}
        <g ref={bodyRef} opacity="1" data-wand-body>
          <g ref={shadowRef} fill="#000" opacity=".55" filter={url("soft")}>
            <path d={SHAFT} />
            <path d={GRIP} />
            <ellipse cx="206" cy="0" rx="7" ry="6.5" />
          </g>

          <g ref={wandRef}>
            <path d={SHAFT} fill={url("shaft")} />
            <path d="M18 -.5 Q80 -1.5 134 -2.1" stroke="#fff" strokeOpacity=".55" strokeWidth=".7" fill="none" />
            <path d="M26 .5 Q80 1.1 134 1.5 M44 -.1 Q70 -.4 96 -.6" stroke="#000" strokeOpacity=".28" strokeWidth=".5" fill="none" />
            <rect x="134" y="-4.8" width="5.4" height="9.6" rx="1" fill={url("ferrule")} />
            <rect x="140.2" y="-5.1" width="1.2" height="10.2" fill="#c9b2ff" opacity=".8" />
            <path d={GRIP} fill={url("grip")} />
            {CARVES.map((gx) => (
              <g key={gx} fill="none">
                <path d={`M${gx} -5 Q${gx + 4} 0 ${gx + 8} 5`} stroke="#000" strokeOpacity=".45" strokeWidth="1.2" />
                <path d={`M${gx + 1.3} -5 Q${gx + 5.3} 0 ${gx + 9.3} 5`} stroke="#c9b2ff" strokeOpacity=".3" strokeWidth=".8" />
              </g>
            ))}
            <path d="M143 -3.4 Q170 -4.4 199 -3.6" stroke="#fff" strokeOpacity=".16" strokeWidth="1" fill="none" />
            <ellipse cx="206" cy="0" rx="7" ry="6.5" fill={url("grip")} stroke="#9b6bff" strokeOpacity=".5" strokeWidth=".8" />
            <circle cx="206.4" cy="0" r="3.2" fill={url("gem")} />
            <circle cx="205.4" cy="-1.1" r=".8" fill="#fff" />
          </g>

          <g ref={motesRef} fill="#efe6ff" filter={url("glow")}>
            {Array.from({ length: MOTES }, (_, i) => (
              <circle key={i} r="0" opacity="0" />
            ))}
          </g>

          <g ref={tipRef}>
            <g ref={haloRef}>
              <circle r="64" fill={url("light")} opacity=".45" />
              <circle r="30" fill={url("light")} />
            </g>
            <g ref={flareHRef}>
              <rect x="-80" y="-.9" width="160" height="1.8" fill={url("flare")} opacity=".75" />
            </g>
            <g ref={flareVRef}>
              <rect x="-.7" y="-34" width="1.4" height="68" fill={url("flare")} opacity=".35" />
            </g>
            <circle r="2.8" fill="#fff" />
          </g>

          <g ref={labelRef} className={s.label}>
            <text ref={hintRef} opacity="1">
              {/* Without a fine pointer the light drifts on its own and a tap casts maxima. */}
              {finePointer ? dict.hero.lumos.hint : dict.hero.lumos.hintTouch}
            </text>
            <text ref={maximaRef} opacity="0">
              {dict.hero.lumos.maxima}
            </text>
          </g>
        </g>
      </svg>
    </>
  );
}
