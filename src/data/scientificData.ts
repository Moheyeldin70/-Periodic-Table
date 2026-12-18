export type DataStatus =
  | 'empirical'
  | 'calculated'
  | 'estimated'
  | 'predicted'
  | 'disputed'
  | 'unbound'
  | 'unavailable';

export type NaturalOccurrence = 'primordial' | 'trace-decay' | 'synthetic';

export interface ScientificReference {
  id: string;
  shortTitle: string;
  organization: string;
  title: string;
  edition: string;
  url: string;
  covers: string;
}

export interface IsotopeInfo {
  massNumber: number;
  label: string;
  abundance: string;
  stability: 'stable' | 'radioactive';
  halfLife?: string;
}

export interface ScientificElementMeta {
  atomicNumber: number;
  /** Calculated atomic radius in pm (Clementi, Raimondi & Reinhardt 1963/1967, consistent basis for Z=1–86). */
  atomicRadiusPm: number | null;
  atomicRadiusStatus: DataStatus;
  /** First ionization energy in kJ/mol (NIST Atomic Spectra Database v5.11). */
  firstIonizationKjMol: number | null;
  ionizationStatus: DataStatus;
  /** Electron affinity in kJ/mol (exothermic-positive convention). Null when unbound (EA <= 0) or unmeasured. */
  electronAffinityKjMol: number | null;
  electronAffinityStatus: DataStatus;
  electronAffinityNote?: string;
  /** Natural occurrence classification. */
  naturalOccurrence: NaturalOccurrence;
  /** Whether the element has no stable isotopes (radioactive). Note: Bi-209 is primordial with t1/2 ~2e19 y. */
  isRadioactive: boolean;
  /** True if IUPAC CIAAW publishes a standard atomic weight; false for bracketed [A] longest-lived isotope. */
  hasStandardAtomicWeight: boolean;
  /** Representative mass number A used to display neutron count (N = A - Z). */
  referenceMassNumber: number;
  /** Whether referenceMassNumber is the most abundant stable isotope or longest-lived radioactive nuclide. */
  referenceMassBasis: 'most-abundant' | 'longest-lived' | 'standard-rounded';
  /** Fields in base dataset that are estimated, predicted, or disputed. */
  caveatNotes?: string[];
  /** Classification convention note (e.g. At/Ts metalloid vs halogen, H placement, Group 3 La-Lu/Ac-Lr). */
  classificationNote?: string;
  /** Concise reactivity explanation grounded in electronic structure. */
  reactivityNote?: string;
  /** Verified isotopes for educational selector. */
  isotopes: IsotopeInfo[];
  /** IDs of references in SCIENTIFIC_REFERENCES supporting this element's data. */
  sourceIds: string[];
}

export const SCIENTIFIC_DATA_UPDATED = '2026-12';

export const STANDARD_CONDITIONS_LABEL = '25 °C (298.15 K), 100 kPa (1 bar)';

export const SCIENTIFIC_REFERENCES: ScientificReference[] = [
  {
    id: 'iupac-ciaaw',
    shortTitle: 'IUPAC CIAAW',
    organization: 'International Union of Pure and Applied Chemistry (CIAAW)',
    title: 'Standard Atomic Weights (2021 Revision)',
    edition: '2021 (Pure Appl. Chem.)',
    url: 'https://www.ciaaw.org/atomic-weights.htm',
    covers: 'Standard atomic weights, bracketed mass numbers [A] for radioactive elements, element symbols and names (Z=1–118).',
  },
  {
    id: 'nist-asd',
    shortTitle: 'NIST ASD',
    organization: 'National Institute of Standards and Technology',
    title: 'Atomic Spectra Database (Version 5.11)',
    edition: 'v5.11 (2023)',
    url: 'https://www.nist.gov/pml/atomic-spectra-database',
    covers: 'First ionization energies (converted from eV using 96.48533 kJ/mol per eV) and ground-state electron configurations.',
  },
  {
    id: 'nist-webbook',
    shortTitle: 'NIST WebBook',
    organization: 'National Institute of Standards and Technology',
    title: 'NIST Chemistry WebBook, SRD 69',
    edition: 'SRD 69',
    url: 'https://webbook.nist.gov/chemistry/',
    covers: 'Phase transition temperatures, thermochemical properties, and common inorganic/organic compounds.',
  },
  {
    id: 'rsc',
    shortTitle: 'RSC',
    organization: 'Royal Society of Chemistry',
    title: 'Periodic Table Element Profiles',
    edition: 'Current Digital Edition',
    url: 'https://www.rsc.org/periodic-table',
    covers: 'Discovery histories, natural occurrence, oxidation states, densities, applications, and isotope highlights.',
  },
  {
    id: 'clementi',
    shortTitle: 'Clementi et al.',
    organization: 'Clementi, Raimondi & Reinhardt',
    title: 'Atomic Screening Constants from SCF Functions (II)',
    edition: 'J. Chem. Phys. 38 (1963) & 47 (1967)',
    url: 'https://doi.org/10.1063/1.1712084',
    covers: 'Consistent calculated atomic radii (pm) across Z=1–86 using self-consistent-field wavefunctions.',
  },
  {
    id: 'crc-ea',
    shortTitle: 'CRC / Andersen et al.',
    organization: 'CRC Handbook & NIST/Hotop–Lineberger Reviews',
    title: 'Binding Energies in Atomic Negative Ions',
    edition: 'J. Phys. Chem. Ref. Data 28 (1999) / CRC 104th Ed.',
    url: 'https://doi.org/10.1063/1.556047',
    covers: 'Electron affinities (exothermic-positive convention, kJ/mol) and unbound negative-ion identification.',
  },
  {
    id: 'nubase',
    shortTitle: 'NUBASE2020',
    organization: 'Atomic Mass Data Center / IAEA',
    title: 'NUBASE2020 Evaluation of Nuclear Properties',
    edition: 'Chin. Phys. C 45, 030001 (2021)',
    url: 'https://www-nds.iaea.org/',
    covers: 'Longest-lived isotopes, half-lives, radioactive classification, and representative mass numbers for unstable elements.',
  },
  {
    id: 'leimbach',
    shortTitle: 'Leimbach et al.',
    organization: 'CERN-ISOLDE / Nature Communications',
    title: 'The electron affinity of astatine',
    edition: 'Nat. Commun. 11, 3824 (2020)',
    url: 'https://doi.org/10.1038/s41467-020-17599-2',
    covers: 'Laser photodetachment measurement of the electron affinity of astatine (2.41578 eV ≈ 233 kJ/mol).',
  },
];

