import { ElementData } from '../types/element';
import { getScientificMeta, DataStatus, NaturalOccurrence } from '../data/scientificData';

export const SHELL_LABELS = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'] as const;

export interface SubshellToken {
  raw: string;
  shell: number;
  subshell: 's' | 'p' | 'd' | 'f';
  electrons: number;
  isCoreRef?: boolean;
}

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

function fromSuperscript(s: string): number {
  const digits = s
    .split('')
    .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
    .join('');
  const num = parseInt(digits, 10);
  return Number.isFinite(num) ? num : 0;
}

export function getShellCapacity(n: number): number {
  return 2 * n * n;
}

export function tokenizeElectronConfig(config: string): SubshellToken[] {
  const tokens: SubshellToken[] = [];
  const parts = config.trim().split(/\s+/);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('[') && part.endsWith(']')) {
      tokens.push({
        raw: part,
        shell: 0,
        subshell: 's',
        electrons: 0,
        isCoreRef: true,
      });
      continue;
    }
    const match = part.match(/^([1-7])([spdf])([⁰¹²³⁴⁵⁶⁷⁸⁹\d]+)$/);
    if (match) {
      tokens.push({
        raw: part,
        shell: parseInt(match[1], 10),
        subshell: match[2] as 's' | 'p' | 'd' | 'f',
        electrons: fromSuperscript(match[3]),
      });
    } else {
      tokens.push({
        raw: part,
        shell: 0,
        subshell: 's',
        electrons: 0,
        isCoreRef: true,
      });
    }
  }
  return tokens;
}

export function getValenceElectronCount(el: ElementData): number {
  if (el.shells.length === 0) return 0;
  return el.shells[el.shells.length - 1];
}

export function parseAtomicMassValue(atomicMass: string): {
  value: number | null;
  isBracketed: boolean;
} {
  const trimmed = atomicMass.trim();
  const isBracketed = /^[\[(].*[\])]$/.test(trimmed);
  const match = trimmed.match(/(\d+(?:\.\d+)?)/);
  if (!match) return { value: null, isBracketed };
  const val = parseFloat(match[1]);
  return { value: Number.isFinite(val) ? val : null, isBracketed };
}

export function parseFirstNumeric(raw: string): number | null {
  if (!raw || raw === '—' || raw === '-' || raw.toLowerCase().includes('n/a')) {
    return null;
  }
  const match = raw.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const val = parseFloat(match[0]);
  return Number.isFinite(val) ? val : null;
}

export function parseDensityGcm3(raw: string): {
  value: number | null;
  status: DataStatus;
} {
  if (!raw || raw === '—' || raw === '-') {
    return { value: null, status: 'unavailable' };
  }
  const lower = raw.toLowerCase();
  const status: DataStatus = lower.includes('predict')
    ? 'predicted'
    : lower.includes('est')
      ? 'estimated'
      : 'empirical';
  const match = raw.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  if (!match) return { value: null, status: 'unavailable' };
  let val = parseFloat(match[0]);
  if (!Number.isFinite(val)) return { value: null, status: 'unavailable' };
  // Normalize g/L to g/cm³ (1 g/L = 0.001 g/cm³) so comparisons share identical units
  if (lower.includes('g/l') && !lower.includes('g/cm')) {
    val = val / 1000;
  }
  return { value: val, status };
}

export function parseKelvinTemperature(raw: string): {
  value: number | null;
  status: DataStatus;
} {
  if (!raw || raw === '—' || raw === '-') {
    return { value: null, status: 'unavailable' };
  }
  const lower = raw.toLowerCase();
  const status: DataStatus = lower.includes('predict')
    ? 'predicted'
    : lower.includes('est')
      ? 'estimated'
      : 'empirical';
  const kMatch = raw.replace(/,/g, '').match(/(-?\d+(?:\.\d+)?)\s*K\b/i);
  if (kMatch) {
    const val = parseFloat(kMatch[1]);
    return { value: Number.isFinite(val) ? val : null, status };
  }
  const fallback = parseFirstNumeric(raw);
  return { value: fallback, status: fallback !== null ? status : 'unavailable' };
}

export function parseElectronegativity(raw: string): {
  value: number | null;
  status: DataStatus;
} {
  if (!raw || raw === '—' || raw === '-') {
    return { value: null, status: 'unavailable' };
  }
  const val = parseFirstNumeric(raw);
  return { value: val, status: val !== null ? 'empirical' : 'unavailable' };
}

export function parseDiscoveryYear(raw: string): number | null {
  const lower = raw.toLowerCase();
  if (lower.includes('ancient') || lower.includes('antiquity') || lower.includes('prehistoric')) {
    return -1000;
  }
  const match = raw.match(/(\d{3,4})/);
  if (!match) return null;
  const year = parseInt(match[1], 10);
  if (lower.includes('bc') || lower.includes('bce')) return -year;
  return year;
}

