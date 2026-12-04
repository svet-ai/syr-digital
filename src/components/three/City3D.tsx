"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Pause, Play, RotateCcw } from "lucide-react";
import { ZONES } from "@/data/zones";
import { ROADS } from "@/data/transport";
import { POIS } from "@/data/infrastructure";
import { networksGeoJSON, LAYER_COLOR } from "@/components/map/mapData";
import { hashString, mulberry32 } from "@/lib/random";
import { zoneSnapshot } from "@/lib/city";
import { formatNumber } from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { LngLat, ZoneId } from "@/lib/types";

type LayerKey = "buildings" | "roads" | "water" | "energy" | "poi";
const LAYERS: { key: LayerKey; label: string; color: string }[] = [
  { key: "buildings", label: "Ғимараттар", color: "#5d7390" },
  { key: "roads", label: "Жолдар", color: "#338ced" },
  { key: "water", label: "Су желісі", color: LAYER_COLOR.water },
  { key: "energy", label: "Энергия желісі", color: LAYER_COLOR.energy },
  { key: "poi", label: "Нысандар", color: LAYER_COLOR.infrastructure },
];

const ORIGIN: LngLat = [65.505, 44.836];
/** Project lng/lat to scene units (≈ kilometres). */
function project([lng, lat]: LngLat): THREE.Vector2 {
  return new THREE.Vector2((lng - ORIGIN[0]) * 78.9, -(lat - ORIGIN[1]) * 111.2);
}

const PROFILE_HEIGHT: Record<string, [number, number]> = {
  business: [0.25, 0.9],
  residential: [0.15, 0.55],
  mixed: [0.12, 0.45],
  industrial: [0.08, 0.22],
  development: [0.05, 0.3],
};
const PROFILE_COLOR: Record<string, string> = {
  business: "#2b6cb0",
  residential: "#1f4f7a",
  mixed: "#22587a",
  industrial: "#4a4f63",
  development: "#1d6b6b",
};

