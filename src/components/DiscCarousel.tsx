"use client";

import { useEffect, useRef } from "react";

/**
 * The hobbies as discs in a row in space, after A24's disc shelf, set out
 * along the path Figma 896:44542 draws: the ones still to come wait up to
 * the right, each further one higher and nearer, faint and out of focus; the
 * one being read faces the reader square on in the middle, turning slowly
 * like a disc in a player; and the ones read go off to the left, lower and
 * then smaller, tilted a little as they go. A move along the row carries
 * every disc along that path. Live in WebGL (three.js, fetched the first
 * time a row is shown).
 *
 * A disc is a real one: a ring 1.2% as thick as it is wide, its print on the
 * top face (the polished picture, scripts in the commit that brought them),
 * a silvered underside, and a light on both that the angle catches — a
 * rainbow fanned across the clear hub, the mirror band and the lip the way
 * a pressed disc throws one, and a soft gloss over the print.
 *
 * `value` is where the row stands, in discs (0 is the first square on); in
 * between, the two either side are on their way. The row follows it a
 * little behind, so steps glide. A click on a disc that isn't square on
 * calls `onPick` with it.
 *
 * `size` is a disc's width as a share of the box's, and `shift` how far right
 * of the box's middle the disc square on sits, as a share of the box's width.
 */

/**
 * The path, a stop per disc from the one square on (0): where each sits as
 * Figma's ghosts place them — in disc radii from the middle disc's centre, y
 * up — how large it looks, its tilt back and its turn, and how faint it is
 * (all but the one being read, well back) and how soft (the ones to come). Between stops each is eased along a curve
 * through them; past the ends they carry on the same way and fade out.
 */
const PATH: { d: number; x: number; y: number; s: number; tip: number; turn: number; fade: number; blur: number }[] = [
  { d: -3, x: -6.6, y: 0.75, s: 0.48, tip: 0.2, turn: -0.35, fade: 0, blur: 0 },
  { d: -2, x: -4.44, y: 0.37, s: 0.65, tip: 0.25, turn: -0.4, fade: 0.22, blur: 0 },
  { d: -1, x: -2.53, y: -0.34, s: 0.894, tip: 0.5, turn: -0.62, fade: 0.38, blur: 0 },
  { d: 0, x: 0, y: 0, s: 1, tip: 0, turn: 0, fade: 1, blur: 0 },
  { d: 1, x: 1.97, y: 0.82, s: 0.894, tip: 0.55, turn: 0.62, fade: 0.28, blur: 3.4 },
  { d: 2, x: 3.76, y: 2.06, s: 1.056, tip: 0.3, turn: 0.38, fade: 0.16, blur: 4.8 },
  { d: 3, x: 5.7, y: 3.7, s: 1.2, tip: 0.2, turn: 0.3, fade: 0, blur: 5.6 },
];
/** The disc being read turns this fast, in radians a second (a turn in ~12s). */
const SPIN = 0.52;
/**
 * Under the pointer: the disc being read leans back (LEAN, in radians, its
 * top going away), following the pointer a little across (FOLLOW_X), comes
 * forward a touch and turns faster, and a band of light runs over its face
 * from the top left to the bottom right, again every SHINE_EVERY seconds
 * while the pointer stays. One of the others comes up out of the haze,
 * sharper and brighter, to say it can be picked. All of it eases in and out
 * at HOVER_EASE a second.
 */
const LEAN = 0.42;
const FOLLOW_X = 0.12;
const SHINE_S = 1.2;
const SHINE_EVERY = 2.6;
const LIFT = 0.04;
const HOVER_SPIN = 3;
const HOVER_FADE = 0.75;
const HOVER_EASE = 10;
/** The hole, and the thickness, in disc radii. */
const HOLE = 0.2;
const THICK = 0.024;
/** How quickly the row catches up with `value`, per second. */
const FOLLOW = 9;
/**
 * Close in, for a strong perspective on the discs turned away — not so close
 * that the ones out at the window's corners stretch.
 */
const CAMERA_Z = 11;

