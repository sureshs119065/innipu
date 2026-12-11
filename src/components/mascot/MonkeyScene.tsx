"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { useLang } from "@/stores/lang";
import { useMonkey } from "@/stores/monkey";
import { burst, type BurstKind } from "./effects";

type Props = {
  layerRef: RefObject<HTMLDivElement | null>;
  bubbleRef: RefObject<HTMLDivElement | null>;
  hitRef: RefObject<HTMLButtonElement | null>;
};

const BROWN = "#8B5A2B";
const CREAM = "#FFE3B8";
const MUZZLE = "#F5C896";
const PINK = "#FF9EC4";
const DARK = "#2A1620";
const HAT = "#FF8C7A";
const GOLD = "#F7C948";
const HEART = "#FF2E6E";

type Kind = "yum" | "crunch" | "sour" | "tongue" | "cool" | "burp" | "spin" | "belly" | "thumbs" | "rush";
type Phase = "idle" | "walk" | "juggle" | "grab" | "fly" | "chew" | "react";

const BY_SLUG: Record<string, Kind> = {
  "peanut-chikki": "crunch",
  "orange-candy": "sour",
  "pan-candy": "tongue",
  "mint-candy": "cool",
  "sweet-coconut-ball": "yum",
};
const RANDOM: Kind[] = ["yum", "burp", "spin", "belly", "thumbs"];
const JUGGLE = new Set(["sweet-coconut-ball", "sweet-house-bar"]);
const DUR: Record<Kind, number> = { yum: 1.8, crunch: 1.6, sour: 2, tongue: 1.8, cool: 2, burp: 1.8, spin: 1.6, belly: 1.8, thumbs: 1.6, rush: 2.6 };
const BURST: Record<Kind, BurstKind> = { yum: "hearts", crunch: "crumbs", sour: "sparkle", tongue: "stars", cool: "ice", burp: "sparkle", spin: "stars", belly: "hearts", thumbs: "stars", rush: "confetti" };