// Calculated atomic radii (pm), Clementi et al. 1963/1967 (consistent single definition for Z=1–86).
const CALCULATED_RADIUS_PM: Record<number, number> = {
  1: 53, 2: 31, 3: 167, 4: 112, 5: 87, 6: 67, 7: 56, 8: 48, 9: 42, 10: 38,
  11: 190, 12: 145, 13: 118, 14: 111, 15: 98, 16: 88, 17: 79, 18: 71,
  19: 243, 20: 194, 21: 184, 22: 176, 23: 171, 24: 166, 25: 161, 26: 156, 27: 152, 28: 149, 29: 145, 30: 142, 31: 136, 32: 125, 33: 114, 34: 103, 35: 94, 36: 88,
  37: 265, 38: 219, 39: 212, 40: 206, 41: 198, 42: 190, 43: 183, 44: 178, 45: 173, 46: 169, 47: 165, 48: 161, 49: 156, 50: 145, 51: 133, 52: 123, 53: 115, 54: 108,
  55: 298, 56: 253, 57: 195, 58: 185, 59: 247, 60: 206, 61: 205, 62: 238, 63: 231, 64: 233, 65: 225, 66: 228, 67: 226, 68: 226, 69: 222, 70: 222, 71: 217,
  72: 208, 73: 200, 74: 193, 75: 188, 76: 185, 77: 180, 78: 177, 79: 174, 80: 171, 81: 156, 82: 154, 83: 143, 84: 135, 85: 127, 86: 120,
};

