import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Scale,
  FlaskConical,
  Atom,
  Gauge,
  ArrowLeftRight,
  Binary,
  Zap,
  TrendingUp,
  Layers,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Info,
} from 'lucide-react';
import { ALL_ELEMENTS } from '../data/elements';
import { ElementData, Language } from '../types/element';
import { getElementName } from '../utils/localization';
import {
  AVOGADRO,
  GAS_CONSTANT_R_L_ATM,
  UNIT_DEFINITIONS,
  UnitCategory,
  balanceChemicalEquation,
  buildAufbauBoxes,
  calculateMolarMass,
  calculateOxidationStates,
  convertUnit,
} from '../utils/chemistryToolkit';
import { FormulaText } from './FormulaText';

type ToolId =
  | 'balancer'
  | 'molar-mass'
  | 'mole'
  | 'stoichiometry'
  | 'concentration'
  | 'gas-laws'
  | 'units'
  | 'electron-config'
  | 'oxidation'
  | 'trends';

interface ToolkitViewProps {
  lang: Language;
  onOpenTrends: () => void;
  onInspectElement: (el: ElementData) => void;
}

const TOOL_LIST: Array<{ id: ToolId; label: string; arLabel: string; Icon: typeof Calculator; summary: string }> = [
  { id: 'balancer', label: 'Equation Balancer', arLabel: 'موازن المعادلات', Icon: Scale, summary: 'Exact integer balancing' },
  { id: 'molar-mass', label: 'Molar Mass', arLabel: 'الكتلة المولية', Icon: FlaskConical, summary: 'g/mol & mass %' },
  { id: 'mole', label: 'Mole Calculator', arLabel: 'حاسبة المولات', Icon: Layers, summary: 'm ↔ n ↔ N ↔ V' },
  { id: 'stoichiometry', label: 'Stoichiometry', arLabel: 'الحسابات الكيميائية', Icon: Calculator, summary: 'Limiting reactant & yield' },
  { id: 'concentration', label: 'Concentration & Dilution', arLabel: 'التركيز والتخفيف', Icon: FlaskConical, summary: 'M = n/V · C₁V₁ = C₂V₂' },
  { id: 'gas-laws', label: 'Gas Laws', arLabel: 'قوانين الغازات', Icon: Gauge, summary: 'PV = nRT & Combined' },
  { id: 'units', label: 'Unit Converter', arLabel: 'محوّل الوحدات', Icon: ArrowLeftRight, summary: 'T, P, E, V, mass' },
  { id: 'electron-config', label: 'Electron Config', arLabel: 'التوزيع الإلكتروني', Icon: Atom, summary: 'Aufbau & Hund boxes' },
  { id: 'oxidation', label: 'Oxidation Numbers', arLabel: 'أعداد الأكسدة', Icon: Binary, summary: 'Rule-based solver' },
  { id: 'trends', label: 'Periodic Trends', arLabel: 'الاتجاهات الدورية', Icon: TrendingUp, summary: 'Explore across P & G' },
];

const EQUATION_PRESETS = [
  'Fe + O2 -> Fe2O3',
  'C3H8 + O2 -> CO2 + H2O',
  'Al + HCl -> AlCl3 + H2',
  'KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2',
];

const FORMULA_PRESETS = ['H2O', 'H2SO4', 'Ca(OH)2', 'Al2(SO4)3', 'CuSO4·5H2O', 'C6H12O6'];

const OX_PRESETS: Array<{ formula: string; charge: number }> = [
  { formula: 'H2SO4', charge: 0 },
  { formula: 'SO4', charge: -2 },
  { formula: 'Cr2O7', charge: -2 },
  { formula: 'KMnO4', charge: 0 },
  { formula: 'H2O2', charge: 0 },
  { formula: 'OF2', charge: 0 },
  { formula: 'NaH', charge: 0 },
];

function fmt(n: number, digits = 4): string {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) !== 0 && (Math.abs(n) >= 1e6 || Math.abs(n) < 1e-3)) {
    return n.toExponential(3);
  }
  return Number(n.toFixed(digits)).toString();
}