/**
 * Educational qualitative index (0–100) illustrating periodic metallic character trend.
 * Computed from inverse electronegativity and period/group position; NOT a physical SI constant.
 */
export function getMetallicCharacterIndex(el: ElementData): number | null {
  const en = parseElectronegativity(el.electronegativity).value;
  if (en !== null) {
    const scaled = ((4.0 - en) / (4.0 - 0.7)) * 100;
    return Math.round(Math.max(0, Math.min(100, scaled)));
  }
  if (el.category === 'noble-gas') return 2;
  if (
    el.category === 'alkali-metal' ||
    el.category === 'alkaline-earth' ||
    el.category === 'transition-metal' ||
    el.category === 'lanthanide' ||
    el.category === 'actinide' ||
    el.category === 'post-transition'
  ) {
    return null; // Avoid inventing exact numbers for superheavy elements without EN
  }
  return null;
}

/**
 * Educational qualitative reactivity score (0–100) grouped by chemical behavior:
 * Metals react by losing electrons (lower IE₁ = higher metal reactivity),
 * Nonmetals react by gaining electrons (higher EN/EA = higher nonmetal reactivity),
 * Noble gases remain very low. Not a single universal thermodynamic constant.
 */
export function getReactivityTrendScore(el: ElementData): {
  score: number | null;
  mechanism: 'electron-loss' | 'electron-gain' | 'inert' | 'unknown';
} {
  const meta = getScientificMeta(el.number);
  if (el.category === 'noble-gas') {
    return { score: el.number === 118 ? null : el.number >= 54 ? 14 : el.number >= 36 ? 8 : 2, mechanism: 'inert' };
  }
  if (
    el.category === 'alkali-metal' ||
    el.category === 'alkaline-earth' ||
    el.category === 'transition-metal' ||
    el.category === 'post-transition' ||
    el.category === 'lanthanide' ||
    el.category === 'actinide'
  ) {
    if (meta.firstIonizationKjMol === null) return { score: null, mechanism: 'electron-loss' };
    // Lower IE1 => more readily oxidized (e.g. Cs 376 kJ/mol ≈ 98, Au 890 kJ/mol ≈ 20)
    const norm = ((1050 - meta.firstIonizationKjMol) / (1050 - 370)) * 100;
    return { score: Math.round(Math.max(8, Math.min(100, norm))), mechanism: 'electron-loss' };
  }
  // Reactive nonmetals and metalloids: higher electronegativity => stronger electron-gain reactivity
  const en = parseElectronegativity(el.electronegativity).value;
  if (en === null) return { score: null, mechanism: 'unknown' };
  const norm = ((en - 1.8) / (3.98 - 1.8)) * 90 + 10;
  return { score: Math.round(Math.max(10, Math.min(100, norm))), mechanism: 'electron-gain' };
}

export interface AdvancedFilterState {
  block: 'all' | 's' | 'p' | 'd' | 'f';
  occurrence: 'all' | NaturalOccurrence;
  radioactiveOnly: boolean;
  favoritesOnly: boolean;
  collectionId: string | 'all';
  massMin: string;
  massMax: string;
  enMin: string;
  enMax: string;
  radiusMin: string;
  radiusMax: string;
  ieMin: string;
  ieMax: string;
  group: string;
  period: string;
}

export const EMPTY_ADVANCED_FILTERS: AdvancedFilterState = {
  block: 'all',
  occurrence: 'all',
  radioactiveOnly: false,
  favoritesOnly: false,
  collectionId: 'all',
  massMin: '',
  massMax: '',
  enMin: '',
  enMax: '',
  radiusMin: '',
  radiusMax: '',
  ieMin: '',
  ieMax: '',
  group: 'all',
  period: 'all',
};

export function countActiveAdvancedFilters(f: AdvancedFilterState): number {
  let count = 0;
  if (f.block !== 'all') count++;
  if (f.occurrence !== 'all') count++;
  if (f.radioactiveOnly) count++;
  if (f.favoritesOnly) count++;
  if (f.collectionId !== 'all') count++;
  if (f.massMin || f.massMax) count++;
  if (f.enMin || f.enMax) count++;
  if (f.radiusMin || f.radiusMax) count++;
  if (f.ieMin || f.ieMax) count++;
  if (f.group !== 'all') count++;
  if (f.period !== 'all') count++;
  return count;
}

export interface ParsedSearchQuery {
  text: string;
  conditions: Array<{
    field: 'mass' | 'radius' | 'en' | 'ie' | 'ea' | 'z' | 'group' | 'period' | 'block' | 'occurrence' | 'radioactive';
    op: '=' | '<' | '<=' | '>' | '>=';
    value: string;
  }>;
}

/**
 * Parses compact property queries such as `mass<20`, `en>=2.5`, `radius>150`, `ie>1000`, `group:17`, `block:f`.
 */