// First ionization energies (kJ/mol), NIST ASD v5.11. Values for Z=104–118 omitted unless well-established.
const FIRST_IE_KJMOL: Record<number, { value: number; status: DataStatus }> = {
  1: { value: 1312, status: 'empirical' }, 2: { value: 2372, status: 'empirical' },
  3: { value: 520, status: 'empirical' }, 4: { value: 900, status: 'empirical' },
  5: { value: 801, status: 'empirical' }, 6: { value: 1086, status: 'empirical' },
  7: { value: 1402, status: 'empirical' }, 8: { value: 1314, status: 'empirical' },
  9: { value: 1681, status: 'empirical' }, 10: { value: 2081, status: 'empirical' },
  11: { value: 496, status: 'empirical' }, 12: { value: 738, status: 'empirical' },
  13: { value: 578, status: 'empirical' }, 14: { value: 787, status: 'empirical' },
  15: { value: 1012, status: 'empirical' }, 16: { value: 1000, status: 'empirical' },
  17: { value: 1251, status: 'empirical' }, 18: { value: 1521, status: 'empirical' },
  19: { value: 419, status: 'empirical' }, 20: { value: 590, status: 'empirical' },
  21: { value: 633, status: 'empirical' }, 22: { value: 659, status: 'empirical' },
  23: { value: 651, status: 'empirical' }, 24: { value: 653, status: 'empirical' },
  25: { value: 717, status: 'empirical' }, 26: { value: 762, status: 'empirical' },
  27: { value: 760, status: 'empirical' }, 28: { value: 737, status: 'empirical' },
  29: { value: 745, status: 'empirical' }, 30: { value: 906, status: 'empirical' },
  31: { value: 579, status: 'empirical' }, 32: { value: 762, status: 'empirical' },
  33: { value: 947, status: 'empirical' }, 34: { value: 941, status: 'empirical' },
  35: { value: 1140, status: 'empirical' }, 36: { value: 1351, status: 'empirical' },
  37: { value: 403, status: 'empirical' }, 38: { value: 549, status: 'empirical' },
  39: { value: 600, status: 'empirical' }, 40: { value: 640, status: 'empirical' },
  41: { value: 652, status: 'empirical' }, 42: { value: 684, status: 'empirical' },
  43: { value: 702, status: 'empirical' }, 44: { value: 710, status: 'empirical' },
  45: { value: 720, status: 'empirical' }, 46: { value: 804, status: 'empirical' },
  47: { value: 731, status: 'empirical' }, 48: { value: 868, status: 'empirical' },
  49: { value: 558, status: 'empirical' }, 50: { value: 709, status: 'empirical' },
  51: { value: 834, status: 'empirical' }, 52: { value: 869, status: 'empirical' },
  53: { value: 1008, status: 'empirical' }, 54: { value: 1170, status: 'empirical' },
  55: { value: 376, status: 'empirical' }, 56: { value: 503, status: 'empirical' },
  57: { value: 538, status: 'empirical' }, 58: { value: 534, status: 'empirical' },
  59: { value: 527, status: 'empirical' }, 60: { value: 533, status: 'empirical' },
  61: { value: 540, status: 'empirical' }, 62: { value: 545, status: 'empirical' },
  63: { value: 547, status: 'empirical' }, 64: { value: 593, status: 'empirical' },
  65: { value: 566, status: 'empirical' }, 66: { value: 573, status: 'empirical' },
  67: { value: 581, status: 'empirical' }, 68: { value: 589, status: 'empirical' },
  69: { value: 597, status: 'empirical' }, 70: { value: 603, status: 'empirical' },
  71: { value: 524, status: 'empirical' }, 72: { value: 659, status: 'empirical' },
  73: { value: 761, status: 'empirical' }, 74: { value: 770, status: 'empirical' },
  75: { value: 760, status: 'empirical' }, 76: { value: 840, status: 'empirical' },
  77: { value: 880, status: 'empirical' }, 78: { value: 870, status: 'empirical' },
  79: { value: 890, status: 'empirical' }, 80: { value: 1007, status: 'empirical' },
  81: { value: 589, status: 'empirical' }, 82: { value: 716, status: 'empirical' },
  83: { value: 703, status: 'empirical' }, 84: { value: 812, status: 'empirical' },
  85: { value: 899, status: 'empirical' }, 86: { value: 1037, status: 'empirical' },
  87: { value: 393, status: 'empirical' }, 88: { value: 509, status: 'empirical' },
  89: { value: 499, status: 'empirical' }, 90: { value: 587, status: 'empirical' },
  91: { value: 568, status: 'empirical' }, 92: { value: 598, status: 'empirical' },
  93: { value: 605, status: 'empirical' }, 94: { value: 585, status: 'empirical' },
  95: { value: 578, status: 'empirical' }, 96: { value: 581, status: 'empirical' },
  97: { value: 601, status: 'empirical' }, 98: { value: 608, status: 'empirical' },
  99: { value: 619, status: 'empirical' }, 100: { value: 627, status: 'empirical' },
  101: { value: 635, status: 'empirical' }, 102: { value: 642, status: 'empirical' },
  103: { value: 472, status: 'empirical' }, 104: { value: 580, status: 'estimated' },
};