export const ToolkitView: React.FC<ToolkitViewProps> = ({ lang, onOpenTrends, onInspectElement }) => {
  const isAr = lang === 'ar';
  const [activeTool, setActiveTool] = useState<ToolId>('balancer');

  // 1. Balancer
  const [eqInput, setEqInput] = useState('Fe + O2 -> Fe2O3');
  const eqResult = useMemo(() => balanceChemicalEquation(eqInput), [eqInput]);

  // 2. Molar mass
  const [mmFormula, setMmFormula] = useState('H2SO4');
  const mmResult = useMemo(() => calculateMolarMass(mmFormula), [mmFormula]);

  // 3. Mole calculator
  const [moleFormula, setMoleFormula] = useState('H2O');
  const [moleInputMode, setMoleInputMode] = useState<'mass' | 'moles' | 'particles'>('mass');
  const [moleValue, setMoleValue] = useState('18');
  const [gasCond, setGasCond] = useState<'STP' | 'SATP'>('STP'); // STP = 22.414 L/mol (0°C, 1 atm), SATP = 24.789 L/mol (25°C, 1 bar)

  // 4. Stoichiometry
  const [stoichEq, setStoichEq] = useState('2H2 + O2 -> 2H2O');
  const [stoichMassA, setStoichMassA] = useState('10');
  const [stoichMassB, setStoichMassB] = useState('64');
  const [stoichActualYield, setStoichActualYield] = useState('');

  // 5. Concentration & Dilution
  const [concTab, setConcTab] = useState<'molarity' | 'dilution'>('molarity');
  const [molarFormula, setMolarFormula] = useState('NaCl');
  const [soluteGrams, setSoluteGrams] = useState('5.844');
  const [solVolumeL, setSolVolumeL] = useState('0.5');
  const [c1, setC1] = useState('6');
  const [v1, setV1] = useState('');
  const [c2, setC2] = useState('0.5');
  const [v2, setV2] = useState('100');

  // 6. Gas laws
  const [gasTab, setGasTab] = useState<'ideal' | 'combined'>('ideal');
  const [idealSolveFor, setIdealSolveFor] = useState<'P' | 'V' | 'n' | 'T'>('V');
  const [idealP, setIdealP] = useState('1');
  const [idealV, setIdealV] = useState('22.414');
  const [idealN, setIdealN] = useState('1');
  const [idealT, setIdealT] = useState('273.15');
  const [combP1, setCombP1] = useState('1');
  const [combV1, setCombV1] = useState('2');
  const [combT1, setCombT1] = useState('300');
  const [combP2, setCombP2] = useState('2');
  const [combT2, setCombT2] = useState('300');

  // 7. Unit converter
  const [unitCat, setUnitCat] = useState<UnitCategory>('temperature');
  const [unitVal, setUnitVal] = useState('25');
  const [fromUnit, setFromUnit] = useState('C');
  const [toUnit, setToUnit] = useState('K');

  // 8. Electron configuration helper
  const [ecZ, setEcZ] = useState(26);

  // 9. Oxidation numbers
  const [oxFormula, setOxFormula] = useState('H2SO4');
  const [oxCharge, setOxCharge] = useState('0');
  const oxResult = useMemo(
    () => calculateOxidationStates(oxFormula, Number.parseInt(oxCharge, 10) || 0),
    [oxFormula, oxCharge],
  );

  // Derived mole calculations
  const moleCalc = useMemo(() => {
    const mm = calculateMolarMass(moleFormula);
    const val = Number.parseFloat(moleValue);
    if (mm.error || mm.total <= 0) return { error: mm.error || 'Invalid formula.' };
    if (!Number.isFinite(val) || val < 0) return { error: 'Enter a non-negative number.' };

    const molarVol = gasCond === 'STP' ? 22.414 : 24.789;
    let moles = 0;
    if (moleInputMode === 'mass') moles = val / mm.total;
    else if (moleInputMode === 'moles') moles = val;
    else moles = val / AVOGADRO;

    return {
      molarMass: mm.total,
      mass: moles * mm.total,
      moles,
      particles: moles * AVOGADRO,
      gasVolumeL: moles * molarVol,
      molarVol,
    };
  }, [moleFormula, moleInputMode, moleValue, gasCond]);

  // Derived stoichiometry calculations
  const stoichCalc = useMemo(() => {
    const bal = balanceChemicalEquation(stoichEq);
    if (bal.error) return { error: bal.error };
    if (bal.reactants.length < 2 || bal.products.length < 1) {
      return { error: 'Enter an equation with at least 2 reactants and 1 product.' };
    }
    const rA = bal.reactants[0];
    const rB = bal.reactants[1];
    const pMain = bal.products[0];

    const mmA = calculateMolarMass(rA.formula);
    const mmB = calculateMolarMass(rB.formula);
    const mmP = calculateMolarMass(pMain.formula);
    if (mmA.error || mmB.error || mmP.error) {
      return { error: mmA.error || mmB.error || mmP.error || 'Invalid formula.' };
    }

    const mA = Number.parseFloat(stoichMassA);
    const mB = Number.parseFloat(stoichMassB);
    if (!Number.isFinite(mA) || !Number.isFinite(mB) || mA < 0 || mB < 0) {
      return { error: 'Enter non-negative reactant masses in grams.' };
    }

    const nA = mA / mmA.total;
    const nB = mB / mmB.total;
    const extentA = nA / rA.coeff;
    const extentB = nB / rB.coeff;
    const limiting = extentA <= extentB ? rA : rB;
    const excess = extentA <= extentB ? rB : rA;
    const extent = Math.min(extentA, extentB);

    const excessUsedMoles = extent * excess.coeff;
    const excessInitialMoles = extentA <= extentB ? nB : nA;
    const excessMm = extentA <= extentB ? mmB.total : mmA.total;
    const excessRemainingG = Math.max(0, (excessInitialMoles - excessUsedMoles) * excessMm);

    const prodMoles = extent * pMain.coeff;
    const prodMassG = prodMoles * mmP.total;
    const actualVal = Number.parseFloat(stoichActualYield);
    const pctYield =
      stoichActualYield.trim() !== '' && Number.isFinite(actualVal) && prodMassG > 0
        ? (actualVal / prodMassG) * 100
        : null;

    return {
      balanced: bal.balanced,
      rA,
      rB,
      pMain,
      nA,
      nB,
      limiting: limiting.formula,
      excess: excess.formula,
      excessRemainingG,
      prodMoles,
      prodMassG,
      pctYield,
      mmA: mmA.total,
      mmB: mmB.total,
      mmP: mmP.total,
    };
  }, [stoichEq, stoichMassA, stoichMassB, stoichActualYield]);

  // Derived concentration / dilution
  const molarityCalc = useMemo(() => {
    const mm = calculateMolarMass(molarFormula);
    const g = Number.parseFloat(soluteGrams);
    const v = Number.parseFloat(solVolumeL);
    if (mm.error || !Number.isFinite(g) || !Number.isFinite(v) || g < 0 || v <= 0) {
      return { error: mm.error || 'Enter a non-negative mass and positive volume (L).' };
    }
    const moles = g / mm.total;
    return { mm: mm.total, moles, molarity: moles / v };
  }, [molarFormula, soluteGrams, solVolumeL]);

  const dilutionCalc = useMemo(() => {
    const values = { C1: Number.parseFloat(c1), V1: Number.parseFloat(v1), C2: Number.parseFloat(c2), V2: Number.parseFloat(v2) };
    const empties = (Object.keys(values) as Array<keyof typeof values>).filter((k) => !Number.isFinite(values[k]));
    if (empties.length !== 1) {
      return { error: 'Leave exactly ONE field blank to solve C₁V₁ = C₂V₂.' };
    }
    const missing = empties[0];
    if (missing === 'V1') {
      if (values.C1 <= 0) return { error: 'C₁ must be > 0.' };
      return { solved: 'V₁', value: (values.C2 * values.V2) / values.C1, unit: 'mL' };
    }
    if (missing === 'C1') {
      if (values.V1 <= 0) return { error: 'V₁ must be > 0.' };
      return { solved: 'C₁', value: (values.C2 * values.V2) / values.V1, unit: 'M' };
    }
    if (missing === 'V2') {
      if (values.C2 <= 0) return { error: 'C₂ must be > 0.' };
      return { solved: 'V₂', value: (values.C1 * values.V1) / values.C2, unit: 'mL' };
    }
    if (values.V2 <= 0) return { error: 'V₂ must be > 0.' };
    return { solved: 'C₂', value: (values.C1 * values.V1) / values.V2, unit: 'M' };
  }, [c1, v1, c2, v2]);

  // Derived ideal & combined gas law
  const idealCalc = useMemo(() => {
    const P = Number.parseFloat(idealP);
    const V = Number.parseFloat(idealV);
    const n = Number.parseFloat(idealN);
    const T = Number.parseFloat(idealT);
    const R = GAS_CONSTANT_R_L_ATM;
    if (idealSolveFor === 'P') {
      if (!Number.isFinite(V) || !Number.isFinite(n) || !Number.isFinite(T) || V <= 0 || n < 0 || T <= 0) return { error: 'V > 0, n ≥ 0, T > 0 required.' };
      return { label: 'Pressure (P)', value: (n * R * T) / V, unit: 'atm', formula: 'P = nRT / V' };
    }
    if (idealSolveFor === 'V') {
      if (!Number.isFinite(P) || !Number.isFinite(n) || !Number.isFinite(T) || P <= 0 || n < 0 || T <= 0) return { error: 'P > 0, n ≥ 0, T > 0 required.' };
      return { label: 'Volume (V)', value: (n * R * T) / P, unit: 'L', formula: 'V = nRT / P' };
    }
    if (idealSolveFor === 'n') {
      if (!Number.isFinite(P) || !Number.isFinite(V) || !Number.isFinite(T) || P < 0 || V < 0 || T <= 0) return { error: 'P ≥ 0, V ≥ 0, T > 0 required.' };
      return { label: 'Amount (n)', value: (P * V) / (R * T), unit: 'mol', formula: 'n = PV / RT' };
    }
    if (!Number.isFinite(P) || !Number.isFinite(V) || !Number.isFinite(n) || P < 0 || V < 0 || n <= 0) return { error: 'P ≥ 0, V ≥ 0, n > 0 required.' };
    return { label: 'Temperature (T)', value: (P * V) / (n * R), unit: 'K', formula: 'T = PV / nR' };
  }, [idealSolveFor, idealP, idealV, idealN, idealT]);

  const combinedCalc = useMemo(() => {
    const P1 = Number.parseFloat(combP1);
    const V1 = Number.parseFloat(combV1);
    const T1 = Number.parseFloat(combT1);
    const P2 = Number.parseFloat(combP2);
    const T2 = Number.parseFloat(combT2);
    if (![P1, V1, T1, P2, T2].every(Number.isFinite) || T1 <= 0 || T2 <= 0 || P2 <= 0 || P1 < 0 || V1 < 0) {
      return { error: 'Enter positive temperatures (K) and pressures.' };
    }
    return { V2: (P1 * V1 * T2) / (T1 * P2) };
  }, [combP1, combV1, combT1, combP2, combT2]);

  // Unit conversion
  const convertedVal = useMemo(() => {
    const v = Number.parseFloat(unitVal);
    if (!Number.isFinite(v)) return null;
    return convertUnit(unitCat, v, fromUnit, toUnit);
  }, [unitCat, unitVal, fromUnit, toUnit]);

  // Electron config helper
  const ecElement = ALL_ELEMENTS.find((e) => e.number === ecZ) ?? ALL_ELEMENTS[0];
  const aufbauBoxes = useMemo(() => buildAufbauBoxes(ecZ), [ecZ]);
  const aufbauSummary = aufbauBoxes.map((b) => `${b.label}^${b.electrons}`).join(' ');
  const isAnomalous = [24, 29, 41, 42, 44, 45, 46, 47, 57, 58, 64, 78, 79, 89, 90, 91, 92, 93, 96, 103].includes(ecZ);

  const handleUnitCategoryChange = (cat: UnitCategory) => {
    setUnitCat(cat);
    setFromUnit(UNIT_DEFINITIONS[cat].units[0].id);
    setToUnit(UNIT_DEFINITIONS[cat].units[1]?.id ?? UNIT_DEFINITIONS[cat].units[0].id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {isAr ? 'أدوات الكيمياء العلمية' : 'Chemistry Toolkit'}
          </h2>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          {isAr
            ? '10 أدوات حسابية علمية تعمل بالكامل دون اتصال مع خطوات الحل والوحدات القياسية.'
            : 'Offline scientific calculators powered by exact math and verified IUPAC atomic weights.'}
        </p>
      </div>

      {/* Layout: sidebar tool selector on desktop, scrollable strip on mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5 items-start">
        <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {TOOL_LIST.map(({ id, label, arLabel, Icon, summary }) => {
            const active = activeTool === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id === 'trends') {
                    onOpenTrends();
                  } else {
                    setActiveTool(id);
                  }
                }}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-start shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 text-sky-900 dark:text-sky-100'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400'}`} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold whitespace-nowrap">{isAr ? arLabel : label}</div>
                  <div className="hidden lg:block text-[10px] text-slate-500 dark:text-slate-400 truncate">{summary}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Tool Panel */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5 min-w-0">
          {/* 1. Equation Balancer */}
          {activeTool === 'balancer' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">Chemical Equation Balancer</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Use <code className="font-mono-tabular">-&gt;</code>, <code className="font-mono-tabular">=</code>, or <code className="font-mono-tabular">→</code> between reactants and products. Solved exactly via rational Gaussian elimination.
                </p>
              </div>
              <input
                type="text"
                dir="ltr"
                value={eqInput}
                onChange={(e) => setEqInput(e.target.value)}
                placeholder="e.g. Fe + O2 -> Fe2O3"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
              <div className="flex flex-wrap gap-1.5">
                {EQUATION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    dir="ltr"
                    onClick={() => setEqInput(preset)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-mono-tabular hover:border-sky-400 cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              {eqResult.error ? (
                <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{eqResult.error}</span>
                </div>
              ) : (
                <div className="space-y-4">
                  <div dir="ltr" className="rounded-xl border border-emerald-300/70 dark:border-emerald-700/60 bg-emerald-50/70 dark:bg-emerald-950/25 p-4 text-center">
                    <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 mb-1 flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Balanced Equation</span>
                    </div>
                    <div className="text-lg sm:text-xl font-bold font-mono-tabular text-slate-900 dark:text-slate-50 break-words">
                      <FormulaText formula={eqResult.balanced} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" dir="ltr">
                    {eqResult.elementChecks.map((chk) => (
                      <div key={chk.symbol} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 text-center">
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100">{chk.symbol}</div>
                        <div className="text-[11px] font-mono-tabular text-emerald-700 dark:text-emerald-400">
                          {chk.left} = {chk.right}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Steps</div>
                    {eqResult.steps.map((s, i) => (
                      <div key={i} className="font-mono-tabular text-[11px]">• {s}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. Molar Mass */}
          {activeTool === 'molar-mass' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">Molar Mass Calculator</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Supports nested parentheses and hydrates (e.g. <code className="font-mono-tabular">CuSO4·5H2O</code>).
                </p>
              </div>
              <input
                type="text"
                dir="ltr"
                value={mmFormula}
                onChange={(e) => setMmFormula(e.target.value)}
                placeholder="e.g. Ca(OH)2"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
              <div className="flex flex-wrap gap-1.5">
                {FORMULA_PRESETS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    dir="ltr"
                    onClick={() => setMmFormula(f)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-mono-tabular hover:border-sky-400 cursor-pointer"
                  >
                    <FormulaText formula={f} />
                  </button>
                ))}
              </div>
              {mmResult.error ? (
                <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-xs text-rose-700 dark:text-rose-300">
                  {mmResult.error}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-sky-300/70 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/25 p-4 flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-sky-800 dark:text-sky-300">
                      Molar Mass (<FormulaText formula={mmFormula} />)
                    </span>
                    <span dir="ltr" className="text-2xl font-bold font-mono-tabular text-slate-900 dark:text-slate-50">
                      {mmResult.total.toFixed(4)} <span className="text-sm font-normal text-slate-500">g/mol</span>
                    </span>
                  </div>
                  {mmResult.hasEstimatedMass && (
                    <div className="flex items-start gap-2 text-[11px] text-amber-700 dark:text-amber-400">
                      <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>Includes one or more radioactive elements using longest-lived isotope mass number [A] instead of a standard atomic weight.</span>
                    </div>
                  )}
                  <div className="space-y-2.5">
                    {mmResult.breakdown.map((row) => (
                      <div key={row.symbol} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono-tabular">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {row.symbol} ({row.name}) × {row.count}
                            {row.isBracketedMass ? ' [A]' : ''}
                          </span>
                          <span className="text-slate-600 dark:text-slate-300">
                            {row.subtotal.toFixed(3)} g/mol ({row.percent.toFixed(2)}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-sky-500 rounded-full"
                            style={{ width: `${Math.min(100, row.percent)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. Mole Calculator */}
          {activeTool === 'mole' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">Mole Calculator</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Convert between mass (g), moles (n), particles (N = n·N<sub>A</sub>), and ideal gas molar volume.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Formula</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={moleFormula}
                    onChange={(e) => setMoleFormula(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Input Quantity</span>
                  <select
                    value={moleInputMode}
                    onChange={(e) => setMoleInputMode(e.target.value as 'mass' | 'moles' | 'particles')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="mass">Mass (g)</option>
                    <option value="moles">Moles (mol)</option>
                    <option value="particles">Particles (molecules/atoms)</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Value</span>
                  <input
                    type="number"
                    dir="ltr"
                    value={moleValue}
                    onChange={(e) => setMoleValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                  />
                </label>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Gas volume condition:</span>
                {(['STP', 'SATP'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setGasCond(c)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                      gasCond === c
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {c === 'STP' ? 'STP (22.414 L/mol)' : 'SATP (24.789 L/mol)'}
                  </button>
                ))}
              </div>
              {'error' in moleCalc ? (
                <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
                  {moleCalc.error}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" dir="ltr">
                  {[
                    { label: 'Moles (n)', value: `${fmt(moleCalc.moles)} mol` },
                    { label: 'Mass (m)', value: `${fmt(moleCalc.mass)} g` },
                    { label: 'Particles (N)', value: moleCalc.particles.toExponential(3) },
                    { label: `Ideal Gas (${gasCond})`, value: `${fmt(moleCalc.gasVolumeL)} L` },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</div>
                      <div className="text-base font-bold font-mono-tabular text-slate-900 dark:text-slate-50 mt-1">{item.value}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. Stoichiometry */}
          {activeTool === 'stoichiometry' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">Stoichiometry & Limiting Reactant</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Automatically balances the equation, identifies the limiting reactant, and computes theoretical & percent yield for the first product.
                </p>
              </div>
              <input
                type="text"
                dir="ltr"
                value={stoichEq}
                onChange={(e) => setStoichEq(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-slate-500 font-medium">Reactant 1 Mass (g)</span>
                  <input type="number" dir="ltr" value={stoichMassA} onChange={(e) => setStoichMassA(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular" />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-slate-500 font-medium">Reactant 2 Mass (g)</span>
                  <input type="number" dir="ltr" value={stoichMassB} onChange={(e) => setStoichMassB(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular" />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-slate-500 font-medium">Actual Yield (g, optional)</span>
                  <input type="number" dir="ltr" placeholder="Optional" value={stoichActualYield} onChange={(e) => setStoichActualYield(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular" />
                </label>
              </div>
              {'error' in stoichCalc ? (
                <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
                  {stoichCalc.error}
                </div>
              ) : (
                <div className="space-y-3" dir="ltr">
                  <div className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                    Balanced: <strong className="text-slate-900 dark:text-slate-100"><FormulaText formula={stoichCalc.balanced} /></strong>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl border border-amber-300/60 dark:border-amber-700/50 bg-amber-50/60 dark:bg-amber-950/20 p-3.5">
                      <div className="text-[11px] text-amber-700 dark:text-amber-400">Limiting Reactant</div>
                      <div className="text-lg font-bold font-mono-tabular mt-0.5"><FormulaText formula={stoichCalc.limiting} /></div>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
                      <div className="text-[11px] text-slate-500">Excess Remaining</div>
                      <div className="text-lg font-bold font-mono-tabular mt-0.5">{fmt(stoichCalc.excessRemainingG, 2)} g</div>
                      <div className="text-[10px] text-slate-400"><FormulaText formula={stoichCalc.excess} /></div>
                    </div>
                    <div className="rounded-xl border border-emerald-300/60 dark:border-emerald-700/50 bg-emerald-50/60 dark:bg-emerald-950/20 p-3.5">
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Theoretical Yield</div>
                      <div className="text-lg font-bold font-mono-tabular mt-0.5">{fmt(stoichCalc.prodMassG, 2)} g</div>
                      <div className="text-[10px] text-slate-500">{fmt(stoichCalc.prodMoles, 3)} mol <FormulaText formula={stoichCalc.pMain.formula} /></div>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
                      <div className="text-[11px] text-slate-500">Percent Yield</div>
                      <div className="text-lg font-bold font-mono-tabular mt-0.5">
                        {stoichCalc.pctYield !== null ? `${fmt(stoichCalc.pctYield, 1)}%` : '—'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 5. Concentration & Dilution */}
          {activeTool === 'concentration' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">Concentration & Dilution</h3>
                <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
                  {(['molarity', 'dilution'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setConcTab(tab)}
                      className={`px-3 py-1 rounded-lg font-medium cursor-pointer ${concTab === tab ? 'bg-sky-600 text-white' : ''}`}
                    >
                      {tab === 'molarity' ? 'Molarity (M = n/V)' : 'Dilution (C₁V₁ = C₂V₂)'}
                    </button>
                  ))}
                </div>
              </div>

              {concTab === 'molarity' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="space-y-1 text-xs">
                      <span className="text-slate-500 font-medium">Solute Formula</span>
                      <input type="text" dir="ltr" value={molarFormula} onChange={(e) => setMolarFormula(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular" />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-slate-500 font-medium">Solute Mass (g)</span>
                      <input type="number" dir="ltr" value={soluteGrams} onChange={(e) => setSoluteGrams(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular" />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-slate-500 font-medium">Solution Volume (L)</span>
                      <input type="number" dir="ltr" value={solVolumeL} onChange={(e) => setSolVolumeL(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular" />
                    </label>
                  </div>
                  {'error' in molarityCalc ? (
                    <div className="text-xs text-rose-600 dark:text-rose-400">{molarityCalc.error}</div>
                  ) : (
                    <div className="grid grid-cols-3 gap-3" dir="ltr">
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
                        <div className="text-[11px] text-slate-500">Molar Mass</div>
                        <div className="text-base font-bold font-mono-tabular">{fmt(molarityCalc.mm, 3)} g/mol</div>
                      </div>
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
                        <div className="text-[11px] text-slate-500">Moles Solute</div>
                        <div className="text-base font-bold font-mono-tabular">{fmt(molarityCalc.moles, 4)} mol</div>
                      </div>
                      <div className="rounded-xl border border-sky-300/70 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/25 p-3.5">
                        <div className="text-[11px] text-sky-700 dark:text-sky-300">Molarity (M)</div>
                        <div className="text-lg font-bold font-mono-tabular">{fmt(molarityCalc.molarity, 4)} mol/L</div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-slate-500">Leave exactly one field empty to solve for it.</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" dir="ltr">
                    {[
                      { label: 'C₁ (M)', val: c1, set: setC1 },
                      { label: 'V₁ (mL)', val: v1, set: setV1 },
                      { label: 'C₂ (M)', val: c2, set: setC2 },
                      { label: 'V₂ (mL)', val: v2, set: setV2 },
                    ].map((f) => (
                      <label key={f.label} className="space-y-1 text-xs">
                        <span className="text-slate-500 font-medium">{f.label}</span>
                        <input
                          type="number"
                          placeholder="Solve"
                          value={f.val}
                          onChange={(e) => f.set(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                        />
                      </label>
                    ))}
                  </div>
                  {'error' in dilutionCalc ? (
                    <div className="text-xs text-amber-700 dark:text-amber-400">{dilutionCalc.error}</div>
                  ) : (
                    <div className="rounded-xl border border-emerald-300/70 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/25 p-4 text-center" dir="ltr">
                      <div className="text-xs text-emerald-700 dark:text-emerald-300">Solved {dilutionCalc.solved}</div>
                      <div className="text-2xl font-bold font-mono-tabular mt-0.5">
                        {fmt(dilutionCalc.value, 4)} {dilutionCalc.unit}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 6. Gas Laws */}
          {activeTool === 'gas-laws' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">Gas Laws Calculator</h3>
                <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
                  {(['ideal', 'combined'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setGasTab(tab)}
                      className={`px-3 py-1 rounded-lg font-medium cursor-pointer ${gasTab === tab ? 'bg-sky-600 text-white' : ''}`}
                    >
                      {tab === 'ideal' ? 'Ideal (PV = nRT)' : 'Combined Gas Law'}
                    </button>
                  ))}
                </div>
              </div>
              {gasTab === 'ideal' ? (
                <div className="space-y-4" dir="ltr">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500">Solve for:</span>
                    {(['P', 'V', 'n', 'T'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setIdealSolveFor(v)}
                        className={`px-3 py-1 rounded-lg border font-mono-tabular font-semibold cursor-pointer ${
                          idealSolveFor === v ? 'bg-sky-600 text-white border-sky-600' : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                    <span className="text-[11px] text-slate-400 ms-auto font-mono-tabular">R = 0.082057 L·atm/(mol·K)</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {([
                      { id: 'P', label: 'P (atm)', val: idealP, set: setIdealP },
                      { id: 'V', label: 'V (L)', val: idealV, set: setIdealV },
                      { id: 'n', label: 'n (mol)', val: idealN, set: setIdealN },
                      { id: 'T', label: 'T (K)', val: idealT, set: setIdealT },
                    ] as const).map((f) => (
                      <label key={f.id} className="space-y-1 text-xs">
                        <span className="text-slate-500 font-medium">{f.label}</span>
                        <input
                          type="number"
                          disabled={idealSolveFor === f.id}
                          value={f.val}
                          onChange={(e) => f.set(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular disabled:opacity-45"
                        />
                      </label>
                    ))}
                  </div>
                  {'error' in idealCalc ? (
                    <div className="text-xs text-rose-600 dark:text-rose-400">{idealCalc.error}</div>
                  ) : (
                    <div className="rounded-xl border border-sky-300/70 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/25 p-4 flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-sky-800 dark:text-sky-300">{idealCalc.label} ({idealCalc.formula})</span>
                      <span className="text-2xl font-bold font-mono-tabular">{fmt(idealCalc.value, 4)} {idealCalc.unit}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4" dir="ltr">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {[
                      { label: 'P₁ (atm)', val: combP1, set: setCombP1 },
                      { label: 'V₁ (L)', val: combV1, set: setCombV1 },
                      { label: 'T₁ (K)', val: combT1, set: setCombT1 },
                      { label: 'P₂ (atm)', val: combP2, set: setCombP2 },
                      { label: 'T₂ (K)', val: combT2, set: setCombT2 },
                    ].map((f) => (
                      <label key={f.label} className="space-y-1 text-xs">
                        <span className="text-slate-500 font-medium">{f.label}</span>
                        <input type="number" value={f.val} onChange={(e) => f.set(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular" />
                      </label>
                    ))}
                  </div>
                  {'error' in combinedCalc ? (
                    <div className="text-xs text-rose-600 dark:text-rose-400">{combinedCalc.error}</div>
                  ) : (
                    <div className="rounded-xl border border-sky-300/70 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/25 p-4 flex items-baseline justify-between">
                      <span className="text-xs font-medium text-sky-800 dark:text-sky-300">Final Volume V₂ = P₁V₁T₂ / (T₁P₂)</span>
                      <span className="text-2xl font-bold font-mono-tabular">{fmt(combinedCalc.V2, 4)} L</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 7. Unit Converter */}
          {activeTool === 'units' && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">Scientific Unit Converter</h3>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(UNIT_DEFINITIONS) as UnitCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleUnitCategoryChange(cat)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                      unitCat === cat ? 'bg-sky-600 text-white border-sky-600' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {UNIT_DEFINITIONS[cat].label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_1fr] gap-3 items-end" dir="ltr">
                <label className="space-y-1 text-xs">
                  <span className="text-slate-500 font-medium">Value</span>
                  <input type="number" value={unitVal} onChange={(e) => setUnitVal(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular" />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-slate-500 font-medium">From</span>
                  <select value={fromUnit} onChange={(e) => setFromUnit(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                    {UNIT_DEFINITIONS[unitCat].units.map((u) => (
                      <option key={u.id} value={u.id}>{u.label}</option>
                    ))}
                  </select>
                </label>
                <div className="hidden sm:flex items-center justify-center pb-2.5 text-slate-400">
                  <ArrowRight className="w-4 h-4" />
                </div>
                <label className="space-y-1 text-xs">
                  <span className="text-slate-500 font-medium">To</span>
                  <select value={toUnit} onChange={(e) => setToUnit(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                    {UNIT_DEFINITIONS[unitCat].units.map((u) => (
                      <option key={u.id} value={u.id}>{u.label}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="rounded-xl border border-sky-300/70 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/25 p-4 text-center" dir="ltr">
                <div className="text-2xl font-bold font-mono-tabular">
                  {convertedVal !== null ? fmt(convertedVal, 6) : '—'} <span className="text-sm font-normal text-slate-500">{toUnit}</span>
                </div>
              </div>
            </div>
          )}

          {/* 8. Electron Configuration Helper */}
          {activeTool === 'electron-config' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">Electron Configuration & Orbital Boxes</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Aufbau filling + Hund’s rule diagram compared against measured ground state.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectElement(ecElement)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-sky-400 cursor-pointer"
                >
                  Open {ecElement.symbol} Profile
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3 items-center">
                <select
                  value={ecZ}
                  onChange={(e) => setEcZ(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  {ALL_ELEMENTS.map((e) => (
                    <option key={e.number} value={e.number}>
                      #{e.number} — {e.symbol} ({getElementName(e, lang)})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={118}
                  value={ecZ}
                  onChange={(e) => setEcZ(Math.max(1, Math.min(118, Number(e.target.value) || 1)))}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular text-sm"
                />
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2" dir="ltr">
                <div className="flex flex-wrap justify-between gap-2 text-xs">
                  <span className="text-slate-500">Observed Ground State (NIST/IUPAC):</span>
                  <strong className="font-mono-tabular text-sky-700 dark:text-sky-300">{ecElement.electronConfig}</strong>
                </div>
                <div className="flex flex-wrap justify-between gap-2 text-xs">
                  <span className="text-slate-500">Shells (K–Q):</span>
                  <strong className="font-mono-tabular">{ecElement.shells.join(' · ')}</strong>
                </div>
                <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500">
                  <span>Ideal Aufbau prediction:</span>
                  <span className="font-mono-tabular">{aufbauSummary}</span>
                </div>
              </div>

              {isAnomalous && (
                <div className="rounded-xl border border-amber-300/60 dark:border-amber-700/50 bg-amber-50/60 dark:bg-amber-950/20 p-3 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                  <Zap className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Notable exception:</strong> {ecElement.symbol} deviates from the ideal Madelung/Aufbau box diagram below due to subshell exchange/stabilization and relativistic effects. Refer to the observed ground-state configuration above.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-3" dir="ltr">
                {aufbauBoxes.map((sub) => (
                  <div key={sub.label} className="space-y-1">
                    <div className="text-[10px] font-mono-tabular font-semibold text-slate-500 text-center">
                      {sub.label}<sup>{sub.electrons}</sup>
                    </div>
                    <div className="flex gap-0.5">
                      {sub.boxes.map((occ, idx) => (
                        <div
                          key={idx}
                          className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 flex items-center justify-center text-xs font-mono-tabular font-bold"
                          title={occ === 2 ? 'Paired electrons (↑↓)' : occ === 1 ? 'Unpaired electron (↑)' : 'Empty orbital'}
                        >
                          {occ === 2 ? (
                            <span className="text-sky-700 dark:text-sky-300">↑↓</span>
                          ) : occ === 1 ? (
                            <span className="text-amber-600 dark:text-amber-400">↑</span>
                          ) : (
                            <span className="opacity-20">·</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. Oxidation Numbers */}
          {activeTool === 'oxidation' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">Oxidation Number Calculator</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Enter a compound or polyatomic ion formula and its net charge (e.g. <code className="font-mono-tabular">SO4</code> with charge <code className="font-mono-tabular">-2</code>).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3">
                <input
                  type="text"
                  dir="ltr"
                  value={oxFormula}
                  onChange={(e) => setOxFormula(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular text-sm"
                />
                <input
                  type="number"
                  dir="ltr"
                  value={oxCharge}
                  onChange={(e) => setOxCharge(e.target.value)}
                  placeholder="Net charge"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-1.5" dir="ltr">
                {OX_PRESETS.map((pr) => (
                  <button
                    key={`${pr.formula}-${pr.charge}`}
                    type="button"
                    onClick={() => {
                      setOxFormula(pr.formula);
                      setOxCharge(String(pr.charge));
                    }}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-mono-tabular hover:border-sky-400 cursor-pointer"
                  >
                    <FormulaText formula={pr.formula} />
                    {pr.charge !== 0 && <sup>{pr.charge > 0 ? `+${pr.charge}` : pr.charge}</sup>}
                  </button>
                ))}
              </div>
              {oxResult.error ? (
                <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
                  {oxResult.error}
                </div>
              ) : (
                <div className="space-y-3" dir="ltr">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {oxResult.assignments.map((a) => (
                      <div key={a.symbol} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5">
                        <div className="flex items-baseline justify-between">
                          <span className="font-bold text-slate-900 dark:text-slate-50">{a.symbol}<sub>{a.count > 1 ? a.count : ''}</sub></span>
                          <span className={`text-xl font-bold font-mono-tabular ${a.oxidationState >= 0 ? 'text-sky-600 dark:text-sky-400' : 'text-amber-600 dark:text-amber-400'}`}>
                            {a.oxidationState > 0 ? `+${a.oxidationState}` : a.oxidationState}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-1">{a.note}</div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Rule Steps</div>
                    {oxResult.steps.map((s, i) => (
                      <div key={i} className="font-mono-tabular text-[11px]">• {s}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
