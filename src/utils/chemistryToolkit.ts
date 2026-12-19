import { ALL_ELEMENTS } from '../data/elements';
import { parseAtomicMassValue } from './chemistry';

const ELEMENT_BY_SYMBOL = new Map(ALL_ELEMENTS.map((e) => [e.symbol, e]));

export const AVOGADRO = 6.02214076e23;
export const GAS_CONSTANT_R_L_ATM = 0.082057366; // L·atm/(mol·K)
export const GAS_CONSTANT_R_J = 8.314462618; // J/(mol·K)

export interface FormulaParseResult {
  counts: Record<string, number>;
  steps: string[];
  error?: string;
}

/**
 * Normalizes hydrate dots and parses nested chemical formulas (e.g. Ca(OH)2, Al2(SO4)3, CuSO4·5H2O).
 */
export function parseChemicalFormula(raw: string): FormulaParseResult {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return { counts: {}, steps: [], error: 'Enter a chemical formula.' };

  // Split hydrate segments on · or . or •
  const segments = cleaned.split(/[·.•*]/).filter(Boolean);
  const totalCounts: Record<string, number> = {};
  const steps: string[] = [];

  for (const seg of segments) {
    const leadMatch = seg.match(/^(\d+)(.+)$/);
    const segMult = leadMatch ? parseInt(leadMatch[1], 10) : 1;
    const body = leadMatch ? leadMatch[2] : seg;

    if (!Number.isFinite(segMult) || segMult <= 0) {
      return { counts: {}, steps: [], error: `Invalid leading multiplier in "${seg}".` };
    }

    const stack: Array<Record<string, number>> = [{}];
    let i = 0;

    while (i < body.length) {
      const ch = body[i];
      if (ch === '(' || ch === '[') {
        stack.push({});
        i++;
      } else if (ch === ')' || ch === ']') {
        if (stack.length < 2) {
          return { counts: {}, steps: [], error: 'Unmatched closing parenthesis or bracket.' };
        }
        i++;
        let numStr = '';
        while (i < body.length && /\d/.test(body[i])) {
          numStr += body[i++];
        }
        const mult = numStr ? parseInt(numStr, 10) : 1;
        const group = stack.pop()!;
        const top = stack[stack.length - 1];
        for (const [sym, cnt] of Object.entries(group)) {
          top[sym] = (top[sym] ?? 0) + cnt * mult;
        }
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        while (i < body.length && /[a-z]/.test(body[i])) {
          sym += body[i++];
        }
        if (!ELEMENT_BY_SYMBOL.has(sym)) {
          return { counts: {}, steps: [], error: `Unknown element symbol "${sym}".` };
        }
        let numStr = '';
        while (i < body.length && /\d/.test(body[i])) {
          numStr += body[i++];
        }
        const cnt = numStr ? parseInt(numStr, 10) : 1;
        const top = stack[stack.length - 1];
        top[sym] = (top[sym] ?? 0) + cnt;
      } else {
        return { counts: {}, steps: [], error: `Unexpected character "${ch}" in formula "${seg}".` };
      }
    }

    if (stack.length !== 1) {
      return { counts: {}, steps: [], error: 'Unclosed parenthesis or bracket in formula.' };
    }

    for (const [sym, cnt] of Object.entries(stack[0])) {
      totalCounts[sym] = (totalCounts[sym] ?? 0) + cnt * segMult;
    }
    if (segments.length > 1) {
      steps.push(`Segment ${segMult > 1 ? `${segMult} × ` : ''}${body} parsed.`);
    }
  }

  return { counts: totalCounts, steps };
}

export interface MolarMassBreakdown {
  symbol: string;
  name: string;
  count: number;
  atomicWeight: number;
  subtotal: number;
  percent: number;
  isBracketedMass: boolean;
}

export interface MolarMassResult {
  total: number;
  breakdown: MolarMassBreakdown[];
  hasEstimatedMass: boolean;
  steps: string[];
  error?: string;
}