// Electron affinity (kJ/mol), exothermic-positive convention.
// Elements with unbound negative ions (EA <= 0) are explicitly listed in UNBOUND_EA_SET.
const EA_KJMOL: Record<number, { value: number; status: DataStatus; note?: string }> = {
  1: { value: 72.8, status: 'empirical' },
  3: { value: 59.6, status: 'empirical' },
  5: { value: 26.7, status: 'empirical' },
  6: { value: 121.8, status: 'empirical' },
  8: { value: 141.0, status: 'empirical' },
  9: { value: 328.0, status: 'empirical' },
  11: { value: 52.8, status: 'empirical' },
  13: { value: 42.5, status: 'empirical' },
  14: { value: 134.1, status: 'empirical' },
  15: { value: 72.0, status: 'empirical' },
  16: { value: 200.4, status: 'empirical' },
  17: { value: 348.6, status: 'empirical' },
  19: { value: 48.4, status: 'empirical' },
  20: { value: 2.4, status: 'empirical' },
  21: { value: 18.1, status: 'empirical' },
  22: { value: 7.6, status: 'empirical' },
  23: { value: 50.6, status: 'empirical' },
  24: { value: 64.3, status: 'empirical' },
  26: { value: 15.7, status: 'empirical' },
  27: { value: 63.7, status: 'empirical' },
  28: { value: 112.0, status: 'empirical' },
  29: { value: 118.4, status: 'empirical' },
  31: { value: 29.0, status: 'empirical' },
  32: { value: 119.0, status: 'empirical' },
  33: { value: 78.2, status: 'empirical' },
  34: { value: 195.0, status: 'empirical' },
  35: { value: 324.6, status: 'empirical' },
  37: { value: 46.9, status: 'empirical' },
  38: { value: 5.0, status: 'empirical' },
  39: { value: 29.6, status: 'empirical' },
  40: { value: 41.1, status: 'empirical' },
  41: { value: 86.1, status: 'empirical' },
  42: { value: 71.9, status: 'empirical' },
  43: { value: 53.0, status: 'estimated', note: 'Estimated value; limited negative-ion measurements for radioactive Tc.' },
  44: { value: 101.3, status: 'empirical' },
  45: { value: 109.7, status: 'empirical' },
  46: { value: 53.7, status: 'empirical' },
  47: { value: 125.6, status: 'empirical' },
  49: { value: 28.9, status: 'empirical' },
  50: { value: 107.3, status: 'empirical' },
  51: { value: 103.2, status: 'empirical' },
  52: { value: 190.2, status: 'empirical' },
  53: { value: 295.2, status: 'empirical' },
  55: { value: 45.5, status: 'empirical' },
  56: { value: 14.0, status: 'empirical' },
  57: { value: 45.3, status: 'empirical' },
  58: { value: 55.0, status: 'empirical' },
  63: { value: 11.2, status: 'empirical' },
  64: { value: 13.2, status: 'empirical' },
  65: { value: 12.7, status: 'estimated' },
  66: { value: 33.9, status: 'empirical' },
  67: { value: 32.6, status: 'estimated' },
  68: { value: 30.1, status: 'estimated' },
  69: { value: 99.3, status: 'empirical' },
  71: { value: 23.0, status: 'empirical' },
  72: { value: 1.7, status: 'empirical' },
  73: { value: 31.0, status: 'empirical' },
  74: { value: 78.6, status: 'empirical' },
  75: { value: 14.5, status: 'empirical' },
  76: { value: 106.1, status: 'empirical' },
  77: { value: 151.0, status: 'empirical' },
  78: { value: 205.3, status: 'empirical' },
  79: { value: 222.8, status: 'empirical' },
  81: { value: 36.4, status: 'empirical' },
  82: { value: 35.1, status: 'empirical' },
  83: { value: 91.2, status: 'empirical' },
  84: { value: 183.3, status: 'estimated', note: 'Estimated from relativistic calculations and periodic trends.' },
  85: { value: 233.1, status: 'empirical', note: 'Measured via laser photodetachment at CERN-ISOLDE (Leimbach et al., 2020).' },
  87: { value: 46.9, status: 'predicted' },
  88: { value: 9.6, status: 'predicted' },
};

const UNBOUND_EA_SET = new Set<number>([
  2, 4, 7, 10, 12, 18, 25, 30, 36, 48, 54, 70, 80, 86,
]);

// Radioactive elements (no stable isotopes). Bi (83) is included with an explicit ultra-long-lived note.
const RADIOACTIVE_SET = new Set<number>([
  43, 61, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100,
  101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118,
]);

// Elements without a IUPAC standard atomic weight (use bracketed mass number [A] of longest-lived nuclide).
const NO_STANDARD_ATOMIC_WEIGHT = new Set<number>([
  43, 61, 84, 85, 86, 87, 88, 89, 93, 94, 95, 96, 97, 98, 99, 100,
  101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118,
]);

// Trace decay-chain elements occurring naturally only from radioactive decay of Th/U (or cosmic rays).
const TRACE_DECAY_SET = new Set<number>([43, 61, 84, 85, 86, 87, 88, 89, 91, 93, 94]);

// Strictly synthetic elements (Z >= 95).
const SYNTHETIC_SET = new Set<number>([
  95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112,
  113, 114, 115, 116, 117, 118,
]);

