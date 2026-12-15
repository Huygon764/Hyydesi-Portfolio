"use client";

import { useEffect, useRef, useState } from "react";
import type { HeartBuffers } from "./heartField";
import { HeartHud } from "./HeartHud";

/**
 * The white anatomical heart, live in WebGL: it beats (a lub-dub every
 * second or so, an orange crystal stone at its centre lighting it from inside
 * as it does), turns slowly from facing the viewer and leans towards the
 * pointer, framed by an animated instrument overlay (HeartHud). It can be dragged round, and under the
 * pointer its surface breaks into pixels and falls away to show the inside
 * drawn as line art. A click makes it spurt orange pixels from its five
 * openings. On each beat the stone inside flares, hard.
 *
 * The mesh is built once per visit, in a worker (heart.worker.ts), the first
 * time a heart is asked for; three.js comes in with it, so a page that never
 * shows one doesn't pay for either. The frame is drawn only while the heart
 * is on screen and `running`.
 *
 * The box sets the size; give it the plate's 1125:1400 proportion.
 */

/** The mesh's cell, in model units (the heart is ~3.7 tall): fine enough for a heart a few hundred pixels tall. */
const CELL = 0.025;
/** Beats: lub-dub, once every this many seconds. */
const PERIOD = 1.05;
const BEAT = 0.018;
/** How far the heart floats up and down, in its units, and how fast. */
const BOB = 0.07;
const BOB_SPEED = 1.1;
/** How much the stone's own glow jumps when it flares. */
const FLARE_GLOW = 9;
/** How bright the orange light from the centre gets at the height of a beat. */
const GLOW = 0.8;
/** The stone's own glow and the light it throws on the heart's inner wall, at the height of a beat. */
const STONE_GLOW = 2.2;
const CORE_LIGHT = 6;
/**
 * The way the heart faces when it first shows — the aorta's arch and its three
 * openings towards the viewer — and from there its slow turn, in radians a
 * second (a full turn every ~18s), and how far it leans towards the pointer.
 */
const FACE = -0.65;
const SPIN = 0.35;
const LEAN_YAW = 0.25;
const LEAN_PITCH = 0.12;
/** The resting pose: upright and seen at eye level, tipped only a touch so the aorta's openings still show. */
const TILT = 0.12;
const ROLL = 0;
/** Radians turned per pixel dragged. */
const DRAG = 0.01;
/** The pixel window: its cells, in CSS pixels, and its radius as a share of the box's width. */
const PIXEL = 5;
const REVEAL_R = 0.11;

let buffers: Promise<HeartBuffers> | null = null;