const VERTEX = /* glsl */ `
  uniform vec3 uLight;
  varying vec3 vPos;
  varying vec3 vNormalV;
  varying vec3 vViewV;
  varying vec3 vViewO;
  varying vec3 vLightO;
  void main() {
    vPos = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormalV = normalize(normalMatrix * normal);
    vViewV = -mv.xyz;
    mat4 toObject = inverse(modelMatrix);
    vViewO = (toObject * vec4(cameraPosition, 1.0)).xyz - position;
    vLightO = (toObject * vec4(uLight, 0.0)).xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

/**
 * The faces: the print on top, silver underneath, both catching the light.
 * Worked in display (sRGB) space and written out as is.
 */
const FACE = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uBlur;
  uniform float uSpin;
  uniform float uShine;
  uniform float uShineAt;
  uniform vec3 uLight;
  varying vec3 vPos;
  varying vec3 vNormalV;
  varying vec3 vViewV;
  varying vec3 vViewO;
  varying vec3 vLightO;

  vec3 hue(float h) {
    return clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
  }

  void main() {
    float r = length(vPos.xy);
    float phi = atan(vPos.y, vPos.x);
    bool top = vPos.z > 0.0;
    vec3 N = normalize(vNormalV);
    vec3 V = normalize(vViewV);
    vec3 L = normalize((viewMatrix * vec4(uLight, 0.0)).xyz);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 70.0);
    float gloss = pow(max(dot(N, H), 0.0), 8.0);

    // The diffraction: on circular grooves the light comes back along the
    // radius that lies with the half-vector, split into colour by the angle.
    vec3 h = normalize(normalize(vViewO) + normalize(vLightO));
    float along = atan(h.y, h.x);
    float wedge = pow(abs(cos(phi - along)), 10.0);
    vec3 rainbow = hue(r * 1.15 + length(h.xy) * 1.7);

    vec4 c;
    if (top) {
      // Sampled decoded (linear); the sheen is laid on in display space, as
      // the picture was polished, so it lifts the darks no more than it should.
      // Out of focus by sampling a smaller mip: the further off, the softer.
      c = texture2D(uMap, vPos.xy * 0.5 + 0.5, uBlur);
      c.rgb = pow(c.rgb, vec3(1.0 / 2.2));
      // Where the disc is clear or mirrored, the rainbow shows; over the
      // print, only a breath of it under the gloss.
      float clear = 1.0 - smoothstep(0.35, 0.37, r) + smoothstep(0.965, 0.975, r);
      float amount = mix(0.07, 0.42, clear) * wedge;
      c.rgb = 1.0 - (1.0 - c.rgb) * (1.0 - rainbow * amount);
      c.rgb += vec3(1.0) * (spec * 0.45 + gloss * 0.05);
      // The sweep: a band of light at 45°, held to the viewer rather than to
      // the turning print, crossing from the top left to the bottom right.
      float cs = cos(uSpin), sn = sin(uSpin);
      vec2 q = vec2(vPos.x * cs + vPos.y * sn, -vPos.x * sn + vPos.y * cs);
      float across = (q.x - q.y) * 0.7071;
      float centre = mix(-1.9, 1.9, uShineAt);
      float band = exp(-pow((across - centre) / 0.16, 2.0)) + 0.35 * exp(-pow((across - centre + 0.3) / 0.08, 2.0));
      vec3 tint = mix(vec3(1.0), hue(across * 0.4 + 0.15), 0.25);
      c.rgb = 1.0 - (1.0 - c.rgb) * (1.0 - tint * band * 0.75 * uShine);
    } else {
      float steel = 0.74 + 0.12 * cos(2.0 * phi + 0.8);
      c = vec4(vec3(steel) + rainbow * 0.7 * wedge + spec * 0.6, 1.0);
      c.a = smoothstep(1.0, 0.994, r);
    }
    // And its rim softened to match.
    float soft = 0.006 + 0.02 * uBlur;
    c.a *= 1.0 - smoothstep(1.0 - soft, 1.0, r);
    gl_FragColor = vec4(c.rgb, c.a * uOpacity);
  }
`;

/** The edge: clear polycarbonate, a bright silver line where the light strikes it. */
const EDGE = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uLight;
  varying vec3 vNormalV;
  varying vec3 vViewV;
  void main() {
    vec3 N = normalize(vNormalV);
    vec3 L = normalize((viewMatrix * vec4(uLight, 0.0)).xyz);
    vec3 H = normalize(L + normalize(vViewV));
    float lit = 0.62 + 0.3 * max(dot(N, L), 0.0) + 0.4 * pow(max(dot(N, H), 0.0), 30.0);
    gl_FragColor = vec4(vec3(lit), 0.92 * uOpacity);
  }