// Representative mass number A (most abundant stable isotope or longest-lived radioactive isotope).
const REFERENCE_MASS_NUMBER: Record<number, number> = {
  1: 1, 2: 4, 3: 7, 4: 9, 5: 11, 6: 12, 7: 14, 8: 16, 9: 19, 10: 20,
  11: 23, 12: 24, 13: 27, 14: 28, 15: 31, 16: 32, 17: 35, 18: 40,
  19: 39, 20: 40, 21: 45, 22: 48, 23: 51, 24: 52, 25: 55, 26: 56, 27: 59, 28: 58, 29: 63, 30: 64,
  31: 69, 32: 74, 33: 75, 34: 80, 35: 79, 36: 84,
  37: 85, 38: 88, 39: 89, 40: 90, 41: 93, 42: 98, 43: 98, 44: 102, 45: 103, 46: 106,
  47: 107, 48: 114, 49: 115, 50: 120, 51: 121, 52: 130, 53: 127, 54: 132,
  55: 133, 56: 138, 57: 139, 58: 140, 59: 141, 60: 142, 61: 145, 62: 152, 63: 153, 64: 158,
  65: 159, 66: 164, 67: 165, 68: 166, 69: 169, 70: 174, 71: 175,
  72: 180, 73: 181, 74: 184, 75: 187, 76: 192, 77: 193, 78: 195, 79: 197, 80: 202,
  81: 205, 82: 208, 83: 209, 84: 209, 85: 210, 86: 222,
  87: 223, 88: 226, 89: 227, 90: 232, 91: 231, 92: 238, 93: 237, 94: 244, 95: 243, 96: 247,
  97: 247, 98: 251, 99: 252, 100: 257, 101: 258, 102: 259, 103: 266, 104: 267, 105: 268, 106: 269,
  107: 270, 108: 277, 109: 278, 110: 281, 111: 282, 112: 285, 113: 286, 114: 289, 115: 290, 116: 293,
  117: 294, 118: 294,
};