export function calculateMolarMass(formula: string): MolarMassResult {
  const parsed = parseChemicalFormula(formula);
  if (parsed.error) {
    return { total: 0, breakdown: [], hasEstimatedMass: false, steps: [], error: parsed.error };
  }

  const rows: MolarMassBreakdown[] = [];
  let total = 0;
  let hasEstimatedMass = false;

  for (const [sym, count] of Object.entries(parsed.counts)) {
    const el = ELEMENT_BY_SYMBOL.get(sym)!;
    const massInfo = parseAtomicMassValue(el.atomicMass);
    if (massInfo.value === null) {
      return {
        total: 0,
        breakdown: [],
        hasEstimatedMass: false,
        steps: [],
        error: `No atomic mass available for ${sym}.`,
      };
    }
    if (massInfo.isBracketed) hasEstimatedMass = true;
    const subtotal = massInfo.value * count;
    total += subtotal;
    rows.push({
      symbol: sym,
      name: el.enName,
      count,
      atomicWeight: massInfo.value,
      subtotal,
      percent: 0,
      isBracketedMass: massInfo.isBracketed,
    });
  }

  const breakdown = rows.map((r) => ({
    ...r,
    percent: total > 0 ? (r.subtotal / total) * 100 : 0,
  }));

  const steps = [
    ...parsed.steps,
    ...breakdown.map(
      (b) =>
        `${b.symbol}: ${b.count} × ${b.atomicWeight.toFixed(3)} g/mol${b.isBracketedMass ? ' [A]' : ''} = ${b.subtotal.toFixed(3)} g/mol (${b.percent.toFixed(2)}%)`,
    ),
    `Total M = ${total.toFixed(3)} g/mol`,
  ];

  return { total, breakdown, hasEstimatedMass, steps };
}

// --- Exact Rational Arithmetic for Chemical Equation Balancer ---
function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

function lcm(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  const res = (a / gcd(a, b)) * b;
  return res < 0n ? -res : res;
}

interface Rat {
  n: bigint;
  d: bigint;
}

function ratNorm(n: bigint, d = 1n): Rat {
  if (d === 0n) throw new Error('Division by zero');
  if (n === 0n) return { n: 0n, d: 1n };
  const sign = d < 0n ? -1n : 1n;
  const g = gcd(n, d);
  return { n: (n * sign) / g, d: (d * sign) / g };
}

const ratSub = (a: Rat, b: Rat): Rat => ratNorm(a.n * b.d - b.n * a.d, a.d * b.d);
const ratMul = (a: Rat, b: Rat): Rat => ratNorm(a.n * b.n, a.d * b.d);
const ratDiv = (a: Rat, b: Rat): Rat => ratNorm(a.n * b.d, a.d * b.n);

export interface BalancedEquationResult {
  balanced: string;
  reactants: Array<{ formula: string; coeff: number }>;
  products: Array<{ formula: string; coeff: number }>;
  elementChecks: Array<{ symbol: string; left: number; right: number }>;
  steps: string[];
  error?: string;
}

