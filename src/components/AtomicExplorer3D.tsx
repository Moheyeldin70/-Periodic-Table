import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, ZoomIn, ZoomOut, Info } from 'lucide-react';
import { ORBITAL_CATALOG, OrbitalType, EXCITED_STATE_NOTES } from '../data/atomicModels';

interface Point3D {
  x: number;
  y: number;
  z: number;
  phase: 1 | -1;
}

/** Deterministic PRNG (mulberry32) so clouds don't flicker across renders. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Evaluate signed hydrogen-like wavefunction amplitude (scaled units) for realistic probability sampling. */
function evalWavefunction(type: OrbitalType, x: number, y: number, z: number): number {
  const r = Math.sqrt(x * x + y * y + z * z) + 1e-6;
  const cosTheta = z / r;
  switch (type) {
    case '1s':
      return Math.exp(-r * 1.6);
    case '2s':
      return (2 - r * 2.2) * Math.exp(-r * 1.1);
    case '2pz':
      return z * Math.exp(-r * 1.15);
    case '2px':
      return x * Math.exp(-r * 1.15);
    case '2py':
      return y * Math.exp(-r * 1.15);
    case '3dz2':
      return (3 * cosTheta * cosTheta - 1) * r * r * Math.exp(-r * 1.15);
    case '3dxy':
      return x * y * Math.exp(-r * 1.15);
    case '4fz3':
      return (5 * cosTheta * cosTheta * cosTheta - 3 * cosTheta) * r * r * Math.exp(-r * 1.25);
  }
}

function generateOrbitalCloud(type: OrbitalType, targetCount = 1350): Point3D[] {
  const rand = mulberry32(type.charCodeAt(0) * 997 + type.charCodeAt(1) * 131 + targetCount);
  const points: Point3D[] = [];
  const box = type === '1s' ? 2.4 : type === '2s' ? 3.5 : 4.2;

  // Estimate peak probability density |psi|^2 for normalized rejection sampling
  let maxP = 1e-6;
  for (let i = 0; i < 600; i++) {
    const x = (rand() * 2 - 1) * box;
    const y = (rand() * 2 - 1) * box;
    const z = (rand() * 2 - 1) * box;
    const psi = evalWavefunction(type, x, y, z);
    const p = psi * psi;
    if (p > maxP) maxP = p;
  }

  let attempts = 0;
  while (points.length < targetCount && attempts < targetCount * 45) {
    attempts++;
    const x = (rand() * 2 - 1) * box;
    const y = (rand() * 2 - 1) * box;
    const z = (rand() * 2 - 1) * box;
    const psi = evalWavefunction(type, x, y, z);
    const prob = (psi * psi) / maxP;
    if (rand() < prob) {
      const scale = 1 / box;
      points.push({ x: x * scale, y: y * scale, z: z * scale, phase: psi >= 0 ? 1 : -1 });
    }
  }
  return points;
}

interface Nucleon {
  x: number;
  y: number;
  z: number;
  isProton: boolean;
}

function generateNucleusCluster(protons: number, neutrons: number): Nucleon[] {
  const total = protons + neutrons;
  const maxShown = 64;
  const ratio = total > maxShown ? maxShown / total : 1;
  const shownP = Math.max(1, Math.round(protons * ratio));
  const shownN = Math.max(0, Math.round(neutrons * ratio));
  const count = shownP + shownN;
  const rand = mulberry32(protons * 31 + neutrons * 17 + 7);
  const nucleons: Nucleon[] = [];

  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const isProton = i % 2 === 0 ? i / 2 < shownP : shownN <= (i - 1) / 2;
    const r = count === 1 ? 0 : 0.14 * Math.cbrt((i + 1) / count) * (0.85 + 0.15 * rand());
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    nucleons.push({
      x: Math.cos(theta) * rad * r,
      y: y * r,
      z: Math.sin(theta) * rad * r,
      isProton,
    });
  }
  return nucleons;
}

interface AtomicExplorer3DProps {
  atomicNumber: number;
  symbol: string;
  protons: number;
  neutrons: number;
  shells: number[];
  defaultOrbital?: OrbitalType;
}