// Curated verified isotopes for key educational elements (mass number, abundance, stability, half-life).
const CURATED_ISOTOPES: Record<number, IsotopeInfo[]> = {
  1: [
    { massNumber: 1, label: '¹H (Protium)', abundance: '99.9885%', stability: 'stable' },
    { massNumber: 2, label: '²H (Deuterium)', abundance: '0.0115%', stability: 'stable' },
    { massNumber: 3, label: '³H (Tritium)', abundance: 'Trace', stability: 'radioactive', halfLife: '12.32 y' },
  ],
  2: [
    { massNumber: 3, label: '³He', abundance: '0.00014%', stability: 'stable' },
    { massNumber: 4, label: '⁴He', abundance: '99.99986%', stability: 'stable' },
  ],
  3: [
    { massNumber: 6, label: '⁶Li', abundance: '7.59%', stability: 'stable' },
    { massNumber: 7, label: '⁷Li', abundance: '92.41%', stability: 'stable' },
  ],
  6: [
    { massNumber: 12, label: '¹²C', abundance: '98.93%', stability: 'stable' },
    { massNumber: 13, label: '¹³C', abundance: '1.07%', stability: 'stable' },
    { massNumber: 14, label: '¹⁴C', abundance: 'Trace', stability: 'radioactive', halfLife: '5,730 y' },
  ],
  7: [
    { massNumber: 14, label: '¹⁴N', abundance: '99.636%', stability: 'stable' },
    { massNumber: 15, label: '¹⁵N', abundance: '0.364%', stability: 'stable' },
  ],
  8: [
    { massNumber: 16, label: '¹⁶O', abundance: '99.757%', stability: 'stable' },
    { massNumber: 17, label: '¹⁷O', abundance: '0.038%', stability: 'stable' },
    { massNumber: 18, label: '¹⁸O', abundance: '0.205%', stability: 'stable' },
  ],
  10: [
    { massNumber: 20, label: '²⁰Ne', abundance: '90.48%', stability: 'stable' },
    { massNumber: 21, label: '²¹Ne', abundance: '0.27%', stability: 'stable' },
    { massNumber: 22, label: '²²Ne', abundance: '9.25%', stability: 'stable' },
  ],
  11: [
    { massNumber: 23, label: '²³Na', abundance: '100%', stability: 'stable' },
    { massNumber: 22, label: '²²Na', abundance: 'Synthetic', stability: 'radioactive', halfLife: '2.60 y' },
  ],
  12: [
    { massNumber: 24, label: '²⁴Mg', abundance: '78.99%', stability: 'stable' },
    { massNumber: 25, label: '²⁵Mg', abundance: '10.00%', stability: 'stable' },
    { massNumber: 26, label: '²⁶Mg', abundance: '11.01%', stability: 'stable' },
  ],
  14: [
    { massNumber: 28, label: '²⁸Si', abundance: '92.23%', stability: 'stable' },
    { massNumber: 29, label: '²⁹Si', abundance: '4.68%', stability: 'stable' },
    { massNumber: 30, label: '³⁰Si', abundance: '3.09%', stability: 'stable' },
  ],
  17: [
    { massNumber: 35, label: '³⁵Cl', abundance: '75.76%', stability: 'stable' },
    { massNumber: 37, label: '³⁷Cl', abundance: '24.24%', stability: 'stable' },
  ],
  19: [
    { massNumber: 39, label: '³⁹K', abundance: '93.26%', stability: 'stable' },
    { massNumber: 40, label: '⁴⁰K', abundance: '0.0117%', stability: 'radioactive', halfLife: '1.25×10⁹ y' },
    { massNumber: 41, label: '⁴¹K', abundance: '6.73%', stability: 'stable' },
  ],
  26: [
    { massNumber: 54, label: '⁵⁴Fe', abundance: '5.845%', stability: 'stable' },
    { massNumber: 56, label: '⁵⁶Fe', abundance: '91.754%', stability: 'stable' },
    { massNumber: 57, label: '⁵⁷Fe', abundance: '2.119%', stability: 'stable' },
    { massNumber: 58, label: '⁵⁸Fe', abundance: '0.282%', stability: 'stable' },
  ],
  27: [
    { massNumber: 59, label: '⁵⁹Co', abundance: '100%', stability: 'stable' },
    { massNumber: 60, label: '⁶⁰Co', abundance: 'Synthetic', stability: 'radioactive', halfLife: '5.27 y' },
  ],
  29: [
    { massNumber: 63, label: '⁶³Cu', abundance: '69.15%', stability: 'stable' },
    { massNumber: 65, label: '⁶⁵Cu', abundance: '30.85%', stability: 'stable' },
  ],
  35: [
    { massNumber: 79, label: '⁷⁹Br', abundance: '50.69%', stability: 'stable' },
    { massNumber: 81, label: '⁸¹Br', abundance: '49.31%', stability: 'stable' },
  ],
  43: [
    { massNumber: 98, label: '⁹⁸Tc', abundance: 'Longest-lived', stability: 'radioactive', halfLife: '4.2×10⁶ y' },
    { massNumber: 99, label: '⁹⁹Tc', abundance: 'Fission product', stability: 'radioactive', halfLife: '2.11×10⁵ y' },
  ],
  47: [
    { massNumber: 107, label: '¹⁰⁷Ag', abundance: '51.84%', stability: 'stable' },
    { massNumber: 109, label: '¹⁰⁹Ag', abundance: '48.16%', stability: 'stable' },
  ],
  53: [
    { massNumber: 127, label: '¹²⁷I', abundance: '100%', stability: 'stable' },
    { massNumber: 131, label: '¹³¹I', abundance: 'Fission product', stability: 'radioactive', halfLife: '8.02 d' },
  ],
  79: [
    { massNumber: 197, label: '¹⁹⁷Au', abundance: '100%', stability: 'stable' },
  ],
  82: [
    { massNumber: 204, label: '²⁰⁴Pb', abundance: '1.4%', stability: 'stable' },
    { massNumber: 206, label: '²⁰⁶Pb', abundance: '24.1%', stability: 'stable' },
    { massNumber: 207, label: '²⁰⁷Pb', abundance: '22.1%', stability: 'stable' },
    { massNumber: 208, label: '²⁰⁸Pb', abundance: '52.4%', stability: 'stable' },
  ],
  83: [
    { massNumber: 209, label: '²⁰⁹Bi', abundance: '100%', stability: 'radioactive', halfLife: '2.01×10¹⁹ y' },
  ],
  86: [
    { massNumber: 222, label: '²²²Rn', abundance: 'Trace', stability: 'radioactive', halfLife: '3.82 d' },
  ],
  88: [
    { massNumber: 226, label: '²²⁶Ra', abundance: 'Trace', stability: 'radioactive', halfLife: '1,600 y' },
  ],
  90: [
    { massNumber: 232, label: '²³²Th', abundance: '99.98%', stability: 'radioactive', halfLife: '1.40×10¹⁰ y' },
  ],
  92: [
    { massNumber: 234, label: '²³⁴U', abundance: '0.0054%', stability: 'radioactive', halfLife: '2.45×10⁵ y' },
    { massNumber: 235, label: '²³⁵U', abundance: '0.7204%', stability: 'radioactive', halfLife: '7.04×10⁸ y' },
    { massNumber: 238, label: '²³⁸U', abundance: '99.2742%', stability: 'radioactive', halfLife: '4.47×10⁹ y' },
  ],
  94: [
    { massNumber: 239, label: '²³⁹Pu', abundance: 'Synthetic / trace', stability: 'radioactive', halfLife: '24,110 y' },
    { massNumber: 244, label: '²⁴⁴Pu', abundance: 'Longest-lived', stability: 'radioactive', halfLife: '8.13×10⁷ y' },
  ],
  118: [
    { massNumber: 294, label: '²⁹⁴Og', abundance: 'Synthetic', stability: 'radioactive', halfLife: '~0.7 ms' },
  ],
};