export function balanceChemicalEquation(rawEquation: string): BalancedEquationResult {
  const empty: BalancedEquationResult = {
    balanced: '',
    reactants: [],
    products: [],
    elementChecks: [],
    steps: [],
  };

  const normalized = rawEquation.trim().replace(/→|⟶|==>|=>|=/g, '->');
  const sides = normalized.split('->');
  if (sides.length !== 2) {
    return { ...empty, error: 'Use "->" (or "=") to separate reactants and products, e.g. Fe + O2 -> Fe2O3.' };
  }

  const leftFormulas = sides[0]
    .split('+')
    .map((s) => s.trim().replace(/^\d+\s*/, ''))
    .filter(Boolean);
  const rightFormulas = sides[1]
    .split('+')
    .map((s) => s.trim().replace(/^\d+\s*/, ''))
    .filter(Boolean);

  if (leftFormulas.length === 0 || rightFormulas.length === 0) {
    return { ...empty, error: 'Both reactants and products must contain at least one chemical formula.' };
  }

  const species = [...leftFormulas, ...rightFormulas];
  const parsedSpecies = species.map((f) => parseChemicalFormula(f));
  const bad = parsedSpecies.find((p) => p.error);
  if (bad?.error) {
    return { ...empty, error: bad.error };
  }

  const elementSet = new Set<string>();
  for (const p of parsedSpecies) {
    for (const sym of Object.keys(p.counts)) elementSet.add(sym);
  }
  const elements = Array.from(elementSet).sort();
  const numCols = species.length;
  const numRows = elements.length;

  // Build matrix A where reactants are +, products are -
  const mat: Rat[][] = elements.map((sym) =>
    species.map((_, col) => {
      const cnt = parsedSpecies[col].counts[sym] ?? 0;
      const signed = col < leftFormulas.length ? cnt : -cnt;
      return ratNorm(BigInt(signed));
    }),
  );

  // Reduced Row Echelon Form (RREF)
  let pivotRow = 0;
  const pivotCols: number[] = [];
  for (let col = 0; col < numCols && pivotRow < numRows; col++) {
    let sel = pivotRow;
    while (sel < numRows && mat[sel][col].n === 0n) sel++;
    if (sel === numRows) continue;

    [mat[pivotRow], mat[sel]] = [mat[sel], mat[pivotRow]];
    const pv = mat[pivotRow][col];
    for (let j = col; j < numCols; j++) {
      mat[pivotRow][j] = ratDiv(mat[pivotRow][j], pv);
    }
    for (let r = 0; r < numRows; r++) {
      if (r === pivotRow || mat[r][col].n === 0n) continue;
      const factor = mat[r][col];
      for (let j = col; j < numCols; j++) {
        mat[r][j] = ratSub(mat[r][j], ratMul(factor, mat[pivotRow][j]));
      }
    }
    pivotCols.push(col);
    pivotRow++;
  }

  const freeCols: number[] = [];
  for (let c = 0; c < numCols; c++) {
    if (!pivotCols.includes(c)) freeCols.push(c);
  }

  if (freeCols.length === 0) {
    return { ...empty, error: 'Equation cannot be balanced with positive integer coefficients.' };
  }

  // Set free variables to 1 (works cleanly for standard unique reactions)
  const sol: Rat[] = Array.from({ length: numCols }, () => ratNorm(0n));
  for (const fc of freeCols) {
    sol[fc] = ratNorm(1n);
  }
  for (let r = pivotCols.length - 1; r >= 0; r--) {
    const pc = pivotCols[r];
    let sum = ratNorm(0n);
    for (let j = pc + 1; j < numCols; j++) {
      sum = ratSub(sum, ratMul(mat[r][j], sol[j]));
    }
    sol[pc] = sum;
  }

  // Convert rational vector to smallest positive integers
  let commonDen = 1n;
  for (const x of sol) commonDen = lcm(commonDen, x.d);
  let intCoeffs = sol.map((x) => (x.n * commonDen) / x.d);

  if (intCoeffs.every((c) => c < 0n)) {
    intCoeffs = intCoeffs.map((c) => -c);
  }
  if (intCoeffs.some((c) => c <= 0n)) {
    return {
      ...empty,
      error: 'No strictly positive integer solution found. Check chemical formulas on both sides.',
    };
  }

  let gAll = intCoeffs[0];
  for (const c of intCoeffs.slice(1)) gAll = gcd(gAll, c);
  const coeffs = intCoeffs.map((c) => Number(c / gAll));

  const reactants = leftFormulas.map((formula, idx) => ({ formula, coeff: coeffs[idx] }));
  const products = rightFormulas.map((formula, idx) => ({
    formula,
    coeff: coeffs[leftFormulas.length + idx],
  }));

  const formatSide = (items: Array<{ formula: string; coeff: number }>) =>
    items.map((it) => (it.coeff === 1 ? it.formula : `${it.coeff}${it.formula}`)).join(' + ');

  const balanced = `${formatSide(reactants)} → ${formatSide(products)}`;

  const elementChecks = elements.map((sym) => {
    const left = reactants.reduce(
      (acc, r, idx) => acc + r.coeff * (parsedSpecies[idx].counts[sym] ?? 0),
      0,
    );
    const right = products.reduce(
      (acc, p, idx) => acc + p.coeff * (parsedSpecies[leftFormulas.length + idx].counts[sym] ?? 0),
      0,
    );
    return { symbol: sym, left, right };
  });

  const steps = [
    `Identified ${elements.length} unique element(s): ${elements.join(', ')}.`,
    `Solved atom-conservation linear system using exact rational Gaussian elimination.`,
    `Reduced coefficients by GCD to smallest positive integers.`,
    ...elementChecks.map((c) => `Balance check ${c.symbol}: ${c.left} left = ${c.right} right`),
  ];

  return { balanced, reactants, products, elementChecks, steps };
}