export function parseSearchQuery(raw: string): ParsedSearchQuery {
  const conditions: ParsedSearchQuery['conditions'] = [];
  const tokenRegex = /\b(mass|radius|en|ie|ea|z|group|period|block|occurrence|radioactive)\s*(<=|>=|<|>|=|:)\s*([^\s]+)/gi;
  const remaining = raw.replace(tokenRegex, (_match, field, op, val) => {
    conditions.push({
      field: String(field).toLowerCase() as ParsedSearchQuery['conditions'][number]['field'],
      op: (op === ':' ? '=' : op) as ParsedSearchQuery['conditions'][number]['op'],
      value: String(val).toLowerCase(),
    });
    return ' ';
  });
  return {
    text: remaining.replace(/\s+/g, ' ').trim().toLowerCase(),
    conditions,
  };
}

function compareNumber(actual: number | null, op: '=' | '<' | '<=' | '>' | '>=', targetStr: string): boolean {
  if (actual === null) return false;
  const target = parseFloat(targetStr);
  if (!Number.isFinite(target)) return false;
  switch (op) {
    case '=': return Math.abs(actual - target) < 0.01;
    case '<': return actual < target;
    case '<=': return actual <= target;
    case '>': return actual > target;
    case '>=': return actual >= target;
  }
}

export function matchesSearchConditions(el: ElementData, conditions: ParsedSearchQuery['conditions']): boolean {
  if (conditions.length === 0) return true;
  const meta = getScientificMeta(el.number);
  return conditions.every((c) => {
    switch (c.field) {
      case 'z': return compareNumber(el.number, c.op, c.value);
      case 'group': return compareNumber(el.group, c.op, c.value);
      case 'period': return compareNumber(el.period, c.op, c.value);
      case 'mass': return compareNumber(parseAtomicMassValue(el.atomicMass).value, c.op, c.value);
      case 'radius': return compareNumber(meta.atomicRadiusPm, c.op, c.value);
      case 'en': return compareNumber(parseElectronegativity(el.electronegativity).value, c.op, c.value);
      case 'ie': return compareNumber(meta.firstIonizationKjMol, c.op, c.value);
      case 'ea': return compareNumber(meta.electronAffinityKjMol, c.op, c.value);
      case 'block': return el.block.toLowerCase() === c.value;
      case 'occurrence': return meta.naturalOccurrence.startsWith(c.value);
      case 'radioactive': return (c.value === 'true' || c.value === 'yes' || c.value === '1') ? meta.isRadioactive : !meta.isRadioactive;
    }
  });
}

export function matchesAdvancedFilters(
  el: ElementData,
  filters: AdvancedFilterState,
  favorites: number[],
  collectionMap: Map<string, Set<number>>,
): boolean {
  const meta = getScientificMeta(el.number);
  if (filters.block !== 'all' && el.block !== filters.block) return false;
  if (filters.occurrence !== 'all' && meta.naturalOccurrence !== filters.occurrence) return false;
  if (filters.radioactiveOnly && !meta.isRadioactive) return false;
  if (filters.favoritesOnly && !favorites.includes(el.number)) return false;
  if (filters.collectionId !== 'all') {
    const colSet = collectionMap.get(filters.collectionId);
    if (!colSet || !colSet.has(el.number)) return false;
  }
  if (filters.group !== 'all' && String(el.group) !== filters.group) return false;
  if (filters.period !== 'all' && String(el.period) !== filters.period) return false;

  const mass = parseAtomicMassValue(el.atomicMass).value;
  if (filters.massMin !== '' && (mass === null || mass < Number(filters.massMin))) return false;
  if (filters.massMax !== '' && (mass === null || mass > Number(filters.massMax))) return false;

  const en = parseElectronegativity(el.electronegativity).value;
  if (filters.enMin !== '' && (en === null || en < Number(filters.enMin))) return false;
  if (filters.enMax !== '' && (en === null || en > Number(filters.enMax))) return false;

  if (filters.radiusMin !== '' && (meta.atomicRadiusPm === null || meta.atomicRadiusPm < Number(filters.radiusMin))) return false;
  if (filters.radiusMax !== '' && (meta.atomicRadiusPm === null || meta.atomicRadiusPm > Number(filters.radiusMax))) return false;

  if (filters.ieMin !== '' && (meta.firstIonizationKjMol === null || meta.firstIonizationKjMol < Number(filters.ieMin))) return false;
  if (filters.ieMax !== '' && (meta.firstIonizationKjMol === null || meta.firstIonizationKjMol > Number(filters.ieMax))) return false;

  return true;
}

export function getElementCountByOccurrence(elements: ElementData[]): Record<NaturalOccurrence, number> {
  const counts: Record<NaturalOccurrence, number> = {
    primordial: 0,
    'trace-decay': 0,
    synthetic: 0,
  };
  for (const el of elements) {
    counts[getScientificMeta(el.number).naturalOccurrence]++;
  }
  return counts;
}