// Classification convention notes for chemically debated or special elements.
const CLASSIFICATION_NOTES: Record<number, string> = {
  1: 'Hydrogen is placed in Group 1 by electron configuration (1s¹) but shares nonmetallic covalent behavior with halogens (Group 17) and carbon; it is not an alkali metal.',
  2: 'Helium has a closed 1s² shell (s-block) yet is placed in Group 18 with p-block noble gases because of its chemical inertness.',
  5: 'Boron is universally classified as a metalloid and bridges ionic/covalent chemistry across Period 2.',
  13: 'Aluminum is a post-transition metal with amphoteric oxide behavior (reacts with both strong acids and strong bases).',
  43: 'Technetium is the lightest element with no stable isotopes; trace amounts occur naturally from spontaneous uranium fission.',
  57: 'IUPAC recommends keeping lanthanoids (57–71) as a 15-element series; Group 3 placement debates exist between La/Ac and Lu/Lr.',
  71: 'Lutetium has a filled 4f¹⁴ subshell; many chemists place Lu (with Lr) directly beneath Y in Group 3.',
  83: 'Bismuth-209 is technically radioactive (alpha decay, half-life ~2×10¹⁹ years — over a billion times the age of the universe) and is treated as effectively stable in routine chemistry.',
  84: 'Polonium is chemically classified as a post-transition metal here, though some older sources list it as a metalloid.',
  85: 'Disputed classification: listed as a metalloid in this dataset, while many chemists classify astatine as a halogen or a metal under relativistic effects.',
  89: 'Actinium anchors the actinoid series (89–103); IUPAC notes ongoing discussion regarding Group 3 occupancy (Ac vs Lr).',
  103: 'Lawrencium exhibits strong relativistic effects altering its ground-state 7p¹ configuration ([Rn] 5f¹⁴ 7s² 7p¹) relative to Lu.',
  112: 'Copernicium is predicted by relativistic calculations to be a volatile liquid or noble-gas-like metal at standard conditions.',
  114: 'Flerovium is predicted to be significantly more volatile than lighter Group 14 metals due to relativistic stabilization of its 7s² 7p₁/₂² subshells.',
  117: 'Disputed classification: listed as a metalloid here; relativistic calculations suggest tennessine may show post-transition metallic behavior rather than classic halogen chemistry.',
  118: 'Oganesson sits in Group 18, yet relativistic spin–orbit effects predict it to be a reactive semiconductor solid at 25 °C rather than an inert gas.',
};

const REACTIVITY_NOTES: Record<number, string> = {
  1: 'Forms covalent bonds readily by sharing its 1s¹ electron; reacts explosively with O₂ and halogens when ignited.',
  2: 'Extremely unreactive due to a tightly bound filled 1s² shell and the highest first ionization energy of all elements.',
  3: 'Reactive alkali metal that loses its 2s¹ electron to form Li⁺; reacts steadily with water, less vigorously than Na or K.',
  9: 'Most electronegative and chemically reactive nonmetal; its tiny radius and 2p⁵ shell strongly drive F⁻ formation.',
  10: 'Virtually inert noble gas with a complete 2s² 2p⁶ octet and unbound negative ion.',
  11: 'Very reactive alkali metal; loses its shielded 3s¹ electron easily (IE₁ = 496 kJ/mol), far more reactive than noble gas Ne.',
  12: 'Moderately reactive alkaline earth metal; forms a protective MgO layer in air and reacts slowly with cold water.',
  17: 'Highly reactive halogen; high electron affinity (348.6 kJ/mol) and electronegativity drive strong oxidizing behavior.',
  18: 'Chemically inert under standard conditions due to its closed 3s² 3p⁶ valence shell.',
  19: 'More reactive than Na because its 4s¹ valence electron is farther from the nucleus and more strongly shielded (IE₁ = 419 kJ/mol).',
  35: 'Reactive liquid halogen, generally weaker oxidizing agent than Cl because its larger radius reduces attraction for incoming electrons.',
  37: 'Extremely reactive alkali metal; ignites spontaneously in air and reacts violently with water.',
  53: 'Least reactive of the four common stable halogens; forms diatomic I₂ solids and sublimes when gently heated.',
  55: 'Most reactive stable alkali metal; lowest first ionization energy (376 kJ/mol) of all non-radioactive elements.',
  79: 'Noble metal resistant to oxidation and most single acids; relativistic stabilization of its 6s orbital raises ionization energy.',
  87: 'Predicted to be highly reactive like Cs, but extreme scarcity and short half-life (22 min for ²²³Fr) limit bulk chemical testing.',
};

const SUPERHEAVY_CAVEAT =
  'Most bulk physical properties (melting point, boiling point, density, state) are predicted by relativistic calculations or unavailable due to sub-second half-lives and atom-at-a-time synthesis.';