type Line = { en: string[]; ta: string[] };
const MSG: Record<string, Line> = {
  hello: { en: ["Hi friend!", "Ooh, candy!", "Tickle tickle!"], ta: ["வணக்கம் நண்பா!", "ஆஹா, மிட்டாய்!", "கிச்சு கிச்சு!"] },
  hungry: { en: ["Feed me!"], ta: ["எனக்கு மிட்டாய்!"] },
  yum: { en: ["Yum!"], ta: ["ம்ம்... சூப்பர்!"] },
  crunch: { en: ["Crunch crunch!"], ta: ["கரக் முரக்!"] },
  sour: { en: ["Sour! ...nice!"], ta: ["புளிப்பு! ஆனா சூப்பர்!"] },
  tongue: { en: ["Paan power!"], ta: ["பான் பவர்!"] },
  cool: { en: ["Brrr, so cool!"], ta: ["ஜில் ஜில்!"] },
  burp: { en: ["*burp* Excuse me!"], ta: ["ஏப்பம்! மன்னிக்கணும்!"] },
  spin: { en: ["Wheee!"], ta: ["ஹே ஹே!"] },
  belly: { en: ["Tummy happy!"], ta: ["வயிறு நிறைஞ்சுது!"] },
  thumbs: { en: ["Super tasty!"], ta: ["செம டேஸ்ட்!"] },
  rush: { en: ["SUGAR RUSH!"], ta: ["இனிப்பு ரஷ்!"] },
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const damp = (cur: number, target: number, rate: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const easeIO = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

type St = {
  phase: Phase; t: number; time: number;
  x: number; y: number; face: 1 | -1; walkAmt: number; yaw: number;
  tx: number; ty: number; target: HTMLElement | null; kind: "food" | "perch"; frac: number; perch: HTMLElement | null;
  slug: string; rest: number; last: HTMLElement | null; react: Kind;
  candyOn: boolean; cx: number; cy: number; csize: number; fx: number; fy: number;
  tex: THREE.Texture | null; texUrl: string;
  jumpT: number; tapN: number; blinkIn: number; blinkT: number; bubbleTimer: number; ev: number;
  top: number; nav: number; envT: number; heart: boolean; started: boolean;
  p: { armR: number; armL: number; headX: number; headY: number; headZ: number; sy: number; mouth: number; cheek: number; eyeY: number; tongue: number; lean: number; legL: number; legR: number; zoom: number };
};

const cache = new Map<string, THREE.Texture>();
let loader: THREE.TextureLoader | null = null;

function loadTex(url: string, s: St) {
  s.texUrl = url;
  s.tex = null;
  if (!url) return;
  const hit = cache.get(url);
  if (hit) {
    s.tex = hit;
    return;
  }
  if (!loader) {
    loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
  }
  loader.load(
    url,
    (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      cache.set(url, t);
      if (s.texUrl === url) s.tex = t;
    },
    undefined,
    () => {},
  );
}

function newState(): St {
  return {
    phase: "idle", t: 0, time: 0, x: -90, y: 0, face: 1, walkAmt: 0, yaw: 0.4,
    tx: 0, ty: 0, target: null, kind: "food", frac: 0.5, perch: null, slug: "", rest: 2.5, last: null, react: "yum",
    candyOn: false, cx: 0, cy: 0, csize: 50, fx: 0, fy: 0, tex: null, texUrl: "",
    jumpT: 0, tapN: 0, blinkIn: 3, blinkT: 0, bubbleTimer: 0, ev: 0,
    top: 64, nav: 0, envT: 0, heart: false, started: false,
    p: { armR: 0.12, armL: -0.12, headX: 0, headY: 0, headZ: 0, sy: 1, mouth: 0.05, cheek: 1, eyeY: 1, tongue: 0, lean: 0, legL: 0, legR: 0, zoom: 1 },
  };
}

function readEnv(s: St) {
  const cs = getComputedStyle(document.documentElement);
  s.top = parseFloat(cs.getPropertyValue("--top-h")) || 64;
  s.nav = parseFloat(cs.getPropertyValue("--nav-h")) || 0;
}

function Monkey({ layerRef, bubbleRef, hitRef }: Props) {
  const m = useRef<St>(newState());
  const root = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const bodyG = useRef<THREE.Group>(null);
  const headG = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const eyeR = useRef<THREE.Group>(null);
  const eyeL = useRef<THREE.Group>(null);
  const eyeMat = useRef<THREE.MeshStandardMaterial>(null);
  const mouth = useRef<THREE.Group>(null);
  const tongue = useRef<THREE.Mesh>(null);
  const cheekR = useRef<THREE.Mesh>(null);
  const cheekL = useRef<THREE.Mesh>(null);
  const tail = useRef<(THREE.Group | null)[]>([]);
  const candy = useRef<THREE.Group>(null);
  const plane = useRef<THREE.Mesh>(null);
  const planeMat = useRef<THREE.MeshBasicMaterial>(null);
  const ball = useRef<THREE.Mesh>(null);

  useEffect(() => {
    const s = m.current;
    return () => {
      window.clearTimeout(s.bubbleTimer);
      cache.forEach((t) => t.dispose());
      cache.clear();
    };
  }, []);

  useFrame((state, delta) => {
    const s = m.current;
    const dt = Math.min(delta, 0.05);
    const w = state.size.width;
    const h = state.size.height;
    const K = w < 640 ? 27 : 32;
    s.time += dt;
    s.envT -= dt;
    if (s.envT <= 0) {
      readEnv(s);
      s.envT = 0.5;
    }
    const floor = h - s.nav - 6;
    if (!s.started) {
      s.started = true;
      s.x = -90;
      s.y = floor;
    }
    const P = s.p;

    const say = (key: string) => {
      const el = bubbleRef.current;
      if (!el) return;
      const lang = useLang.getState().lang;
      const msg = pick(MSG[key][lang]);
      const n = useMonkey.getState().eaten;
      const a = el.querySelector("[data-msg]");
      const b = el.querySelector("[data-count]");
      if (a) a.textContent = msg;
      if (b) b.textContent = lang === "ta" ? `சாப்பிட்ட மிட்டாய்: ${n}` : `Candies eaten: ${n}`;
      el.style.opacity = "1";
      window.clearTimeout(s.bubbleTimer);
      s.bubbleTimer = window.setTimeout(() => {
        el.style.opacity = "0";
      }, 2400);
    };

    const stand = (r: DOMRect) => {
      const px = s.kind === "food" ? r.left + r.width / 2 : r.left + r.width * s.frac;
      return { x: clamp(px, 40, w - 40), y: clamp(r.top + 10, s.top + K * 3.8, floor) };
    };
    const inView = (r: DOMRect) => (s.kind === "food" ? r.bottom > s.top + 30 && r.top < floor - 20 && r.right > 0 && r.left < w : r.top > s.top + K * 3.6 && r.top < floor);

    const walkTo = (x: number, y: number, el: HTMLElement | null, kind: "food" | "perch") => {
      s.phase = "walk";
      s.t = 0;
      s.tx = x;
      s.ty = y;
      s.target = el;
      s.kind = kind;
    };
    const goIdle = (rest: number) => {
      s.phase = "idle";
      s.t = 0;
      s.rest = rest;
      s.target = null;
    };

    const pickFood = (forced: string | null) => {
      const els = Array.from(document.querySelectorAll<HTMLElement>("[data-monkey-food]"));
      const ok = els.filter((el) => {
        const r = el.getBoundingClientRect();
        const vis = Math.min(r.bottom, floor) - Math.max(r.top, s.top);
        return r.width > 40 && r.height > 40 && vis > Math.min(r.height, 200) * 0.6 && r.left > -10 && r.right < w + 10;
      });
      if (forced) {
        const f = ok.find((e) => e.dataset.monkeyFood === forced);
        if (f) return f;
      }
      const pool = ok.filter((e) => e !== s.last);
      const list = pool.length ? pool : ok;
      return list.length ? pick(list) : null;
    };
    const pickPerch = () => {
      const els = Array.from(document.querySelectorAll<HTMLElement>("[data-monkey-perch]"));
      const ok = els.filter((e) => {
        const r = e.getBoundingClientRect();
        return r.top > s.top + K * 3.8 && r.top < floor - 10 && e !== s.perch;
      });
      return ok.length ? pick(ok) : null;
    };

    const startNext = () => {
      const forced = useMonkey.getState().feedSlug;
      if (forced) useMonkey.getState().clearFeed();
      const wantPerch = !forced && Math.random() < 0.25;
      if (wantPerch) {
        const pe = pickPerch();
        if (pe) {
          s.frac = rand(0.12, 0.88);
          s.kind = "perch";
          const p = stand(pe.getBoundingClientRect());
          walkTo(p.x, p.y, pe, "perch");
          return;
        }
      }
      const el = pickFood(forced);
      if (el) {
        s.kind = "food";
        const p = stand(el.getBoundingClientRect());
        walkTo(p.x, p.y, el, "food");
        return;
      }
      if (forced) say("hungry");
      s.kind = "food";
      walkTo(rand(60, w - 60), floor, null, "food");
    };

    const takeCandy = () => {
      const el = s.target;
      if (!el) return;
      const img = el.querySelector("img");
      const box = (img ?? el).getBoundingClientRect();
      s.cx = box.left + box.width / 2;
      s.cy = box.top + box.height / 2;
      s.csize = clamp(Math.min(box.width, box.height) * 0.5, 36, 72);
      loadTex(el.dataset.monkeyImg || img?.currentSrc || img?.src || "", s);
      el.setAttribute("data-monkey-bite", "1");
      window.setTimeout(() => el.removeAttribute("data-monkey-bite"), 800);
      burst(layerRef.current, "sparkle", s.cx, s.cy, 6);
      s.candyOn = true;
    };

    const enterReact = (kind: Kind) => {
      s.phase = "react";
      s.t = 0;
      s.ev = 0;
      s.react = kind;
      burst(layerRef.current, BURST[kind], s.x, s.y - K * 2.4, kind === "rush" ? 16 : 9);
      say(kind);
    };

    // Taps from the hit button
    const tapN = useMonkey.getState().tapN;
    if (tapN !== s.tapN) {
      s.tapN = tapN;
      s.jumpT = 0.5;
      say("hello");
      burst(layerRef.current, "hearts", s.x, s.y - K * 2.6, 5);
    }

    // ---- State machine ----
    const mouthX = () => s.x + s.face * K * 0.15;
    const mouthY = () => s.y - K * 1.6;
    let hop = 0;
    let spin = 0;

    switch (s.phase) {
      case "idle": {
        s.t += dt;
        if (s.perch) {
          const r = s.perch.getBoundingClientRect();
          if (inView(r)) {
            const p = stand(r);
            s.x = damp(s.x, p.x, 8, dt);
            s.y = damp(s.y, p.y, 8, dt);
          } else {
            s.perch = null;
          }
        } else {
          s.y = damp(s.y, floor, 4, dt);
        }
        if (s.t > s.rest || useMonkey.getState().feedSlug) startNext();
        break;
      }
      case "walk": {
        s.t += dt;
        let tx = s.tx;
        let ty = s.ty;
        if (s.target) {
          const r = s.target.getBoundingClientRect();
          if (!inView(r)) {
            goIdle(0.4);
            break;
          }
          const p = stand(r);
          tx = p.x;
          ty = p.y;
        }
        const dx = tx - s.x;
        const dy = ty - s.y;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > 8) s.face = dx > 0 ? 1 : -1;
        if (dist < 8) {
          if (s.target) {
            s.perch = s.target;
            if (s.kind === "food") {
              s.last = s.target;
              s.slug = s.target.dataset.monkeyFood ?? "";
              s.phase = JUGGLE.has(s.slug) ? "juggle" : "grab";
              s.t = 0;
              if (s.phase === "juggle") takeCandy();
            } else {
              goIdle(rand(2.5, 4));
            }
          } else {
            goIdle(rand(2.5, 4));
          }
        } else {
          const sp = clamp(dist * 2.4, 150, 700);
          const step = Math.min(dist, sp * dt);
          s.x += (dx / dist) * step;
          s.y += (dy / dist) * step;
        }
        break;
      }
      case "juggle": {
        s.t += dt;
        const a = s.t * 9;
        s.cx = s.x + Math.sin(a) * K * 1.0;
        s.cy = s.y - K * 3.4 - Math.cos(a) * K * 0.35;
        if (s.t > 1.1) {
          s.phase = "grab";
          s.t = 0.2;
        }
        break;
      }
      case "grab": {
        s.t += dt;
        if (s.t > 0.45) {
          if (!s.candyOn) takeCandy();
          s.fx = s.cx;
          s.fy = s.cy;
          s.phase = "fly";
          s.t = 0;
        }
        break;
      }
      case "fly": {
        s.t += dt;
        const u = clamp(s.t / 0.7, 0, 1);
        const e = easeIO(u);
        s.cx = s.fx + (mouthX() - s.fx) * e;
        s.cy = s.fy + (mouthY() - s.fy) * e - Math.sin(Math.PI * u) * 70;
        if (u >= 1) {
          s.phase = "chew";
          s.t = 0;
        }
        break;
      }
      case "chew": {
        s.t += dt;
        s.cx = mouthX();
        s.cy = mouthY();
        if (s.t > 1.3) {
          s.candyOn = false;
          const n = useMonkey.getState().addEaten();
          const base = BY_SLUG[s.slug] ?? pick(RANDOM);
          enterReact(n % 10 === 0 ? "rush" : base);
        }
        break;
      }
      case "react": {
        s.t += dt;
        const dur = DUR[s.react];
        if (s.react === "sour" && s.ev === 0 && s.t > 0.8) {
          s.ev = 1;
          burst(layerRef.current, "hearts", s.x, s.y - K * 2.4, 6);
        }
        if (s.react === "rush" && s.ev < 2 && s.t > 0.6 + s.ev * 0.7) {
          s.ev++;
          burst(layerRef.current, "confetti", s.x, s.y - K * 2.4, 14);
        }
        if (s.t > dur) {
          s.heart = false;
          goIdle(rand(3, 6));
        }
        break;
      }
    }

    // ---- Pose targets ----
    P.armR = 0.12; P.armL = -0.12; P.headX = 0; P.headY = Math.sin(s.time * 0.6) * 0.18; P.headZ = Math.sin(s.time * 0.8) * 0.06;
    P.sy = 1 + Math.sin(s.time * 2.2) * 0.02; P.mouth = 0.05; P.cheek = 1; P.tongue = 0; P.lean = 0; P.legL = 0; P.legR = 0; P.zoom = 1;
    let heart = false;
    let eyeY = 1;

    s.blinkIn -= dt;
    if (s.blinkIn <= 0) {
      s.blinkT = 0.14;
      s.blinkIn = rand(2.5, 5);
    }
    if (s.blinkT > 0) {
      s.blinkT -= dt;
      eyeY = 0.1;
    }

    const walking = s.phase === "walk";
    s.walkAmt = damp(s.walkAmt, walking ? 1 : 0, 10, dt);
    if (s.walkAmt > 0.02) {
      const ph = s.time * 12;
      P.legL = Math.max(0, Math.sin(ph)) * 0.22 * s.walkAmt;
      P.legR = Math.max(0, -Math.sin(ph)) * 0.22 * s.walkAmt;
      P.armR = 0.12 + Math.sin(ph) * 0.5 * s.walkAmt;
      P.armL = -0.12 + Math.sin(ph) * 0.5 * s.walkAmt;
      hop += Math.abs(Math.sin(ph)) * 10 * s.walkAmt;
      P.lean = -s.face * 0.08 * s.walkAmt;
    }

    const t = s.t;
    if (s.phase === "juggle") {
      P.armR = 2.8 + Math.sin(t * 9) * 0.3;
      P.armL = -2.8 - Math.sin(t * 9 + 1) * 0.3;
      P.mouth = 0.3;
      P.headX = -0.15;
    } else if (s.phase === "grab") {
      const u = clamp(t / 0.45, 0, 1);
      P.armR = 0.12 + u * 0.9;
      P.armL = -0.12 - u * 0.9;
      P.headX = u * 0.35;
      P.sy = 1 - 0.08 * u;
    } else if (s.phase === "fly") {
      const u = clamp(t / 0.7, 0, 1);
      const e = easeIO(u);
      P.armR = 0.9 + e * 2.4;
      P.armL = -0.9 - e * 2.4;
      P.headX = 0.35 * (1 - u) - 0.1 * u;
      P.mouth = u > 0.55 ? 0.6 : 0.05;
    } else if (s.phase === "chew") {
      const a = t * Math.PI * 2 * (3 / 1.3);
      const open = 0.5 + 0.5 * Math.sin(a);
      P.armR = 3.3;
      P.armL = -3.3;
      P.mouth = 0.08 + open * 0.45;
      P.cheek = 1.35 + 0.1 * Math.sin(a);
      P.headX = Math.sin(a) * 0.08;
      eyeY = 0.7;
    } else if (s.phase === "react") {
      const u = t / DUR[s.react];
      const k = s.react;
      if (k === "yum") {
        heart = true;
        P.armR = 2.4 + Math.sin(t * 8) * 0.2;
        P.armL = -2.4 - Math.sin(t * 8 + 1) * 0.2;
        hop += Math.abs(Math.sin(t * 7)) * 12;
        P.headZ = Math.sin(t * 6) * 0.1;
        P.mouth = 0.35;
      } else if (k === "crunch") {
        P.headY = Math.sin(t * 30) * 0.12;
        P.mouth = 0.1 + 0.3 * Math.abs(Math.sin(t * 15));
        P.cheek = 1.3;
        eyeY = 0.6;
      } else if (k === "sour") {
        if (t < 0.8) {
          eyeY = 0.3;
          P.mouth = 0.12;
          P.headX = -0.1;
          P.cheek = 1.3;
          P.headZ = Math.sin(t * 30) * 0.05;
        } else {
          heart = true;
          P.armR = 2.4;
          P.armL = -2.4;
          hop += Math.abs(Math.sin(t * 7)) * 10;
          P.mouth = 0.3;
        }
      } else if (k === "tongue") {
        P.tongue = 1;
        P.mouth = 0.5;
        P.headZ = Math.sin(t * 7) * 0.15;
        P.armR = 2.5 + Math.sin(t * 9) * 0.3;
      } else if (k === "cool") {
        eyeY = 0.12;
        P.headZ = Math.sin(t * 3) * 0.18;
        P.mouth = 0.25;
        P.cheek = 1.25;
      } else if (k === "burp") {
        P.sy = 1 + 0.12 * Math.abs(Math.sin(t * 10));
        P.mouth = t > 0.3 && t < 0.8 ? 0.4 : 0.05;
        P.armR = 3.3;
        P.armL = -0.3;
      } else if (k === "spin") {
        spin = Math.PI * 2 * (1 - Math.pow(1 - clamp(u, 0, 1), 3));
        hop += Math.abs(Math.sin(t * 5)) * 18;
        P.armR = 2.4;
        P.armL = -2.4;
        P.mouth = 0.35;
      } else if (k === "belly") {
        P.armR = -0.9 + Math.sin(t * 9) * 0.15;
        P.armL = 0.9 - Math.sin(t * 9) * 0.15;
        P.sy = 1.04;
        P.mouth = 0.2;
        eyeY = 0.5;
      } else if (k === "thumbs") {
        P.armR = 2.9 + Math.sin(t * 6) * 0.1;
        P.headZ = 0.1;
        P.mouth = 0.3;
        eyeY = 0.6;
      } else {
        heart = true;
        spin = Math.PI * 4 * clamp(u, 0, 1);
        P.zoom = 1 + 0.3 * Math.sin(Math.PI * clamp(u, 0, 1));
        hop += Math.abs(Math.sin(t * 8)) * 22;
        P.armR = 2.4;
        P.armL = -2.4;
        P.mouth = 0.5;
      }
    }

    if (s.jumpT > 0) {
      s.jumpT -= dt;
      hop += Math.sin(Math.PI * (1 - clamp(s.jumpT / 0.5, 0, 1))) * 34;
    }

    // ---- Apply to the 3D rig ----
    const R = root.current;
    if (!R) return;
    s.yaw = damp(s.yaw, s.face * 0.4, 8, dt);
    const sc = K * P.zoom;
    R.scale.setScalar(sc);
    R.position.set(s.x - w / 2, h / 2 - s.y + hop, 0);
    R.rotation.set(0, s.yaw + spin, damp(R.rotation.z, P.lean, 10, dt));
    if (shadow.current) {
      shadow.current.position.set(s.x - w / 2, h / 2 - s.y - 2, -20);
      const ss = 1 - Math.min(hop, 60) / 120;
      shadow.current.scale.set(K * 0.9 * ss, K * 0.25 * ss, 1);
    }
    const lerpRot = (g: THREE.Object3D | null, axis: "x" | "y" | "z", v: number, rate = 14) => {
      if (g) g.rotation[axis] = damp(g.rotation[axis], v, rate, dt);
    };
    if (bodyG.current) bodyG.current.scale.y = damp(bodyG.current.scale.y, P.sy, 12, dt);
    lerpRot(headG.current, "x", P.headX);
    lerpRot(headG.current, "y", P.headY);
    lerpRot(headG.current, "z", P.headZ);
    lerpRot(armR.current, "z", P.armR);
    lerpRot(armL.current, "z", P.armL);
    if (legR.current) legR.current.position.y = 0.6 + damp(legR.current.position.y - 0.6, P.legR, 18, dt);
    if (legL.current) legL.current.position.y = 0.6 + damp(legL.current.position.y - 0.6, P.legL, 18, dt);

    const hp = heart ? 1 + 0.15 * Math.sin(s.time * 14) : 1;
    [eyeR.current, eyeL.current].forEach((e) => e?.scale.set(hp, hp * damp(e.scale.y / hp || 1, eyeY, 24, dt), hp));
    if (heart !== s.heart) {
      s.heart = heart;
      eyeMat.current?.color.set(heart ? HEART : DARK);
    }
    if (mouth.current) mouth.current.scale.y = damp(mouth.current.scale.y, P.mouth, 18, dt);
    if (tongue.current) tongue.current.scale.setScalar(damp(tongue.current.scale.x, P.tongue, 14, dt) + 0.001);
    [cheekR.current, cheekL.current].forEach((c) => c?.scale.setScalar(damp(c.scale.x, P.cheek, 14, dt)));
    tail.current.forEach((g, i) => {
      if (g) g.rotation.z = (i === 0 ? -0.2 : 0.35) + Math.sin(s.time * 3 - i * 0.7) * 0.16 * (1 + i * 0.25);
    });

    // Candy being eaten (a copy: the product on the page is never touched)
    if (candy.current) {
      candy.current.visible = s.candyOn;
      if (s.candyOn) {
        let size = s.csize;
        if (s.phase === "fly") size *= 1 - 0.4 * easeIO(clamp(s.t / 0.7, 0, 1));
        else if (s.phase === "chew") size = s.csize * 0.6 * (1 - clamp(s.t / 1.3, 0, 1)) * (1 + 0.12 * Math.sin(s.t * 20));
        else if (s.phase === "juggle") size = s.csize * 0.7;
        candy.current.position.set(s.cx - w / 2, h / 2 - s.cy, 150);
        candy.current.scale.setScalar(Math.max(size, 0.01));
        candy.current.rotation.y = s.phase === "fly" ? clamp(s.t / 0.7, 0, 1) * 12 : s.time * 3;
        candy.current.rotation.z = Math.sin(s.time * 6) * 0.2;
        const tex = s.tex;
        if (plane.current) plane.current.visible = !!tex;
        if (ball.current) ball.current.visible = !tex;
        if (tex && planeMat.current && planeMat.current.map !== tex) {
          planeMat.current.map = tex;
          planeMat.current.needsUpdate = true;
        }
        if (tex && plane.current) {
          const img = tex.image as { width?: number; height?: number } | undefined;
          const ratio = img?.width && img?.height ? img.width / img.height : 1;
          plane.current.scale.set(Math.min(1, ratio), Math.min(1, 1 / ratio), 1);
        }
      }
    }

    // ---- DOM overlays follow the monkey ----
    const hop2 = hop;
    const headTop = s.y - K * 3.6 * P.zoom - hop2;
    const bub = bubbleRef.current;
    if (bub) {
      const bx = clamp(s.x, 90, w - 90);
      const by = Math.max(headTop - 6, s.top + 56);
      bub.style.transform = `translate3d(${bx}px,${by}px,0) translate(-50%,-100%)`;
    }
    const hit = hitRef.current;
    if (hit) {
      hit.style.transform = `translate3d(${s.x - 22}px,${s.y - K * 2.6 - 22 - hop2}px,0)`;
      hit.style.pointerEvents = s.phase === "idle" ? "auto" : "none";
    }
  });

  const tailSeg = (i: number): ReactNode =>
    i >= 6 ? null : (
      <group
        key={i}
        ref={(g) => {
          tail.current[i] = g;
        }}
        position={i === 0 ? [0.5, -0.45, -0.2] : [0.2, 0, 0]}
      >
        <mesh position={[0.1, 0, 0]}>
          <sphereGeometry args={[0.13 - i * 0.008, 12, 10]} />
          <meshStandardMaterial color={i === 5 ? CREAM : BROWN} roughness={0.5} />
        </mesh>
        {tailSeg(i + 1)}
      </group>
    );

  const arm = (side: 1 | -1) => (
    <group ref={side === 1 ? armR : armL} position={[0.66 * side, 0.35, 0]}>
      <mesh position={[0, -0.32, 0]}>
        <capsuleGeometry args={[0.14, 0.5, 6, 12]} />
        <meshStandardMaterial color={BROWN} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.74, 0]}>
        <sphereGeometry args={[0.19, 16, 12]} />
        <meshStandardMaterial color={CREAM} roughness={0.5} />
      </mesh>
    </group>
  );
  const leg = (side: 1 | -1) => (
    <group ref={side === 1 ? legR : legL} position={[0.3 * side, 0.6, 0.05]}>
      <mesh position={[0, -0.25, 0]}>
        <capsuleGeometry args={[0.17, 0.28, 6, 12]} />
        <meshStandardMaterial color={BROWN} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.52, 0.1]} scale={[1, 0.55, 1.4]}>
        <sphereGeometry args={[0.24, 16, 12]} />
        <meshStandardMaterial color={CREAM} roughness={0.5} />
      </mesh>
    </group>
  );
  const ear = (side: 1 | -1) => (
    <group position={[0.78 * side, 0.2, 0]}>
      <mesh>
        <sphereGeometry args={[0.27, 20, 16]} />
        <meshStandardMaterial color={BROWN} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.12]} scale={[1, 1, 0.4]}>
        <sphereGeometry args={[0.17, 16, 12]} />
        <meshStandardMaterial color={PINK} roughness={0.5} />
      </mesh>
    </group>
  );
  const eye = (side: 1 | -1) => (
    <group ref={side === 1 ? eyeR : eyeL} position={[0.27 * side, 0.12, 0.66]}>
      <mesh>
        <sphereGeometry args={[0.14, 16, 12]} />
        <meshStandardMaterial ref={side === 1 ? eyeMat : undefined} color={DARK} roughness={0.15} />
      </mesh>
      <mesh position={[0.04, 0.05, 0.11]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );

  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[-300, 500, 800]} intensity={2} />
      <directionalLight position={[400, 100, 300]} intensity={0.6} color={PINK} />

      <mesh ref={shadow}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      <group ref={root}>
        <group ref={bodyG} position={[0, 1.0, 0]}>
          <mesh scale={[1, 1.1, 0.9]}>
            <sphereGeometry args={[0.62, 32, 24]} />
            <meshStandardMaterial color={BROWN} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.05, 0.38]} scale={[0.8, 0.9, 0.5]}>
            <sphereGeometry args={[0.5, 24, 18]} />
            <meshStandardMaterial color={CREAM} roughness={0.5} />
          </mesh>
          {arm(1)}
          {arm(-1)}
          {tailSeg(0)}
        </group>
        {leg(1)}
        {leg(-1)}

        <group ref={headG} position={[0, 2.3, 0]}>
          <mesh scale={[1.05, 0.95, 0.95]}>
            <sphereGeometry args={[0.72, 32, 24]} />
            <meshStandardMaterial color={BROWN} roughness={0.5} />
          </mesh>
          {ear(1)}
          {ear(-1)}
          <mesh position={[0, -0.08, 0.4]} scale={[1.1, 0.88, 0.55]}>
            <sphereGeometry args={[0.5, 24, 18]} />
            <meshStandardMaterial color={CREAM} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.3, 0.62]} scale={[1.2, 0.85, 0.7]}>
            <sphereGeometry args={[0.27, 20, 16]} />
            <meshStandardMaterial color={MUZZLE} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.2, 0.86]} scale={[1.4, 1, 1]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial color={DARK} roughness={0.3} />
          </mesh>
          <group ref={mouth} position={[0, -0.42, 0.84]} scale={[1, 0.05, 1]}>
            <mesh scale={[1.3, 1, 0.45]}>
              <sphereGeometry args={[0.14, 14, 10]} />
              <meshStandardMaterial color="#5A1A2A" roughness={0.6} />
            </mesh>
          </group>
          <mesh ref={tongue} position={[0, -0.52, 0.82]} scale={0.001}>
            <sphereGeometry args={[0.11, 12, 10]} />
            <meshStandardMaterial color={HEART} roughness={0.4} />
          </mesh>
          {eye(1)}
          {eye(-1)}
          <mesh ref={cheekR} position={[0.5, -0.3, 0.5]}>
            <sphereGeometry args={[0.17, 14, 10]} />
            <meshStandardMaterial color={PINK} roughness={0.6} transparent opacity={0.7} />
          </mesh>
          <mesh ref={cheekL} position={[-0.5, -0.3, 0.5]}>
            <sphereGeometry args={[0.17, 14, 10]} />
            <meshStandardMaterial color={PINK} roughness={0.6} transparent opacity={0.7} />
          </mesh>
          <group position={[0, 0.72, 0]} rotation={[0, 0, 0.25]}>
            <mesh position={[0, 0.3, 0]}>
              <coneGeometry args={[0.32, 0.65, 24]} />
              <meshStandardMaterial color={HAT} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.66, 0]}>
              <sphereGeometry args={[0.1, 12, 10]} />
              <meshStandardMaterial color={GOLD} roughness={0.4} />
            </mesh>
          </group>
        </group>
      </group>

      <group ref={candy} visible={false}>
        <mesh ref={plane} visible={false}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial ref={planeMat} transparent side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh ref={ball} scale={0.5}>
          <sphereGeometry args={[0.7, 20, 16]} />
          <meshStandardMaterial color={PINK} roughness={0.3} />
        </mesh>
      </group>
    </>
  );
}

export function MonkeyScene(props: Props) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const onVis = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  const coarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  return (
    <Canvas
      orthographic
      flat
      frameloop={visible ? "always" : "never"}
      style={{ pointerEvents: "none" }}
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 1000], near: 1, far: 3000, zoom: 1 }}
      gl={{ alpha: true, antialias: !coarse, powerPreference: "low-power" }}
    >
      <Monkey {...props} />
    </Canvas>
  );
}