export const AtomicExplorer3D: React.FC<AtomicExplorer3DProps> = ({
  atomicNumber,
  symbol,
  protons,
  neutrons,
  shells,
  defaultOrbital,
}) => {
  const inferredDefault: OrbitalType = useMemo(() => {
    if (defaultOrbital) return defaultOrbital;
    if (atomicNumber <= 2) return '1s';
    if (atomicNumber <= 4) return '2s';
    if (atomicNumber <= 18) return '2pz';
    if (atomicNumber >= 57 && atomicNumber <= 71) return '4fz3';
    if (atomicNumber >= 89 && atomicNumber <= 103) return '4fz3';
    if (atomicNumber >= 21 && atomicNumber <= 30) return '3dz2';
    return '3dxy';
  }, [atomicNumber, defaultOrbital]);

  const [mode, setMode] = useState<'orbital' | 'nucleus'>('orbital');
  const [orbital, setOrbital] = useState<OrbitalType>(inferredDefault);
  const [yaw, setYaw] = useState(0.55);
  const [pitch, setPitch] = useState(0.38);
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    setOrbital(inferredDefault);
  }, [inferredDefault]);

  const cloud = useMemo(() => generateOrbitalCloud(orbital, 1300), [orbital]);
  const nucleons = useMemo(() => generateNucleusCluster(protons, neutrons), [protons, neutrons]);
  const orbitalInfo = ORBITAL_CATALOG.find((o) => o.id === orbital) ?? ORBITAL_CATALOG[0];
  const excitedNote = EXCITED_STATE_NOTES[atomicNumber];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 320;
    const height = 240;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2;
    const scale = 104 * zoom;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const project = (x: number, y: number, z: number) => {
      const rx = x * cosY - z * sinY;
      const rz1 = x * sinY + z * cosY;
      const ry = y * cosP - rz1 * sinP;
      const rz = y * sinP + rz1 * cosP;
      const persp = 3.2 / (3.2 - rz * 0.65);
      return { px: cx + rx * scale * persp, py: cy - ry * scale * persp, z: rz, persp };
    };

    // Subtle coordinate axes
    const axes: Array<[number, number, number, string]> = [
      [1, 0, 0, 'x'],
      [0, 1, 0, 'y'],
      [0, 0, 1, 'z'],
    ];
    ctx.lineWidth = 1;
    ctx.font = '10px ui-monospace, monospace';
    for (const [ax, ay, az, lbl] of axes) {
      const p0 = project(-ax * 0.9, -ay * 0.9, -az * 0.9);
      const p1 = project(ax * 0.9, ay * 0.9, az * 0.9);
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.2)' : 'rgba(71,85,105,0.22)';
      ctx.beginPath();
      ctx.moveTo(p0.px, p0.py);
      ctx.lineTo(p1.px, p1.py);
      ctx.stroke();
      ctx.fillStyle = isDark ? 'rgba(148,163,184,0.7)' : 'rgba(71,85,105,0.7)';
      ctx.fillText(lbl, p1.px + 3, p1.py - 3);
    }

    if (mode === 'orbital') {
      const projected = cloud
        .map((pt) => {
          const p = project(pt.x, pt.y, pt.z);
          return { ...p, phase: pt.phase };
        })
        .sort((a, b) => a.z - b.z);

      for (const pt of projected) {
        const depthAlpha = Math.max(0.18, Math.min(0.85, 0.45 + pt.z * 0.32));
        const r = Math.max(1.0, 1.5 * pt.persp);
        ctx.fillStyle =
          pt.phase === 1
            ? `rgba(14, 165, 233, ${depthAlpha})` // + lobe sky blue
            : `rgba(245, 158, 11, ${depthAlpha})`; // - lobe amber
        ctx.beginPath();
        ctx.arc(pt.px, pt.py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tiny nucleus marker
      const nCenter = project(0, 0, 0);
      ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
      ctx.beginPath();
      ctx.arc(nCenter.px, nCenter.py, 3.2 * nCenter.persp, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Translucent 3D shell boundary spheres (educational principal levels K–Q)
      const shellCount = shells.length;
      for (let i = 0; i < shellCount; i++) {
        const sr = 0.28 + ((i + 1) / Math.max(1, shellCount)) * 0.62;
        ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.24)' : 'rgba(2, 132, 199, 0.22)';
        ctx.lineWidth = i === shellCount - 1 ? 1.4 : 0.9;
        ctx.beginPath();
        ctx.ellipse(cx, cy, sr * scale, sr * scale * Math.max(0.35, Math.abs(Math.cos(pitch))), 0, 0, Math.PI * 2);
        ctx.stroke();

        // Diffuse electron shell count markers (equatorial visual indicator)
        const eCount = shells[i];
        const drawCount = Math.min(eCount, 18);
        for (let k = 0; k < drawCount; k++) {
          const ang = (k / drawCount) * Math.PI * 2 + i * 0.7;
          const ep = project(Math.cos(ang) * sr, Math.sin(ang * 2) * sr * 0.22, Math.sin(ang) * sr);
          ctx.fillStyle = i === shellCount - 1 ? '#0ea5e9' : isDark ? '#94a3b8' : '#475569';
          ctx.beginPath();
          ctx.arc(ep.px, ep.py, i === shellCount - 1 ? 2.6 : 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Depth-sorted nucleons
      const projNuc = nucleons
        .map((n) => ({ ...project(n.x, n.y, n.z), isProton: n.isProton }))
        .sort((a, b) => a.z - b.z);
      for (const n of projNuc) {
        const r = Math.max(2.2, 4.2 * n.persp * zoom);
        ctx.fillStyle = n.isProton ? '#e11d48' : isDark ? '#64748b' : '#475569';
        ctx.beginPath();
        ctx.arc(n.px, n.py, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(15,23,42,0.4)' : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }
  }, [cloud, nucleons, shells, mode, yaw, pitch, zoom]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    setYaw((prev) => prev + dx * 0.012);
    setPitch((prev) => Math.max(-1.35, Math.min(1.35, prev + dy * 0.012)));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('orbital')}
            className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
              mode === 'orbital'
                ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Quantum Orbitals (|ψ|²)
          </button>
          <button
            type="button"
            onClick={() => setMode('nucleus')}
            className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
              mode === 'nucleus'
                ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            3D Nucleus & Shells
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.75, z + 0.2))}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.65, z - 0.2))}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setYaw(0.55);
              setPitch(0.38);
              setZoom(1);
            }}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Reset view"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {mode === 'orbital' && (
        <div className="flex flex-wrap gap-1" dir="ltr">
          {ORBITAL_CATALOG.map((orb) => (
            <button
              key={orb.id}
              type="button"
              onClick={() => setOrbital(orb.id)}
              className={`px-2 py-0.5 rounded-md border text-[11px] font-mono-tabular cursor-pointer transition-colors ${
                orb.id === orbital
                  ? 'bg-sky-600 text-white border-sky-600 font-semibold'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-400'
              }`}
            >
              {orb.label}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-[320px_1fr] gap-4 items-center">
        <div className="relative rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70 flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-[320px] h-[240px] max-w-full cursor-grab active:cursor-grabbing touch-none"
            aria-label={`Interactive 3D ${mode === 'orbital' ? `${orbitalInfo.label} quantum orbital` : `nucleus and shells for ${symbol}`}`}
          />
          <span className="absolute bottom-1.5 left-2.5 text-[10px] text-slate-400 pointer-events-none">
            Drag to rotate · Offline 3D projection
          </span>
        </div>

        <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
          {mode === 'orbital' ? (
            <>
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono-tabular">
                  {orbitalInfo.label} Orbital · {orbitalInfo.quantumNumbers}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Shape: {orbitalInfo.shape} · Nodes: {orbitalInfo.nodes}
                </p>
              </div>
              <p className="leading-relaxed">{orbitalInfo.description}</p>
              <div className="flex flex-wrap gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                  Positive phase (+ψ)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  Negative phase (−ψ)
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {symbol} Nucleus ({protons} protons, {neutrons} neutrons)
              </div>
              <p className="leading-relaxed">
                Red spheres represent protons (+), slate spheres represent neutrons (0).
                {protons + neutrons > 64
                  ? ' Nucleus cluster is scaled to 64 representative nucleons for clarity.'
                  : ' All individual nucleons are shown in a compact spherical packing.'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Shell rings represent principal energy levels (n = 1…{shells.length}) — not classical planetary tracks.
              </p>
            </>
          )}

          {excitedNote && (
            <div className="rounded-lg border border-sky-200/70 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/30 p-2.5 text-[11px]">
              <strong className="text-sky-800 dark:text-sky-300">Excited-state emission ({excitedNote.source}):</strong>{' '}
              {excitedNote.transition} — <span className="font-mono-tabular">{excitedNote.wavelengthNm}</span> ({excitedNote.emission}).
            </div>
          )}

          <div className="flex items-start gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 pt-1">
            <Info className="w-3 h-3 mt-0.5 shrink-0 text-sky-500" />
            <span>
              Hydrogen-like single-electron wavefunctions illustrate orbital symmetry and nodal geometry; multi-electron atoms experience shielding and relativistic shifts.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