export function City3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const groupsRef = useRef<Partial<Record<LayerKey, THREE.Group>>>({});
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [visible, setVisible] = useState<Record<LayerKey, boolean>>({ buildings: true, roads: true, water: true, energy: true, poi: true });
  const [rotate, setRotate] = useState(true);
  const [selected, setSelected] = useState<ZoneId | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setError("Браузер WebGL қолдамайды, 3D модельді көрсету мүмкін емес.");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setClearColor("#050b16");
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#050b16", 9, 22);
    const camera = new THREE.PerspectiveCamera(45, mount.clientWidth / mount.clientHeight, 0.05, 100);
    camera.position.set(4.5, 5.2, 6.5);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 1.5;
    controls.maxDistance = 16;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.6;
    controls.target.set(0, 0, -0.6);
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight("#8fb3ff", 0.55));
    const sun = new THREE.DirectionalLight("#ffffff", 1.1);
    sun.position.set(5, 10, 4);
    scene.add(sun);
    const rim = new THREE.DirectionalLight("#22d3ee", 0.5);
    rim.position.set(-6, 4, -6);
    scene.add(rim);

    // Ground + grid
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: "#07101d", roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    const grid = new THREE.GridHelper(30, 60, "#12304a", "#0c1f33");
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.6;
    grid.position.y = 0.001;
    scene.add(grid);

    // Schematic river band (illustrative only)
    const riverPts = [[-5, 2.1], [-2, 2.25], [0, 2.05], [2, 2.3], [5, 2.15]].map(([x, z]) => new THREE.Vector3(x, 0.004, z));
    const river = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(riverPts), 60, 0.16, 6, false), new THREE.MeshBasicMaterial({ color: "#0e4a66", transparent: true, opacity: 0.7 }));
    river.scale.y = 0.05;
    scene.add(river);

    const pickables: THREE.Object3D[] = [];

    // Buildings per zone
    const buildings = new THREE.Group();
    const edgeMat = new THREE.LineBasicMaterial({ color: "#22d3ee", transparent: true, opacity: 0.35 });
    for (const z of ZONES) {
      const pts = z.polygon.map(project);
      const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x));
      const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
      const outline = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, 0.01, p.y))), new THREE.LineDashedMaterial({ color: "#22d3ee", dashSize: 0.08, gapSize: 0.05, transparent: true, opacity: 0.7 }));
      outline.computeLineDistances();
      buildings.add(outline);

      const rnd = mulberry32(hashString(`3d-${z.id}`));
      const [hMin, hMax] = PROFILE_HEIGHT[z.profile];
      const mat = new THREE.MeshStandardMaterial({ color: PROFILE_COLOR[z.profile], roughness: 0.6, metalness: 0.2, emissive: "#0a2a44", emissiveIntensity: 0.4 });
      const step = 0.42;
      for (let x = minX + 0.25; x < maxX - 0.2; x += step) {
        for (let y = minY + 0.25; y < maxY - 0.2; y += step) {
          if (rnd() < 0.28) continue;
          const w = 0.12 + rnd() * 0.16, d = 0.12 + rnd() * 0.16;
          const h = hMin + Math.pow(rnd(), 2) * (hMax - hMin);
          const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          box.position.set(x + (rnd() - 0.5) * 0.1, h / 2, y + (rnd() - 0.5) * 0.1);
          box.userData.zoneId = z.id;
          const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), edgeMat);
          box.add(edges);
          buildings.add(box);
          pickables.push(box);
        }
      }
    }
    scene.add(buildings);

    // Roads
    const roads = new THREE.Group();
    for (const r of ROADS) {
      const color = r.load >= 65 ? "#dc3c3d" : r.load >= 45 ? "#fbb315" : "#0aac23";
      const pts = r.path.map(project);
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const len = a.distanceTo(b);
        const seg = new THREE.Mesh(new THREE.BoxGeometry(len, 0.01, 0.07), new THREE.MeshBasicMaterial({ color }));
        seg.position.set((a.x + b.x) / 2, 0.012, (a.y + b.y) / 2);
        seg.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x);
        roads.add(seg);
      }
    }
    scene.add(roads);

    // Utility networks (schematic tubes)
    const water = new THREE.Group();
    const energy = new THREE.Group();
    for (const f of networksGeoJSON().features) {
      const layer = f.properties?.layer as "water" | "energy";
      const y = layer === "water" ? 0.04 : 0.55;
      const curve = new THREE.CatmullRomCurve3((f.geometry.coordinates as LngLat[]).map((c) => { const p = project(c); return new THREE.Vector3(p.x, y, p.y); }));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, layer === "water" ? 0.035 : 0.018, 8, false), new THREE.MeshBasicMaterial({ color: LAYER_COLOR[layer], transparent: true, opacity: 0.9 }));
      (layer === "water" ? water : energy).add(tube);
    }
    scene.add(water, energy);

    // Facilities
    const poi = new THREE.Group();
    const pulse: THREE.Mesh[] = [];
    for (const p of POIS) {
      const pos = project(p.position);
      const color = LAYER_COLOR[p.layer];
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6 }));
      pole.position.set(pos.x, 0.25, pos.y);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), new THREE.MeshBasicMaterial({ color }));
      orb.position.set(pos.x, 0.55, pos.y);
      const target = p.layer === "energy" ? energy : p.layer === "water" ? water : poi;
      target.add(pole, orb);
      if (p.status === "high") {
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.1, 32), new THREE.MeshBasicMaterial({ color: "#dc3c3d", transparent: true, side: THREE.DoubleSide }));
        ring.position.set(pos.x, 0.015, pos.y);
        ring.rotation.x = -Math.PI / 2;
        target.add(ring);
        pulse.push(ring);
      }
    }
    scene.add(poi);

    groupsRef.current = { buildings, roads, water, energy, poi };

    // Picking
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downAt = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => (downAt = { x: e.clientX, y: e.clientY });
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return; // was a drag
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(pickables, false)[0];
      setSelected(hit ? (hit.object.userData.zoneId as ZoneId) : null);
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const ro = new ResizeObserver(() => {
      const w = mount.clientWidth, h = mount.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    ro.observe(mount);

    let raf = 0;
    const t0 = performance.now();
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      for (const r of pulse) {
        const s = 1 + ((t * 0.8) % 1) * 2.5;
        r.scale.set(s, s, s);
        (r.material as THREE.MeshBasicMaterial).opacity = 1 - ((t * 0.8) % 1);
      }
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    for (const l of LAYERS) {
      const g = groupsRef.current[l.key];
      if (g) g.visible = visible[l.key];
    }
  }, [visible]);

  useEffect(() => {
    if (controlsRef.current) controlsRef.current.autoRotate = rotate;
  }, [rotate]);

  const resetCamera = () => {
    cameraRef.current?.position.set(4.5, 5.2, 6.5);
    controlsRef.current?.target.set(0, 0, -0.6);
  };

  const s = selected ? zoneSnapshot(selected) : null;

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
      <div className="relative h-[62vh] min-h-[420px] overflow-hidden rounded-xl border border-line xl:h-[calc(100vh-230px)]">
        <div ref={mountRef} className="absolute inset-0" aria-label="Қызылорданың стильдендірілген 3D моделі" role="img" />
        {error && <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted">{error}</div>}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {LAYERS.map((l) => (
            <button key={l.key} type="button" aria-pressed={visible[l.key]} onClick={() => setVisible((v) => ({ ...v, [l.key]: !v[l.key] }))} className={visible[l.key] ? "chip-on" : "chip-off"}>
              <span className="h-2 w-2 rounded-full" style={{ background: l.color }} /> {l.label}
            </button>
          ))}
        </div>
        <div className="absolute bottom-3 left-3 flex gap-1.5">
          <button type="button" className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => setRotate((r) => !r)}>
            {rotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />} {rotate ? "Айналуды тоқтату" : "Айналдыру"}
          </button>
          <button type="button" className="btn-ghost px-2.5 py-1.5 text-xs" onClick={resetCamera}>
            <RotateCcw className="h-3.5 w-3.5" /> Камераны қалпына келтіру
          </button>
        </div>
        <div className="pointer-events-none absolute bottom-3 right-3 hidden rounded-md bg-ink-900/80 px-2 py-1 text-[10.5px] text-muted sm:block">
          Тышқан: айналдыру · Дөңгелек: масштаб · Оң батырма: жылжыту
        </div>
      </div>
      <aside className="card card-pad flex flex-col gap-3">
        <div className="label">Таңдалған аймақ</div>
        {s ? (
          <>
            <h2 className="text-base font-semibold">{s.name}</h2>
            <p className="text-xs text-muted">{s.description}</p>
            <ul className="flex flex-col gap-2 text-xs">
              <li className="flex items-center justify-between gap-2"><span className="text-muted">Кептеліс</span><span className="font-mono">{s.transport.congestionIndex}/100</span></li>
              <li className="flex items-center justify-between gap-2"><span className="text-muted">Су</span><span className="font-mono">{formatNumber(s.water.dailyM3)} м³/тәул.</span></li>
              <li className="flex items-center justify-between gap-2"><span className="text-muted">Энергия</span><span className="font-mono">{s.energy.dailyMWh} МВт·сағ/тәул.</span></li>
              <li className="flex items-center justify-between gap-2"><span className="text-muted">Инфрақұрылым</span><span className="font-mono">{s.infrastructure.conditionIndex}/100</span></li>
            </ul>
            <StatusBadge level={s.transport.level} size="xs" />
          </>
        ) : (
          <p className="text-xs text-muted">Модельдегі ғимараттарды басып, аймақ көрсеткіштерін көріңіз.</p>
        )}
        <div className="mt-auto rounded-lg border border-line bg-ink-900/60 p-3 text-[11px] leading-relaxed text-muted">
          Бұл — иллюстрациялық цифрлық модель. Ғимараттар, өзен және желілер схемалық түрде генерацияланған, олар түсірілім немесе инженерлік дәл модель емес.
        </div>
      </aside>
    </div>
  );
}
