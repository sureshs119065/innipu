"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { STAGE as SHOWCASE, stageIndex } from "@/lib/home-stage";
import { STAGE_DELAY, setStageFlavor, useStageFlavor } from "@/stores/stage";

const N = SHOWCASE.length;
const STEP = (Math.PI * 2) / N;
export type SceneVariant = "ring" | "stage";
// ring: carousel orbit (green section). stage: cover-flow with a big centre product, spotlight and floor halo (purple hero).
const CFG = {
  ring: { size: 3.3, radius: 2.3, lift: 0 },
  stage: { size: 3.9, radius: 2.3, lift: 0.2 },
} as const;

// Soft round floor shadow, drawn once.
function makeShadow() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(0,0,0,0.55)");
  r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Soft radial glow, used additively behind and under the centre product.
function makeGlow(rgb: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, `rgba(${rgb},0.9)`);
  r.addColorStop(0.45, `rgba(${rgb},0.28)`);
  r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function Particles({ animate }: { animate: boolean }) {
  const ghee = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const data = useMemo(
    () =>
      Array.from({ length: 22 }, () => ({
        a: Math.random() * 6.283,
        r: 1.2 + Math.random() * 0.5,
        y: Math.random() * 3.2,
        s: 0.1 + Math.random() * 0.15,
        w: (Math.random() - 0.5) * 0.5,
        sc: 0.6 + Math.random() * 0.6,
      })),
    [],
  );
  useFrame(({ clock }) => {
    const m = ghee.current;
    if (!m) return;
    const t = animate ? clock.elapsedTime : 0;
    data.forEach((p, i) => {
      const y = ((p.y + t * p.s) % 3.2) - 1.6;
      const a = p.a + t * p.w;
      dummy.position.set(Math.cos(a) * p.r, y, Math.sin(a) * p.r * 0.5 + 0.2);
      dummy.scale.setScalar(p.sc * (1 - Math.abs(y) / 2));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ghee} args={[undefined, undefined, 22]}>
      <sphereGeometry args={[0.035, 10, 10]} />
      <meshStandardMaterial color="#f7c948" emissive="#c98f00" emissiveIntensity={0.7} roughness={0.2} />
    </instancedMesh>
  );
}

function Ring({ reduced, onReady, variant }: { reduced: boolean; onReady: () => void; variant: SceneVariant }) {
  const { size: SIZE, radius: RADIUS, lift } = CFG[variant];
  const isStage = variant === "stage";
  const slug = useStageFlavor();
  const active = stageIndex(slug);
  const textures = useLoader(THREE.TextureLoader, SHOWCASE.map((s) => s.texture));
  const shadow = useMemo(makeShadow, []);
  const glow = useMemo(() => makeGlow("255,214,110"), []);
  const halo = useMemo(() => makeGlow("247,201,72"), []);
  const { gl, viewport, invalidate } = useThree();

  const root = useRef<THREE.Group>(null);
  const cards = useRef<(THREE.Group | null)[]>([]);
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const rot = useRef(active * STEP); // current ring angle (continuous)
  const target = useRef(active * STEP);
  const drag = useRef({ on: false, moved: false, lastX: 0, vel: 0 });
  const pointer = useRef({ x: 0, y: 0 });
  const since = useRef(0); // when the current product took the stage (performance.now ms)

  useEffect(() => {
    textures.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
      t.needsUpdate = true;
    });
    onReady();
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textures]);

  // Shortest-path rotation when the active flavor changes from outside (swatches, carousel, other stage).
  useEffect(() => {
    if (drag.current.on) return;
    const cur = Math.round(target.current / STEP);
    let d = (active - (((cur % N) + N) % N)) % N;
    if (d > N / 2) d -= N;
    if (d < -N / 2) d += N;
    target.current = (cur + d) * STEP;
    invalidate();
  }, [active, invalidate]);

  useEffect(() => {
    since.current = performance.now();
  }, [active]);

  useEffect(() => {
    const el = gl.domElement;
    el.style.touchAction = "pan-y";
    el.style.cursor = "grab";
    let startX = 0;
    const down = (e: PointerEvent) => {
      drag.current = { on: true, moved: false, lastX: e.clientX, vel: 0 };
      startX = e.clientX;
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
      const d = drag.current;
      if (!d.on) return invalidate();
      if (!d.moved && Math.abs(e.clientX - startX) > 6) {
        d.moved = true;
        el.setPointerCapture?.(e.pointerId);
        el.style.cursor = "grabbing";
      }
      if (!d.moved) return;
      const dx = (e.clientX - d.lastX) / r.width;
      d.lastX = e.clientX;
      d.vel = dx * 3.2;
      target.current -= d.vel;
      rot.current = target.current;
      invalidate();
    };
    const up = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.on) return;
      d.on = false;
      el.style.cursor = "grab";
      if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId);
      if (!d.moved) return;
      // fling then snap to nearest product
      const snapped = Math.round((target.current - d.vel * 4) / STEP);
      target.current = snapped * STEP;
      setStageFlavor(SHOWCASE[((snapped % N) + N) % N].slug);
      invalidate();
    };
    const leave = () => (pointer.current = { x: 0, y: 0 });
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerleave", leave);
    };
  }, [gl, invalidate]);

  useFrame(({ clock }, dt) => {
    const t = reduced ? 0 : clock.elapsedTime;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 7); // frame-rate independent easing
    rot.current += (target.current - rot.current) * k;
    const settling = Math.abs(target.current - rot.current) > 0.0005;
    if (reduced && settling) invalidate();

    const g = root.current;
    if (g) {
      g.rotation.y += (pointer.current.x * 0.18 - g.rotation.y) * 0.06;
      g.rotation.x += (pointer.current.y * 0.08 - g.rotation.x) * 0.06;
    }

    const idx = rot.current / STEP;
    cards.current.forEach((c, i) => {
      if (!c) return;
      const th = i * STEP - rot.current;
      let front: number;
      let sc: number;
      let op: number;
      let baseY: number;
      if (isStage) {
        // Cover-flow: o = signed distance (in products) from the centre, wrapped so the row loops.
        const o = ((((i - idx + N / 2) % N) + N) % N) - N / 2;
        const a = Math.abs(o);
        const near = Math.min(a, 1);
        front = Math.max(0, 1 - a);
        sc = 1 - 0.38 * near - 0.08 * Math.max(0, Math.min(a, 2) - 1);
        op = (1 - 0.4 * near) * Math.max(0, Math.min(1, (2.4 - a) / 0.6));
        baseY = Math.sin(t * 1.3 + i) * 0.07 * (1 - near);
        c.position.set(Math.sign(o) * (near * 2.55 + Math.max(a - 1, 0) * 0.9), baseY, -Math.min(a, 1.6) * 1.3);
        c.rotation.y = -Math.max(-1, Math.min(1, o)) * 0.65;
      } else {
        front = (Math.cos(th) + 1) / 2; // 1 at front, 0 at back
        sc = 0.5 + 0.5 * front ** 1.5;
        op = 0.25 + 0.75 * front ** 2;
        c.position.set(Math.sin(th) * RADIUS, Math.sin(t * 1.3 + i) * 0.06 * front + (1 - front) * 0.25, (Math.cos(th) - 1) * RADIUS * 0.9);
        c.rotation.y = th * 0.55;
      }
      const w = front ** 4;
      let swingY = Math.sin(t * 0.7) * 0.12 * w;
      let spin = 0;
      let tilt = 0;
      if (!reduced) {
        // The product on stage performs: a quick turntable reveal, then a pendulum swing that grows until the next swipe.
        const age = (performance.now() - since.current) / 1000;
        const ramp = Math.min(1, age / (STAGE_DELAY / 1000));
        const amp = (0.16 + 0.34 * ramp) * w;
        swingY = Math.sin(age * 2.1) * amp;
        tilt = Math.sin(age * 2.1 + 0.8) * 0.07 * ramp * w;
        if (i === active) {
          const u = Math.min(1, age / 1.1);
          spin = (1 - u) ** 3 * Math.PI * 2;
        }
      }
      c.rotation.y += swingY + spin;
      c.rotation.z = tilt;
      c.scale.setScalar(sc);
      c.renderOrder = Math.round(front * 100);
      const m = mats.current[i];
      if (m) m.opacity = op;
    });
  });

  const s = isStage ? Math.min(1.15, Math.max(0.7, viewport.width / 7.5)) : Math.min(1.1, Math.max(0.8, viewport.width / 5.5));

  return (
    <group ref={root} scale={s} position={[0, lift, 0]}>
      {isStage && (
        <>
          <mesh position={[0, 0.1, -1.8]} renderOrder={-2}>
            <planeGeometry args={[SIZE * 1.9, SIZE * 1.5]} />
            <meshBasicMaterial map={glow} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
          <mesh position={[0, -SIZE * 0.42, -0.3]} renderOrder={-1}>
            <planeGeometry args={[SIZE * 1.5, SIZE * 0.34]} />
            <meshBasicMaterial map={halo} transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
        </>
      )}
      {SHOWCASE.map((p, i) => (
        <group key={p.slug} ref={(el) => {
          cards.current[i] = el;
        }}>
          <mesh position={[0, -SIZE * 0.42, -0.05]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={0}>
            <planeGeometry args={[SIZE * 0.9, SIZE * 0.3]} />
            <meshBasicMaterial map={shadow} transparent depthWrite={false} />
          </mesh>
          <mesh>
            <planeGeometry args={[SIZE, SIZE]} />
            <meshBasicMaterial
              ref={(m) => {
                mats.current[i] = m;
              }}
              map={textures[i]}
              transparent
              depthWrite={false}
              toneMapped={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
      <Particles animate={!reduced} />
    </group>
  );
}

/**
 * Watches the real frame time. If the device cannot hold ~30fps, the scene drops to normal resolution (dpr 1),
 * so slow laptops and phones stay smooth instead of lagging.
 */
function AutoQuality() {
  const setDpr = useThree((s) => s.setDpr);
  const slow = useRef({ frames: 0, total: 0, done: false });
  useFrame((_, dt) => {
    const q = slow.current;
    if (q.done || dt > 0.5) return; // ignore the first long frame (shader compile) and tab switches
    q.frames++;
    q.total += dt;
    if (q.frames >= 45) {
      if (q.total / q.frames > 0.034) {
        setDpr(1);
        q.done = true;
      }
      q.frames = 0;
      q.total = 0;
    }
  });
  return null;
}

function FrameGate({ visible }: { visible: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (visible) invalidate();
  }, [visible, invalidate]);
  return null;
}

export default function TinScene({ visible, onReady, variant = "ring" }: { visible: boolean; onReady: () => void; variant?: SceneVariant }) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  return (
    <Canvas
      aria-hidden="true"
      dpr={[1, 1.5]}
      frameloop={!visible ? "never" : reduced ? "demand" : "always"}
      camera={{ position: [0, 0.15, 5.6], fov: 35 }}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance", stencil: false, depth: true }}
      style={{ touchAction: "pan-y" }}
    >
      <FrameGate visible={visible} />
      <AutoQuality />
      <ambientLight intensity={1} />
      <Suspense fallback={null}>
        <Ring reduced={reduced} onReady={onReady} variant={variant} />
      </Suspense>
    </Canvas>
  );
}
