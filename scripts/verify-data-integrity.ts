import assert from 'node:assert/strict';
import { ALL_ELEMENTS } from '../src/data/elements';
import { SCIENTIFIC_DATA, SCIENTIFIC_REFERENCES, getScientificMeta } from '../src/data/scientificData';
import {
  tokenizeElectronConfig,
  parseDensityGcm3,
  parseKelvinTemperature,
  parseSearchQuery,
  matchesSearchConditions,
  getMetallicCharacterIndex,
  getReactivityTrendScore,
} from '../src/utils/chemistry';
import { generateQuizQuestions } from '../src/components/LearningCenter';
import { LANGUAGE_OPTIONS, getLocalizedElement } from '../src/utils/localization';

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

test('Exactly 118 unique sequential elements Z=1..118', () => {
  assert.equal(ALL_ELEMENTS.length, 118);
  const nums = ALL_ELEMENTS.map((e) => e.number);
  for (let z = 1; z <= 118; z++) {
    assert.equal(nums[z - 1], z, `Expected Z=${z} at index ${z - 1}`);
  }
  assert.equal(new Set(ALL_ELEMENTS.map((e) => e.symbol)).size, 118);
});

test('All grid coordinates are unique and valid', () => {
  const coords = new Set<string>();
  for (const el of ALL_ELEMENTS) {
    const key = `${el.gridRow}-${el.gridCol}`;
    assert.ok(!coords.has(key), `Duplicate grid position ${key} for ${el.symbol}`);
    coords.add(key);
    assert.ok(el.gridRow >= 1 && el.gridRow <= 10);
    assert.ok(el.gridCol >= 1 && el.gridCol <= 18);
  }
});

test('All electron shells sum exactly to atomic number Z', () => {
  for (const el of ALL_ELEMENTS) {
    const sum = el.shells.reduce((a, b) => a + b, 0);
    assert.equal(sum, el.number, `Shell sum mismatch for ${el.symbol}: ${sum} != ${el.number}`);
  }
});

test('Electron configuration tokenizer parses every element', () => {
  for (const el of ALL_ELEMENTS) {
    const tokens = tokenizeElectronConfig(el.electronConfig);
    assert.ok(tokens.length > 0, `Empty tokens for ${el.symbol}`);
  }
  assert.equal(ALL_ELEMENTS[23].electronConfig, '[Ar] 3d⁵ 4s¹'); // Cr anomalous config
  assert.equal(ALL_ELEMENTS[28].electronConfig, '[Ar] 3d¹⁰ 4s¹'); // Cu anomalous config
});

test('Scientific metadata covers all 118 elements and references exist', () => {
  const refIds = new Set(SCIENTIFIC_REFERENCES.map((r) => r.id));
  assert.equal(Object.keys(SCIENTIFIC_DATA).length, 118);
  for (let z = 1; z <= 118; z++) {
    const meta = getScientificMeta(z);
    assert.equal(meta.atomicNumber, z);
    assert.ok(meta.isotopes.length >= 1);
    assert.ok(meta.referenceMassNumber >= z, `Invalid mass number for Z=${z}`);
    for (const rid of meta.sourceIds) {
      assert.ok(refIds.has(rid), `Missing reference ID ${rid} for Z=${z}`);
    }
  }
});

test('Density and temperature parsers normalize units consistently', () => {
  const h = parseDensityGcm3(ALL_ELEMENTS[0].density);
  const fe = parseDensityGcm3(ALL_ELEMENTS[25].density);
  assert.ok(h.value !== null && h.value < 0.001, `Expected hydrogen density < 0.001 g/cm³, got ${h.value}`);
  assert.ok(fe.value !== null && fe.value > 7 && fe.value < 8.5, `Expected iron density ~7.87 g/cm³, got ${fe.value}`);
  const oMelt = parseKelvinTemperature(ALL_ELEMENTS[7].meltingPoint);
  assert.ok(oMelt.value !== null && oMelt.value > 50 && oMelt.value < 60);
});

test('Search property query parser handles mass, en, radius, block, group', () => {
  const q1 = parseSearchQuery('mass<10');
  const light = ALL_ELEMENTS.filter((el) => matchesSearchConditions(el, q1.conditions));
  assert.ok(light.some((e) => e.symbol === 'H') && light.some((e) => e.symbol === 'He'));
  assert.ok(!light.some((e) => e.symbol === 'Fe'));

  const q2 = parseSearchQuery('group:17 en>=2.5');
  const halogens = ALL_ELEMENTS.filter((el) => matchesSearchConditions(el, q2.conditions));
  assert.ok(halogens.some((e) => e.symbol === 'F') && halogens.some((e) => e.symbol === 'Cl'));
  assert.ok(!halogens.some((e) => e.symbol === 'Na'));
});

test('Trends indices produce valid bounded scores without inventing missing data', () => {
  assert.ok((getMetallicCharacterIndex(ALL_ELEMENTS[54]) ?? 0) > 85); // Cs very metallic
  assert.ok((getMetallicCharacterIndex(ALL_ELEMENTS[8]) ?? 100) < 5); // F very nonmetallic
  assert.equal(getReactivityTrendScore(ALL_ELEMENTS[1]).mechanism, 'inert'); // He
  assert.equal(getReactivityTrendScore(ALL_ELEMENTS[10]).mechanism, 'electron-loss'); // Na
  assert.equal(getReactivityTrendScore(ALL_ELEMENTS[8]).mechanism, 'electron-gain'); // F
});

test('Quiz generator builds valid questions for all 5 modes x 3 difficulties', () => {
  const modes = ['multiple-choice', 'symbol-id', 'atomic-number', 'classification', 'electron-config'] as const;
  const diffs = ['beginner', 'intermediate', 'advanced'] as const;
  for (const mode of modes) {
    for (const diff of diffs) {
      const qs = generateQuizQuestions(ALL_ELEMENTS, mode, diff, 'en', 5);
      assert.equal(qs.length, 5);
      for (const q of qs) {
        assert.equal(q.options.length, 4);
        assert.ok(q.options.includes(q.correctAnswer), `Correct answer missing in ${mode}/${diff}`);
      }
    }
  }
});

test('All 12 languages localize element names, uses, and compounds', () => {
  assert.equal(LANGUAGE_OPTIONS.length, 12);
  for (const opt of LANGUAGE_OPTIONS) {
    const loc = getLocalizedElement(ALL_ELEMENTS[25], opt.code); // Iron
    assert.ok(loc.name.length > 0);
    assert.ok(loc.uses.length > 0);
    assert.ok(loc.compounds.length >= 1);
  }
});

console.log(`\nSummary: ${passed} tests passed.`);