function buildMeta(atomicNumber: number): ScientificElementMeta {
  const radius = CALCULATED_RADIUS_PM[atomicNumber] ?? null;
  const ie = FIRST_IE_KJMOL[atomicNumber] ?? null;
  const eaEntry = EA_KJMOL[atomicNumber];
  const isUnboundEa = UNBOUND_EA_SET.has(atomicNumber);
  const isRadioactive = RADIOACTIVE_SET.has(atomicNumber);
  const hasStandardAtomicWeight = !NO_STANDARD_ATOMIC_WEIGHT.has(atomicNumber);
  const naturalOccurrence: NaturalOccurrence = SYNTHETIC_SET.has(atomicNumber)
    ? 'synthetic'
    : TRACE_DECAY_SET.has(atomicNumber)
      ? 'trace-decay'
      : 'primordial';

  const caveatNotes: string[] = [];
  if (!hasStandardAtomicWeight) {
    caveatNotes.push('No standard atomic weight: bracketed mass number [A] indicates the longest-lived known isotope.');
  }
  if (atomicNumber === 83) {
    caveatNotes.push('Primordial element whose only isotope (²⁰⁹Bi) decays with a half-life of ~2.01×10¹⁹ years.');
  }
  if (atomicNumber === 85 || atomicNumber === 87) {
    caveatNotes.push('Density and several bulk properties are estimated due to extreme rarity and radiolytic self-heating.');
  }
  if (atomicNumber >= 100 && atomicNumber <= 103) {
    caveatNotes.push('Boiling point and bulk density are estimated or unmeasured due to limited macroscopic quantities.');
  }
  if (atomicNumber >= 104) {
    caveatNotes.push(SUPERHEAVY_CAVEAT);
  }
  if (atomicNumber === 112 || atomicNumber === 114 || atomicNumber === 118) {
    caveatNotes.push('Standard physical state is predicted theoretically and has not been confirmed on bulk samples.');
  }

  const refA = REFERENCE_MASS_NUMBER[atomicNumber] ?? atomicNumber * 2;
  const isotopes: IsotopeInfo[] = CURATED_ISOTOPES[atomicNumber] ?? [
    {
      massNumber: refA,
      label: `A=${refA} (representative)`,
      abundance: hasStandardAtomicWeight ? 'Most abundant / standard ref.' : 'Longest-lived known isotope',
      stability: isRadioactive ? 'radioactive' : 'stable',
    },
  ];

  const sourceIds = ['iupac-ciaaw', 'nist-asd', 'nist-webbook', 'rsc'];
  if (radius !== null) sourceIds.push('clementi');
  if (eaEntry || isUnboundEa) sourceIds.push('crc-ea');
  if (atomicNumber === 85) sourceIds.push('leimbach');
  if (isRadioactive) sourceIds.push('nubase');

  return {
    atomicNumber,
    atomicRadiusPm: radius,
    atomicRadiusStatus: radius !== null ? 'calculated' : 'unavailable',
    firstIonizationKjMol: ie ? ie.value : null,
    ionizationStatus: ie ? ie.status : 'unavailable',
    electronAffinityKjMol: eaEntry ? eaEntry.value : null,
    electronAffinityStatus: eaEntry ? eaEntry.status : isUnboundEa ? 'unbound' : 'unavailable',
    electronAffinityNote: eaEntry?.note ?? (isUnboundEa
      ? 'Unbound negative ion (EA ≤ 0 kJ/mol): adding an electron to the isolated neutral atom is not energetically favorable.'
      : undefined),
    naturalOccurrence,
    isRadioactive,
    hasStandardAtomicWeight,
    referenceMassNumber: refA,
    referenceMassBasis: !hasStandardAtomicWeight ? 'longest-lived' : 'most-abundant',
    caveatNotes: caveatNotes.length > 0 ? caveatNotes : undefined,
    classificationNote: CLASSIFICATION_NOTES[atomicNumber],
    reactivityNote: REACTIVITY_NOTES[atomicNumber],
    isotopes,
    sourceIds,
  };
}

export const SCIENTIFIC_DATA: Record<number, ScientificElementMeta> = Object.fromEntries(
  Array.from({ length: 118 }, (_, i) => {
    const z = i + 1;
    return [z, buildMeta(z)];
  }),
);

export function getScientificMeta(atomicNumber: number): ScientificElementMeta {
  return SCIENTIFIC_DATA[atomicNumber] ?? buildMeta(atomicNumber);
}

export function getDataStatusLabel(status: DataStatus): string {
  switch (status) {
    case 'empirical': return 'Measured';
    case 'calculated': return 'Calculated';
    case 'estimated': return 'Estimated';
    case 'predicted': return 'Predicted';
    case 'disputed': return 'Disputed';
    case 'unbound': return 'Unbound (≤ 0)';
    case 'unavailable': return 'Unavailable';
  }
}

export function getOccurrenceLabel(occ: NaturalOccurrence): string {
  switch (occ) {
    case 'primordial': return 'Primordial';
    case 'trace-decay': return 'Trace (Radioactive Decay)';
    case 'synthetic': return 'Synthetic (Man-made)';
  }
}