// --- Oxidation Number Calculator (common neutral compounds & polyatomic ions) ---
export interface OxidationResult {
  formula: string;
  charge: number;
  assignments: Array<{ symbol: string; count: number; oxidationState: number; note: string }>;
  steps: string[];
  error?: string;
}

export function calculateOxidationStates(rawFormula: string, netCharge = 0): OxidationResult {
  const parsed = parseChemicalFormula(rawFormula);
  if (parsed.error) {
    return { formula: rawFormula, charge: netCharge, assignments: [], steps: [], error: parsed.error };
  }

  const counts = parsed.counts;
  const symbols = Object.keys(counts);
  const assigned: Record<string, { val: number; note: string }> = {};
  const steps: string[] = [];

  if (symbols.length === 1) {
    const s = symbols[0];
    const ox = netCharge / counts[s];
    if (!Number.isInteger(ox)) {
      return { formula: rawFormula, charge: netCharge, assignments: [], steps: [], error: 'Fractional oxidation state for single element.' };
    }
    return {
      formula: rawFormula,
      charge: netCharge,
      assignments: [{ symbol: s, count: counts[s], oxidationState: ox, note: netCharge === 0 ? 'Free elemental form' : 'Monatomic/homonuclear ion' }],
      steps: [`Single element ${s}: total charge ${netCharge} ÷ ${counts[s]} = ${ox >= 0 ? `+${ox}` : ox}`],
    };
  }

  const GROUP_1 = new Set(['Li', 'Na', 'K', 'Rb', 'Cs', 'Fr']);
  const GROUP_2 = new Set(['Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Ra']);
  const HALOGENS = new Set(['Cl', 'Br', 'I']);

  // Standard priority rules
  if (counts.F) {
    assigned.F = { val: -1, note: 'Fluorine is always −1 in compounds' };
    steps.push('Rule: F = −1 (most electronegative element).');
  }
  for (const s of symbols) {
    if (GROUP_1.has(s)) {
      assigned[s] = { val: 1, note: 'Alkali metal (Group 1) = +1' };
      steps.push(`Rule: ${s} = +1 (Group 1 metal).`);
    } else if (GROUP_2.has(s)) {
      assigned[s] = { val: 2, note: 'Alkaline earth metal (Group 2) = +2' };
      steps.push(`Rule: ${s} = +2 (Group 2 metal).`);
    } else if (s === 'Al') {
      assigned[s] = { val: 3, note: 'Aluminum = +3' };
      steps.push('Rule: Al = +3.');
    }
  }

  const isMetalHydride =
    Boolean(counts.H) &&
    symbols.length === 2 &&
    symbols.some((s) => GROUP_1.has(s) || GROUP_2.has(s) || s === 'Al');

  if (counts.H) {
    if (isMetalHydride) {
      assigned.H = { val: -1, note: 'Metal hydride: H = −1' };
      steps.push('Rule: H = −1 in binary metal hydride.');
    } else {
      assigned.H = { val: 1, note: 'Hydrogen with nonmetals = +1' };
      steps.push('Rule: H = +1 with nonmetals.');
    }
  }

  // Peroxide heuristic: e.g. H2O2, Na2O2
  const isPeroxide =
    Boolean(counts.O) &&
    counts.O === 2 &&
    symbols.length === 2 &&
    ((counts.H === 2) || symbols.some((s) => GROUP_1.has(s) && counts[s] === 2));

  if (counts.O) {
    if (counts.F && symbols.length === 2) {
      // Solve O from F (e.g. OF2 -> O = +2)
    } else if (isPeroxide) {
      assigned.O = { val: -1, note: 'Peroxide (O₂²⁻): O = −1' };
      steps.push('Rule: O = −1 (peroxide exception).');
    } else {
      assigned.O = { val: -2, note: 'Oxygen = −2 (standard rule)' };
      steps.push('Rule: O = −2.');
    }
  }

  // If 1 unknown left, solve directly before halogen default
  let unknowns = symbols.filter((s) => !assigned[s]);
  if (unknowns.length > 1) {
    for (const s of unknowns) {
      if (HALOGENS.has(s)) {
        assigned[s] = { val: -1, note: 'Halogen = −1 (when not bound to O/F)' };
        steps.push(`Rule: ${s} = −1.`);
      }
    }
    unknowns = symbols.filter((s) => !assigned[s]);
  }

  if (unknowns.length === 1) {
    const target = unknowns[0];
    const knownSum = symbols.reduce(
      (acc, s) => (assigned[s] ? acc + assigned[s].val * counts[s] : acc),
      0,
    );
    const ox = (netCharge - knownSum) / counts[target];
    const rounded = Math.round(ox * 100) / 100;
    assigned[target] = { val: rounded, note: 'Solved by charge balance' };
    steps.push(
      `Balance: ${knownSum} + (${counts[target]} × ${target}) = ${netCharge} → ${target} = ${rounded >= 0 ? `+${rounded}` : rounded}`,
    );
  } else if (unknowns.length > 1) {
    return {
      formula: rawFormula,
      charge: netCharge,
      assignments: [],
      steps,
      error: `Multiple ambiguous elements (${unknowns.join(', ')}) cannot be uniquely resolved by standard rules alone.`,
    };
  }

  return {
    formula: rawFormula,
    charge: netCharge,
    assignments: symbols.map((sym) => ({
      symbol: sym,
      count: counts[sym],
      oxidationState: assigned[sym].val,
      note: assigned[sym].note,
    })),
    steps,
  };
}