`;

export function DiscCarousel({
  discs,
  value,
  size,
  shift = 0,
  overscan = 0,
  onPick,
  onDrag,
  onDragEnd,
  label,
  className = "",
}: {
  discs: string[];
  value: number;
  size: number;
  shift?: number;
  /** How far above the box the discs may still be drawn, as a share of its height. */
  overscan?: number;
  onPick?: (index: number) => void;
  /** A drag across the row: where it would stand, as it goes, and where on letting go. */
  onDrag?: (value: number) => void;
  onDragEnd?: (value: number) => void;
  /** What the row is, for screen readers (the canvas itself is a picture). */
  label: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const valueRef = useRef(value);
  const kick = useRef<() => void>(() => {});
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const dragRef = useRef({ onDrag, onDragEnd });
  dragRef.current = { onDrag, onDragEnd };
  const layout = useRef({ size, shift, overscan });
  layout.current = { size, shift, overscan };

  useEffect(() => {
    valueRef.current = value;
    kick.current();
  }, [value]);
  useEffect(() => {
    kick.current();
  }, [size, shift, overscan]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const T = await import("three");
      if (disposed) return;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor(0x000000, 0);
      const canvas = renderer.domElement;
      canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none";
      el.prepend(canvas);

      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 0, CAMERA_Z);
      // From the upper left, a little in front.
      const light = new T.Vector3(-0.45, 0.6, 0.66).normalize();

      // The ring: a disc with its hole, extruded to the disc's thickness and
      // centred on its middle plane.
      const shape = new T.Shape().absarc(0, 0, 1, 0, Math.PI * 2, false);
      shape.holes.push(new T.Path().absarc(0, 0, HOLE, 0, Math.PI * 2, true));
      const geometry = new T.ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false, curveSegments: 160 });
      geometry.translate(0, 0, -THICK / 2);

      const loader = new T.TextureLoader();
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const meshes = discs.map((src, i) => {
        const map = loader.load(src, () => kick.current());
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = maxAniso;
        const uniforms = {
          uMap: { value: map },
          uOpacity: { value: 1 },
          uBlur: { value: 0 },
          uSpin: { value: 0 },
          uShine: { value: 0 },
          uShineAt: { value: 0 },
          uLight: { value: light },
        };
        const face = new T.ShaderMaterial({
          uniforms,
          vertexShader: VERTEX,
          fragmentShader: FACE,
          transparent: true,
        });
        const edge = new T.ShaderMaterial({
          uniforms,
          vertexShader: VERTEX,
          fragmentShader: EDGE,
          transparent: true,
        });
        const mesh = new T.Mesh(geometry, [face, edge]);
        mesh.rotation.order = "YXZ";
        mesh.userData.index = i;
        scene.add(mesh);
        return { mesh, uniforms, map, face, edge };
      });

      let width = 0;
      let height = 0;
      let viewW = 9;
      const resize = () => {
        width = el.clientWidth;
        height = el.clientHeight;
        if (!width || !height) return;
        // The canvas reaches `overscan` of the box's height above it, so the
        // discs waiting up to the right aren't cut off at the box's top
        // edge while it is still coming up the page.
        const above = Math.round(height * layout.current.overscan);
        canvas.style.top = `${-above}px`;
        canvas.style.height = `${height + above}px`;
        renderer.setSize(width, height + above, false);
        // The world is measured in disc radii: the box is as many across as
        // its width holds discs of `size`. The view is laid out on the box
        // (its middle the row's middle), and the canvas shows that view
        // grown upwards — the lower part of a view twice the overscan taller.
        viewW = 2 / layout.current.size;
        const full = height + 2 * above;
        camera.aspect = width / full;
        camera.fov = (2 * Math.atan(viewW / camera.aspect / 2 / CAMERA_Z) * 180) / Math.PI;
        camera.setViewOffset(width, full, 0, 0, width, height + above);
        kick.current();
      };

      let shown = valueRef.current;
      // The row goes round: a distance along it is taken the short way round,
      // and a disc number round it.
      const N = discs.length;
      const wrap = (d: number) => d - N * Math.round(d / N);
      const disc = (v: number) => (((Math.round(v) % N) + N) % N);
      /** A stop's value at `d` along the path, eased through its neighbours. */
      const along = (d: number, key: "x" | "y" | "s" | "tip" | "turn" | "fade" | "blur") => {
        const first = PATH[0].d;
        const last = PATH[PATH.length - 1].d;
        const at = Math.min(last, Math.max(first, d));
        const i = Math.min(PATH.length - 2, Math.floor(at - first));
        const t = at - first - i;
        const p = (k: number) => PATH[Math.min(PATH.length - 1, Math.max(0, k))][key];
        const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
        // Catmull-Rom through the stops.
        return (
          0.5 *
          (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)
        );
      };
      const spins = discs.map(() => 0);
      /** What the pointer is over: a disc and, on it, where (in its radii). */
      const pointer = { index: -1, x: 0, y: 0 };
      const hovers = discs.map(() => 0);
      const press = { x: 0, y: 0 };
      /** How long the pointer has been on the disc being read, for the sweep. */
      let shineFor = -1;
      const place = (dt: number) => {
        const ease = still ? 1 : 1 - Math.exp(-dt * HOVER_EASE);
        const active = disc(shown);
        const pressing = pointer.index === active;
        press.x += ((pressing ? -LEAN : 0) - press.x) * ease;
        press.y += ((pressing ? pointer.x * FOLLOW_X : 0) - press.y) * ease;
        // The sweep starts as the pointer arrives and comes round again while
        // it stays; when it goes, the band finishes its run as it fades.
        if (pressing) shineFor = shineFor < 0 ? 0 : shineFor + dt;
        else if (shineFor >= 0 && hovers[active] < 0.02) shineFor = -1;
        else if (shineFor >= 0) shineFor += dt;
        const cycle = shineFor < 0 ? 1 : (shineFor % SHINE_EVERY) / SHINE_S;
        const x0 = layout.current.shift * viewW;
        for (const { mesh, uniforms } of meshes) {
          const i = mesh.userData.index as number;
          const d = wrap(i - shown);
          // Where it looks to be and how large: set back or brought forward
          // so the perspective draws it at that size there.
          hovers[i] += ((pointer.index === i ? 1 : 0) - hovers[i]) * ease;
          const h = hovers[i];
          // How much it is the one being read.
          const w = Math.max(0, 1 - Math.abs(d));
          const s = Math.max(0.05, along(d, "s") * (1 + LIFT * h));
          const z = CAMERA_Z * (1 - 1 / s);
          mesh.position.set((x0 + along(d, "x")) / s, along(d, "y") / s, z);
          // The one being read turns; one leaving slows to a stop.
          if (!still) spins[i] += SPIN * dt * w * (1 + (HOVER_SPIN - 1) * h);
          mesh.rotation.set(along(d, "tip") + press.x * w, along(d, "turn") + press.y * w, -spins[i]);
          const base = Math.min(1, Math.max(0, along(d, "fade")));
          const fade = base + (Math.max(base, HOVER_FADE) - base) * h * (1 - w);
          uniforms.uOpacity.value = fade;
          uniforms.uBlur.value = Math.max(0, along(d, "blur")) * (1 - 0.8 * h);
          uniforms.uSpin.value = spins[i];
          // The band only on the disc being read, and only while it crosses.
          const crossing = i === active && cycle < 1 && !still;
          uniforms.uShine.value = crossing ? h * w : 0;
          uniforms.uShineAt.value = crossing ? cycle : 0;
          mesh.visible = fade > 0.01;
        }
      };

      let frame = 0;
      let last = performance.now();
      let onScreen = true;
      const tick = (now: number) => {
        frame = 0;
        const dt = Math.min(0.064, (now - last) / 1000);
        last = now;
        const target = valueRef.current;
        // Caught up the short way round, so a step past the last disc to the
        // first rolls on one disc rather than back through them all.
        const gap = wrap(target - shown);
        shown = still ? target : shown + gap * (1 - Math.exp(-dt * FOLLOW));
        if (Math.abs(gap) < 1e-4) shown = target;
        place(dt);
        renderer.render(scene, camera);
        // The disc being read keeps turning, so the frame runs on while the
        // row is on screen (and stops when it isn't, or under reduced motion).
        if ((shown !== target || !still) && onScreen) frame = requestAnimationFrame(tick);
      };
      kick.current = () => {
        if (frame || !onScreen || disposed) return;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      };

      const seen = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) kick.current();
      });
      seen.observe(el);
      const sized = new ResizeObserver(resize);
      sized.observe(el);
      resize();

      // The disc under the pointer, and where on it. One that isn't square
      // on can be picked; the pointer says so.
      const ray = new T.Raycaster();
      const at = new T.Vector2();
      const under = (e: PointerEvent) => {
        const b = canvas.getBoundingClientRect();
        at.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
        ray.setFromCamera(at, camera);
        return ray.intersectObjects(meshes.map((m) => m.mesh).filter((m) => m.visible))[0];
      };
      const hit = (e: PointerEvent) => {
        const index = under(e)?.object.userData.index as number | undefined;
        return index !== undefined && index !== disc(valueRef.current) ? index : undefined;
      };
      // Listened for on the box, not the canvas: the canvas reaches up over
      // the section before, which must keep its own clicks.
      const onMove = (e: PointerEvent) => {
        const found = under(e);
        const index = found ? (found.object.userData.index as number) : -1;
        if (found) {
          const local = found.object.worldToLocal(found.point.clone());
          pointer.x = local.x;
          pointer.y = local.y;
        }
        pointer.index = index;
        if (!drag) el.style.cursor = index !== -1 && index !== disc(valueRef.current) ? "pointer" : "grab";
        kick.current();
      };
      const onLeave = () => {
        pointer.index = -1;
        el.style.cursor = "";
        kick.current();
      };
      // A drag across the row turns it: a disc's width of travel a disc,
      // dragging left bringing on the ones to the right. Past a few pixels
      // it is a drag, not a click.
      let drag: { x: number; from: number; id: number; moved: boolean; value: number } | null = null;
      const perDisc = () => Math.max(60, layout.current.size * width * 1.1);
      const onDown = (e: PointerEvent) => {
        if (e.button !== 0) return;
        drag = { x: e.clientX, from: valueRef.current, id: e.pointerId, moved: false, value: valueRef.current };
      };
      const onDragMove = (e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) < 6) return;
        if (!drag.moved) {
          drag.moved = true;
          try {
            el.setPointerCapture(e.pointerId);
          } catch {}
          el.style.cursor = "grabbing";
        }
        drag.value = drag.from - dx / perDisc();
        dragRef.current.onDrag?.(drag.value);
      };
      const onClick = (e: PointerEvent) => {
        const was = drag;
        drag = null;
        if (was?.moved) {
          el.style.cursor = "grab";
          dragRef.current.onDragEnd?.(was.value);
          return;
        }
        const index = hit(e);
        if (index !== undefined) pickRef.current?.(index);
      };
      const onCancel = () => {
        if (drag?.moved) dragRef.current.onDragEnd?.(drag.value);
        drag = null;
      };
      // Up and down still scroll the page on a touch screen; across is ours.
      el.style.touchAction = "pan-y";
      el.style.cursor = "grab";
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointermove", onDragMove);
      el.addEventListener("pointerleave", onLeave);
      el.addEventListener("pointerup", onClick);
      el.addEventListener("pointercancel", onCancel);

      cleanup = () => {
        cancelAnimationFrame(frame);
        seen.disconnect();
        sized.disconnect();
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointermove", onDragMove);
        el.removeEventListener("pointerleave", onLeave);
        el.removeEventListener("pointerup", onClick);
        el.removeEventListener("pointercancel", onCancel);
        geometry.dispose();
        meshes.forEach(({ map, face, edge }) => {
          map.dispose();
          face.dispose();
          edge.dispose();
        });
        renderer.dispose();
        canvas.remove();
      };
    })();

    return () => {
      disposed = true;
      kick.current = () => {};
      cleanup();
    };
    // The discs don't change once shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The caller places the box (relative, or absolute over its screen).
  return <div ref={box} role="img" aria-label={label} className={className} />;
}
