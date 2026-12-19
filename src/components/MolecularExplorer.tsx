import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Boxes, RotateCcw, Search, ZoomIn, ZoomOut } from 'lucide-react';
import { CPK_COLORS, MOLECULE_LIBRARY, MoleculeEntry, VDW_RADII_A } from '../data/molecules';
import { calculateMolarMass } from '../utils/chemistryToolkit';
import { Language } from '../types/element';
import { FormulaText } from './FormulaText';

interface MolecularExplorerProps {
  lang: Language;
}

export const MolecularExplorer: React.FC<MolecularExplorerProps> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'inorganic' | 'organic' | 'polar' | 'nonpolar'>('all');
  const [selectedId, setSelectedId] = useState(MOLECULE_LIBRARY[0].id);
  const [renderStyle, setRenderStyle] = useState<'ball-stick' | 'space-filling'>('ball-stick');
  const [yaw, setYaw] = useState(0.5);
  const [pitch, setPitch] = useState(0.32);
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOLECULE_LIBRARY.filter((m) => {
      if (filter === 'inorganic' && m.classification !== 'inorganic') return false;
      if (filter === 'organic' && m.classification !== 'organic') return false;
      if (filter === 'polar' && m.polarity !== 'polar') return false;
      if (filter === 'nonpolar' && m.polarity !== 'nonpolar') return false;
      if (!q) return true;
      return (
        m.nameEn.toLowerCase().includes(q) ||
        m.nameAr.includes(query.trim()) ||
        m.formula.toLowerCase().includes(q) ||
        m.geometry.toLowerCase().includes(q)
      );
    });
  }, [query, filter]);

  const active: MoleculeEntry =
    MOLECULE_LIBRARY.find((m) => m.id === selectedId) ?? filtered[0] ?? MOLECULE_LIBRARY[0];

  const molarMass = useMemo(() => calculateMolarMass(active.formula), [active.formula]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 460;
    const height = 310;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, width, height);

    // Determine bounding scale so every molecule fits cleanly
    const maxCoord = Math.max(
      1.2,
      ...active.atoms.map((a) => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z)),
    );
    const scale = (96 / maxCoord) * zoom;
    const cx = width / 2;
    const cy = height / 2;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const project = (x: number, y: number, z: number) => {
      const rx = x * cosY - z * sinY;
      const rz1 = x * sinY + z * cosY;
      const ry = y * cosP - rz1 * sinP;
      const rz = y * sinP + rz1 * cosP;
      const persp = 6.5 / (6.5 - rz);
      return { px: cx + rx * scale * persp, py: cy - ry * scale * persp, z: rz, persp };
    };

    const projAtoms = active.atoms.map((a, idx) => ({
      ...a,
      idx,
      ...project(a.x, a.y, a.z),
    }));

    // Draw bonds first in ball-and-stick mode
    if (renderStyle === 'ball-stick') {
      const sortedBonds = [...active.bonds].sort(
        (a, b) =>
          (projAtoms[a.from].z + projAtoms[a.to].z) / 2 -
          (projAtoms[b.from].z + projAtoms[b.to].z) / 2,
      );
      for (const bond of sortedBonds) {
        const p1 = projAtoms[bond.from];
        const p2 = projAtoms[bond.to];
        const dx = p2.px - p1.px;
        const dy = p2.py - p1.py;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        ctx.strokeStyle = isDark ? '#94a3b8' : '#64748b';
        ctx.lineCap = 'round';

        const drawSeg = (offset: number, dashed = false) => {
          ctx.save();
          if (dashed) ctx.setLineDash([4, 4]);
          ctx.lineWidth = bond.order >= 2 ? 2.5 : 4;
          ctx.beginPath();
          ctx.moveTo(p1.px + nx * offset, p1.py + ny * offset);
          ctx.lineTo(p2.px + nx * offset, p2.py + ny * offset);
          ctx.stroke();
          ctx.restore();
        };

        if (bond.order === 1) {
          drawSeg(0);
        } else if (bond.order === 2) {
          drawSeg(-3.5);
          drawSeg(3.5);
        } else if (bond.order === 3) {
          drawSeg(-5.5);
          drawSeg(0);
          drawSeg(5.5);
        } else {
          // 1.5 aromatic / resonance bond
          drawSeg(-2.5, false);
          drawSeg(3.2, true);
        }
      }
    }

    // Depth-sorted shaded atoms
    const sortedAtoms = [...projAtoms].sort((a, b) => a.z - b.z);
    for (const a of sortedAtoms) {
      const baseVdw = VDW_RADII_A[a.element] ?? 1.6;
      const radius =
        renderStyle === 'space-filling'
          ? Math.max(14, baseVdw * scale * 0.62 * a.persp)
          : Math.max(10, (a.element === 'H' ? 11 : 17) * a.persp * zoom);

      const baseColor = CPK_COLORS[a.element] ?? '#64748b';
      const grad = ctx.createRadialGradient(
        a.px - radius * 0.32,
        a.py - radius * 0.32,
        radius * 0.1,
        a.px,
        a.py,
        radius,
      );
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, baseColor);
      grad.addColorStop(1, isDark ? '#0f172a' : '#334155');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(a.px, a.py, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.18)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      if (renderStyle === 'ball-stick' || radius >= 22) {
        ctx.fillStyle = a.element === 'H' ? '#0f172a' : '#ffffff';
        ctx.font = `bold ${Math.max(9, Math.min(13, radius * 0.62))}px ui-sans-serif, system-ui`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(a.element, a.px, a.py + 0.5);
      }
    }
  }, [active, renderStyle, yaw, pitch, zoom]);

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
    setPitch((prev) => Math.max(-1.4, Math.min(1.4, prev + dy * 0.012)));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Boxes className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {isAr ? 'مستكشف الجزيئات ثلاثي الأبعاد' : 'Molecular Explorer'}
            </h2>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {isAr
              ? 'نماذج ثلاثية الأبعاد تفاعلية مع الزوايا والقطبية والكتلة المولية المحسوبة.'
              : 'Interactive 3D ball-and-stick and space-filling models grounded in NIST WebBook & PubChem geometries.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'inorganic', 'organic', 'polar', 'nonpolar'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border capitalize cursor-pointer ${
                filter === f
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-5">
        {/* Searchable Compound List */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-hidden max-h-[540px]">
          <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 left-5 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? 'ابحث باسم المركب أو الصيغة...' : 'Search name, formula, geometry...'}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70 overflow-y-auto flex-1">
            {filtered.map((m) => {
              const isSelected = m.id === active.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(m.id);
                    setYaw(0.5);
                    setPitch(0.32);
                    setZoom(1);
                  }}
                  className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-start cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-100'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">
                      {isAr ? m.nameAr : m.nameEn}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate capitalize">
                      {m.geometry} · {m.polarity}
                    </div>
                  </div>
                  <span dir="ltr" className="text-xs font-mono-tabular font-bold text-sky-700 dark:text-sky-300 shrink-0">
                    <FormulaText formula={m.formula} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D Viewer & Verified Details */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <span>{isAr ? active.nameAr : active.nameEn}</span>
                  <span dir="ltr" className="text-sm font-mono-tabular text-sky-600 dark:text-sky-400 font-semibold">
                    (<FormulaText formula={active.formula} />)
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                  {active.classification} · {active.state25C} at 25 °C · {active.source}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setRenderStyle('ball-stick')}
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                      renderStyle === 'ball-stick'
                        ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Ball & Stick
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenderStyle('space-filling')}
                    className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                      renderStyle === 'space-filling'
                        ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Space-Filling
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.8, z + 0.2))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setYaw(0.5);
                    setPitch(0.32);
                    setZoom(1);
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                  aria-label="Reset view"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="relative rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70 flex items-center justify-center overflow-hidden">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="w-full max-w-[460px] h-[310px] cursor-grab active:cursor-grabbing touch-none"
                aria-label={`Interactive 3D molecular model of ${active.nameEn}`}
              />
              <span className="absolute bottom-2 left-3 text-[10px] text-slate-400 pointer-events-none">
                Drag to rotate · CPK atom colors · Offline 3D renderer
              </span>
            </div>

            {/* Key Properties Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Molar Mass <span className="text-sky-600 dark:text-sky-400">(calc.)</span>
                </div>
                <div className="font-mono-tabular font-bold mt-0.5">
                  {molarMass.total.toFixed(3)} g/mol
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">VSEPR Geometry</div>
                <div className="font-semibold mt-0.5">{active.geometry}</div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Bond Angle</div>
                <div className="font-mono-tabular font-semibold mt-0.5">{active.bondAngle}</div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Polarity / Hybrid.</div>
                <div className="font-semibold mt-0.5 capitalize">
                  {active.polarity}
                  {active.hybridization ? ` · ${active.hybridization}` : ''}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div className="space-y-1.5">
                <div className="font-semibold text-slate-800 dark:text-slate-200">Structure & Bonding</div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{active.description}</p>
                <div className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                  MP: {active.meltingPointK ? `${active.meltingPointK} K` : 'N/A'} · BP:{' '}
                  {active.boilingPointK ? `${active.boilingPointK} K` : 'N/A'}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="font-semibold text-slate-800 dark:text-slate-200">Common Applications</div>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc list-inside">
                  {active.uses.map((u) => (
                    <li key={u}>{u}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