// --- Unit Conversions ---
export type UnitCategory = 'temperature' | 'pressure' | 'energy' | 'volume' | 'mass';

export const UNIT_DEFINITIONS: Record<
  UnitCategory,
  { label: string; units: Array<{ id: string; label: string; toBase: (v: number) => number; fromBase: (v: number) => number }> }
> = {
  temperature: {
    label: 'Temperature',
    units: [
      { id: 'K', label: 'Kelvin (K)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'C', label: 'Celsius (°C)', toBase: (v) => v + 273.15, fromBase: (v) => v - 273.15 },
      { id: 'F', label: 'Fahrenheit (°F)', toBase: (v) => ((v - 32) * 5) / 9 + 273.15, fromBase: (v) => ((v - 273.15) * 9) / 5 + 32 },
    ],
  },
  pressure: {
    label: 'Pressure',
    units: [
      { id: 'atm', label: 'Atmosphere (atm)', toBase: (v) => v * 101.325, fromBase: (v) => v / 101.325 },
      { id: 'kPa', label: 'Kilopascal (kPa)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'bar', label: 'Bar', toBase: (v) => v * 100, fromBase: (v) => v / 100 },
      { id: 'mmHg', label: 'mmHg / Torr', toBase: (v) => (v * 101.325) / 760, fromBase: (v) => (v * 760) / 101.325 },
      { id: 'psi', label: 'psi', toBase: (v) => v * 6.894757, fromBase: (v) => v / 6.894757 },
    ],
  },
  energy: {
    label: 'Energy (molar / atomic)',
    units: [
      { id: 'kJ/mol', label: 'kJ/mol', toBase: (v) => v, fromBase: (v) => v },
      { id: 'J/mol', label: 'J/mol', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { id: 'kcal/mol', label: 'kcal/mol', toBase: (v) => v * 4.184, fromBase: (v) => v / 4.184 },
      { id: 'eV', label: 'eV / atom', toBase: (v) => v * 96.48533212, fromBase: (v) => v / 96.48533212 },
    ],
  },
  volume: {
    label: 'Volume',
    units: [
      { id: 'L', label: 'Liters (L)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'mL', label: 'Milliliters (mL / cm³)', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { id: 'm3', label: 'Cubic meters (m³)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
    ],
  },
  mass: {
    label: 'Mass',
    units: [
      { id: 'g', label: 'Grams (g)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'mg', label: 'Milligrams (mg)', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { id: 'kg', label: 'Kilograms (kg)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
    ],
  },
};

export function convertUnit(category: UnitCategory, value: number, fromId: string, toId: string): number {
  const def = UNIT_DEFINITIONS[category];
  const from = def.units.find((u) => u.id === fromId) ?? def.units[0];
  const to = def.units.find((u) => u.id === toId) ?? def.units[0];
  return to.fromBase(from.toBase(value));
}

// --- Aufbau Electron Configuration Helper ---
const AUFBAU_SUBSHELLS: Array<{ n: number; l: 's' | 'p' | 'd' | 'f'; cap: number }> = [
  { n: 1, l: 's', cap: 2 },
  { n: 2, l: 's', cap: 2 }, { n: 2, l: 'p', cap: 6 },
  { n: 3, l: 's', cap: 2 }, { n: 3, l: 'p', cap: 6 },
  { n: 4, l: 's', cap: 2 }, { n: 3, l: 'd', cap: 10 }, { n: 4, l: 'p', cap: 6 },
  { n: 5, l: 's', cap: 2 }, { n: 4, l: 'd', cap: 10 }, { n: 5, l: 'p', cap: 6 },
  { n: 6, l: 's', cap: 2 }, { n: 4, l: 'f', cap: 14 }, { n: 5, l: 'd', cap: 10 }, { n: 6, l: 'p', cap: 6 },
  { n: 7, l: 's', cap: 2 }, { n: 5, l: 'f', cap: 14 }, { n: 6, l: 'd', cap: 10 }, { n: 7, l: 'p', cap: 6 },
];

export interface AufbauOrbitalBox {
  label: string;
  subshell: 's' | 'p' | 'd' | 'f';
  electrons: number;
  maxElectrons: number;
  boxes: Array<0 | 1 | 2>; // Hund's rule occupancy per orbital box
}

export function buildAufbauBoxes(z: number): AufbauOrbitalBox[] {
  let rem = Math.max(0, Math.min(118, Math.floor(z)));
  const result: AufbauOrbitalBox[] = [];
  for (const sub of AUFBAU_SUBSHELLS) {
    if (rem <= 0) break;
    const fill = Math.min(rem, sub.cap);
    const numBoxes = sub.cap / 2;
    const boxes: Array<0 | 1 | 2> = Array.from({ length: numBoxes }, () => 0);
    // Hund's rule: singly occupy all degenerate orbitals before pairing
    let eLeft = fill;
    for (let i = 0; i < numBoxes && eLeft > 0; i++) {
      boxes[i] = 1;
      eLeft--;
    }
    for (let i = 0; i < numBoxes && eLeft > 0; i++) {
      boxes[i] = 2;
      eLeft--;
    }
    result.push({
      label: `${sub.n}${sub.l}`,
      subshell: sub.l,
      electrons: fill,
      maxElectrons: sub.cap,
      boxes,
    });
    rem -= fill;
  }
  return result;
}