function heartBuffers() {
  buffers ??= new Promise<HeartBuffers>((resolve, reject) => {
    const worker = new Worker(new URL("./heart.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (e: MessageEvent<HeartBuffers>) => {
      resolve(e.data);
      worker.terminate();
    };
    worker.onerror = (e) => {
      buffers = null;
      reject(e);
      worker.terminate();
    };
    worker.postMessage({ h: CELL });
  });
  return buffers;
}

const beat = (t: number) => {
  const c = (t % PERIOD) / PERIOD;
  return (
    Math.exp(-(((c - 0.08) / 0.035) ** 2)) +
    0.6 * Math.exp(-(((c - 0.26) / 0.04) ** 2))
  );
};

/** Each beat lights the heart from inside: quick to rise with the lub, slow to fade before the next. */
const glowAt = (t: number) => {
  const c = (t % PERIOD) / PERIOD;
  return c < 0.1 ? c / 0.1 : Math.exp(-(c - 0.1) * 4.5);
};

export function HeartModel({
  play = true,
  running = true,
  marks = true,
  className,
}: {
  /** Build and show the heart once this turns true. */
  play?: boolean;
  /** Draw frames; off while the heart is covered. */
  running?: boolean;
  /** The instrument overlay round it (HeartHud). */
  marks?: boolean;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const halo = useRef<HTMLDivElement>(null);
  const flare = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const runningRef = useRef(running);
  runningRef.current = running;

  useEffect(() => {
    if (!play) return;
    const el = box.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const [
        T,
        { RoomEnvironment },
        { ConvexGeometry },
        { makeHeartMaterial },
        { makeHeartStone },
        { makeHeartSpray },
        data,
      ] = await Promise.all([
        import("three"),
        import("three/examples/jsm/environments/RoomEnvironment.js"),
        import("three/examples/jsm/geometries/ConvexGeometry.js"),
        import("./heartMaterial"),
        import("./heartStone"),
        import("./heartSpray"),
        heartBuffers(),
      ]);
      if (disposed) return;

      const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.setClearColor(0x000000, 0);
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      const canvas = renderer.domElement;
      canvas.style.cssText =
        "position:absolute;inset:0;width:100%;height:100%;display:block";
      el.prepend(canvas);

      const scene = new T.Scene();
      const pmrem = new T.PMREMGenerator(renderer);
      const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = env;
      const camera = new T.PerspectiveCamera(28, 1125 / 1400, 0.1, 100);
      // Level with the heart's middle, so it is seen straight on rather than from above.
      camera.position.set(0.05, -0.26, 10.9);
      camera.lookAt(0.05, -0.26, 0);
      // Soft, high-key studio light from the upper left front, like the
      // reference render: a key that casts soft shadows (under the auricles,
      // the arch and the pulmonary trunk), a fill from the right and a rim.
      const key = new T.DirectionalLight(0xffffff, 2.0);
      key.position.set(-4, 6, 6);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.radius = 6;
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.03;
      Object.assign(key.shadow.camera, {
        left: -3,
        right: 3,
        top: 3,
        bottom: -3,
        near: 1,
        far: 20,
      });
      const fill = new T.DirectionalLight(0xffffff, 0.55);
      fill.position.set(6, 1, 4);
      const rim = new T.DirectionalLight(0xffffff, 0.45);
      rim.position.set(3, 2, -5);
      scene.add(key, fill, rim, new T.HemisphereLight(0xffffff, 0xdcdcdc, 0.6));

      const n = data.ao.length;
      const color = new Float32Array(n * 3);
      for (let i = 0; i < n; i++)
        color[i * 3] = color[i * 3 + 1] = color[i * 3 + 2] = data.ao[i];
      const geometry = new T.BufferGeometry();
      geometry.setAttribute(
        "position",
        new T.BufferAttribute(data.position, 3),
      );
      geometry.setAttribute("normal", new T.BufferAttribute(data.normal, 3));
      geometry.setAttribute("color", new T.BufferAttribute(color, 3));
      geometry.setIndex(new T.BufferAttribute(data.index, 1));
      const { material, inner, uniforms } = makeHeartMaterial(T);
      const group = new T.Group();
      // Tilt and roll first, then the turn about the heart's own (tilted) axis.
      group.rotation.order = "ZXY";
      group.rotation.z = ROLL;
      // The inner wall first, then the outer surface over it (see heartMaterial).
      const innerMesh = new T.Mesh(geometry, inner);
      innerMesh.renderOrder = 0;
      const mesh = new T.Mesh(geometry, material);
      mesh.renderOrder = 1;
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(innerMesh);
      group.add(mesh);
      // The orange crystal stone inside, seen through the shell; the beat's light comes from it.
      const stone = makeHeartStone(T, ConvexGeometry);
      group.add(stone.mesh, stone.light);
      // The orange pixels a click sends out of the five openings.
      const spray = makeHeartSpray(T);
      scene.add(spray.mesh);
      // Compile the liquid's shader now, so the first click doesn't stall on it.
      spray.mesh.visible = true;
      renderer.compile(scene, camera);
      spray.mesh.visible = false;
      scene.add(group);

      const resize = () => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        renderer.setSize(r.width, r.height, false);
        camera.aspect = r.width / r.height;
        camera.updateProjectionMatrix();
        const pr = renderer.getPixelRatio();
        spray.setGrid(PIXEL * pr, r.width * pr, r.height * pr);
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      // Leaning towards the pointer, eased.
      const still = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const lean = { x: 0, y: 0, tx: 0, ty: 0 };
      const onPointer = (e: PointerEvent) => {
        lean.tx = (e.clientX / window.innerWidth) * 2 - 1;
        lean.ty = (e.clientY / window.innerHeight) * 2 - 1;
      };
      if (!still)
        window.addEventListener("pointermove", onPointer, { passive: true });

      // The pointer on the heart: where it is (for the pixel window, in
      // drawing-buffer pixels, origin bottom left) and dragging to turn it.
      const hover = { on: false, x: 0, y: 0 };
      const drag = { on: false, id: -1, x: 0, y: 0, yaw: 0, pitch: 0, vel: 0 };
      const toBuffer = (e: PointerEvent) => {
        const r = el.getBoundingClientRect(),
          pr = renderer.getPixelRatio();
        hover.x = (e.clientX - r.left) * pr;
        hover.y = (r.bottom - e.clientY) * pr;
      };
      const onEnter = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        hover.on = true;
        toBuffer(e);
      };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "touch") toBuffer(e);
        if (!drag.on || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x,
          dy = e.clientY - drag.y;
        drag.x = e.clientX;
        drag.y = e.clientY;
        drag.vel = dx * DRAG;
        drag.yaw += drag.vel;
        drag.pitch = Math.max(
          -0.5,
          Math.min(0.5, drag.pitch + dy * DRAG * 0.6),
        );
      };
      const onLeave = () => {
        hover.on = false;
      };
      let press = { x: 0, y: 0, at: 0 };
      const onDown = (e: PointerEvent) => {
        if (e.button !== 0) return;
        Object.assign(drag, {
          on: true,
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          vel: 0,
        });
        press = { x: e.clientX, y: e.clientY, at: performance.now() };
        el.setPointerCapture(e.pointerId);
        el.style.cursor = "grabbing";
      };
      const onUp = (e: PointerEvent) => {
        if (e.pointerId !== drag.id) return;
        drag.on = false;
        el.style.cursor = "grab";
        // A click (not a drag) makes the heart spurt.
        const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);
        if (
          e.type === "pointerup" &&
          moved < 6 &&
          performance.now() - press.at < 450
        ) {
          spray.emit(group);
          burst = 1;
        }
      };
      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);

      let onScreen = false;
      const io = new IntersectionObserver(([entry]) => {
        onScreen = !!entry?.isIntersecting;
      });
      io.observe(el);

      const clock = new T.Clock();
      let spin = 0;
      let burst = 0;
      const at = new T.Vector3();
      renderer.setAnimationLoop(() => {
        if (!onScreen || !runningRef.current || document.hidden) return;
        const dt = Math.min(clock.getDelta(), 0.1);
        const t = clock.elapsedTime;
        // The pixel window opens round the pointer while it is on the heart.
        const pr = renderer.getPixelRatio();
        uniforms.uReveal.value +=
          ((hover.on ? 1 : 0) - uniforms.uReveal.value) * Math.min(1, dt * 7);
        uniforms.uMouse.value.set(hover.x, hover.y);
        uniforms.uPx.value = PIXEL * pr;
        uniforms.uRad.value = el.clientWidth * REVEAL_R * pr;
        uniforms.uTime.value = t;
        // A flick keeps turning a little after the drag lets go.
        if (!drag.on) {
          drag.yaw += drag.vel;
          drag.vel *= Math.pow(0.04, dt);
          drag.pitch *= Math.pow(0.2, dt);
        }
        if (!still && !drag.on) spin += dt * SPIN;
        group.rotation.y = FACE + spin + drag.yaw;
        group.rotation.x = TILT + drag.pitch;
        if (!still) {
          lean.x += (lean.tx - lean.x) * 0.05;
          lean.y += (lean.ty - lean.y) * 0.05;
          const b = beat(t);
          const s = 1 + BEAT * b;
          group.scale.set(s, s * 0.995 + 0.005, s);
          group.rotation.y += lean.x * LEAN_YAW;
          const g = glowAt(t);
          uniforms.uGlow.value = GLOW * g;
          uniforms.uBeatAge.value = t % PERIOD;
          if (halo.current) halo.current.style.opacity = String(g);
          el.style.setProperty("--beat", g.toFixed(3));
          // The flare: a sharp flash at the height of each beat, far brighter
          // for a moment after a click.
          burst = Math.max(0, burst - dt * 1.6);
          const flash = Math.min(1.6, Math.pow(g, 6) * 0.9 + burst);
          stone.material.emissiveIntensity =
            0.3 + STONE_GLOW * g + FLARE_GLOW * flash;
          if (flare.current) {
            at.copy(stone.mesh.position);
            group.localToWorld(at).project(camera);
            const fx = (at.x * 0.5 + 0.5) * el.clientWidth;
            const fy = (-at.y * 0.5 + 0.5) * el.clientHeight;
            flare.current.style.transform = `translate(${fx}px, ${fy}px) translate(-50%, -50%) scale(${0.6 + 0.5 * Math.min(1, flash)})`;
            flare.current.style.opacity = String(Math.min(1, flash));
          }
          stone.light.intensity = CORE_LIGHT * (0.25 + g);
          stone.mesh.rotation.y = 0.4 + t * 0.25;
          stone.uniforms.uTime.value = t;
          group.rotation.x += lean.y * LEAN_PITCH;
        }
        if (!still) group.position.y = Math.sin(t * BOB_SPEED) * BOB;
        group.updateWorldMatrix(true, false);
        spray.update(dt, group);
        renderer.render(scene, camera);
      });
      setReady(true);

      cleanup = () => {
        renderer.setAnimationLoop(null);
        window.removeEventListener("pointermove", onPointer);
        el.removeEventListener("pointerenter", onEnter);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("pointerup", onUp);
        el.removeEventListener("pointercancel", onUp);
        ro.disconnect();
        io.disconnect();
        geometry.dispose();
        material.dispose();
        inner.dispose();
        stone.geometry.dispose();
        stone.material.dispose();
        spray.dispose();
        env.dispose();
        pmrem.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
      };
    })().catch(() => {
      // No WebGL or no workers: the heart simply isn't shown.
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [play]);

  return (
    <div
      ref={box}
      aria-hidden
      className={className}
      style={{
        position: "relative",
        isolation: "isolate",
        // Sideways drags turn the heart; up and down still scroll the page.
        touchAction: "pan-y",
        cursor: "grab",
        // Once it is built it simply fades in.
        opacity: ready ? 1 : 0,
        transition: "opacity 600ms ease-out",
      }}
    >
      {/* The beat's light spilling past the heart: a soft orange halo behind it, pulsed from the loop. */}
      <div
        ref={halo}
        className="pointer-events-none absolute top-[48%] left-1/2 -z-10 aspect-square w-[70%] -translate-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(closest-side, rgb(255 140 60 / 0.55), rgb(255 160 90 / 0.18) 55%, transparent)",
          filter: "blur(24px)",
          opacity: 0,
        }}
      />
      {/* The stone's flare, over the heart at the stone's place: a white-hot
          core, an orange bloom and long star streaks. Placed and pulsed from the loop. */}
      <div
        ref={flare}
        className="pointer-events-none absolute top-0 left-0 aspect-square w-[60%]"
        style={{ opacity: 0, mixBlendMode: "plus-lighter" }}
      >
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(closest-side, #fff 0 5%, rgb(255 214 160 / 0.95) 10%, rgb(255 138 50 / 0.55) 24%, rgb(255 110 30 / 0.18) 45%, transparent 70%)",
          }}
        />
        <div
          className="absolute top-1/2 left-1/2 h-[3px] w-[220%] -translate-1/2"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgb(255 170 90 / 0.7) 35%, #fff 50%, rgb(255 170 90 / 0.7) 65%, transparent)",
          }}
        />
        <div
          className="absolute top-1/2 left-1/2 h-[120%] w-[2px] -translate-1/2"
          style={{
            background:
              "linear-gradient(180deg, transparent, rgb(255 170 90 / 0.6) 35%, #fff 50%, rgb(255 170 90 / 0.6) 65%, transparent)",
          }}
        />
        <div
          className="absolute top-1/2 left-1/2 h-[2px] w-[90%] -translate-1/2 rotate-45"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgb(255 200 140 / 0.6) 50%, transparent)",
          }}
        />
        <div
          className="absolute top-1/2 left-1/2 h-[2px] w-[90%] -translate-1/2 -rotate-45"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgb(255 200 140 / 0.6) 50%, transparent)",
          }}
        />
      </div>
      {/* Mounted once the heart is up, so its lines draw in as it appears. */}
      {marks && ready ? (
        <HeartHud />
      ) : null}
    </div>
  );
}
