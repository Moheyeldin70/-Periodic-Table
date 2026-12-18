import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { ALL_ELEMENTS } from './src/data/elements.ts';
import { getScientificMeta, SCIENTIFIC_REFERENCES, STANDARD_CONDITIONS_LABEL } from './src/data/scientificData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const AMBIGUOUS_SYMBOLS = new Set(['i', 'in', 'as', 'at', 'he', 'be', 'no', 'am', 'or', 'is']);

function detectMentionedElements(question: string) {
  const lower = question.toLowerCase();
  const matched = new Map<number, (typeof ALL_ELEMENTS)[number]>();

  for (const el of ALL_ELEMENTS) {
    const enLower = el.enName.toLowerCase();
    const latinLower = el.latinName.toLowerCase();
    const arName = el.arName;

    if (
      new RegExp(`\\b${enLower}\\b`, 'i').test(lower) ||
      (latinLower !== enLower && new RegExp(`\\b${latinLower}\\b`, 'i').test(lower)) ||
      (arName && question.includes(arName))
    ) {
      matched.set(el.number, el);
      continue;
    }

    // Match atomic symbols carefully (case-sensitive for short/ambiguous words)
    const sym = el.symbol;
    const isAmbiguous = AMBIGUOUS_SYMBOLS.has(sym.toLowerCase());
    if (!isAmbiguous && new RegExp(`\\b${sym}\\b`).test(question)) {
      matched.set(el.number, el);
    } else if (isAmbiguous && new RegExp(`\\(${sym}\\)`).test(question)) {
      matched.set(el.number, el);
    }
  }

  return Array.from(matched.values()).slice(0, 6);
}

function formatGroundingRecord(el: (typeof ALL_ELEMENTS)[number]): string {
  const meta = getScientificMeta(el.number);
  const topUses = el.usesEn.slice(0, 4).join('; ');
  const topCompounds = el.compounds.slice(0, 4).map((c) => `${c.enName} (${c.formula})`).join(', ');
  return [
    `Element: ${el.enName} (${el.symbol}, Z=${el.number}, Latin: ${el.latinName})`,
    `Category: ${el.category} | State (${STANDARD_CONDITIONS_LABEL}): ${el.state} | Period ${el.period}, Group ${el.group}, ${el.block}-block`,
    `Mass: ${el.atomicMass} u (${meta.hasStandardAtomicWeight ? 'standard atomic weight' : 'longest-lived isotope [A]'})`,
    `Electron config: ${el.electronConfig} | Shells: ${el.shells.join(', ')} | Oxidation states: ${el.oxidationStates}`,
    `Atomic radius (calc. Clementi): ${meta.atomicRadiusPm !== null ? `${meta.atomicRadiusPm} pm` : 'Unavailable'}`,
    `1st Ionization Energy (NIST): ${meta.firstIonizationKjMol !== null ? `${meta.firstIonizationKjMol} kJ/mol (${meta.ionizationStatus})` : 'Unavailable'}`,
    `Electron Affinity: ${meta.electronAffinityKjMol !== null ? `${meta.electronAffinityKjMol} kJ/mol (${meta.electronAffinityStatus}, exothermic +)` : meta.electronAffinityStatus}`,
    `Electronegativity (Pauling): ${el.electronegativity} | Density: ${el.density} | MP: ${el.meltingPoint} | BP: ${el.boilingPoint}`,
    `Occurrence: ${meta.naturalOccurrence} | Radioactive: ${meta.isRadioactive ? 'Yes' : 'No'}`,
    meta.classificationNote ? `Classification note: ${meta.classificationNote}` : '',
    meta.reactivityNote ? `Reactivity note: ${meta.reactivityNote}` : '',
    `Common uses: ${topUses}`,
    `Key compounds: ${topCompounds}`,
  ]
    .filter(Boolean)
    .join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/assistant/ask', async (req: Request, res: Response) => {
    const body = req.body as { question?: unknown; language?: unknown } | undefined;
    const rawQuestion = typeof body?.question === 'string' ? body.question.trim() : '';
    const langCode = typeof body?.language === 'string' ? body.language.slice(0, 8) : 'en';

    if (!rawQuestion) {
      res.status(400).json({ error: 'Please enter a chemistry question.' });
      return;
    }
    if (rawQuestion.length > 600) {
      res.status(400).json({ error: 'Question must be 600 characters or fewer.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'The AI Chemistry Assistant is not configured on this server (missing GEMINI_API_KEY).',
      });
      return;
    }

    const mentioned = detectMentionedElements(rawQuestion);
    const groundedBlock =
      mentioned.length > 0
        ? mentioned.map(formatGroundingRecord).join('\n\n---\n\n')
        : 'No specific elements were automatically matched from the question. Use established IUPAC/NIST/RSC textbook chemistry principles without inventing missing values.';

    const refSummary = SCIENTIFIC_REFERENCES.map((r) => `${r.shortTitle} (${r.edition})`).join(', ');

    const systemInstruction = [
      'You are an expert chemistry education assistant embedded in an interactive Periodic Table learning platform.',
      `Respond concisely and clearly in the language matching code "${langCode}" (default English if unsure).`,
      'Ground all quantitative element properties strictly in the VERIFIED ELEMENT DATA provided below and cite unavailable/estimated/unbound values honestly.',
      'Clearly distinguish established scientific facts from simplified educational explanations (for example, shell diagrams vs quantum orbitals).',
      'Never invent missing chemical properties, exact unmeasured numbers, or unsafe experimental/synthesis instructions (especially for radioactive, toxic, pyrophoric, or explosive materials).',
      `Primary data standards: ${refSummary}. Standard conditions: ${STANDARD_CONDITIONS_LABEL}.`,
      'Format cleanly with short paragraphs, **bold** emphasis, and concise bullet points.',
    ].join('\n');

    const promptInput = [
      'VERIFIED ELEMENT DATA:',
      groundedBlock,
      '',
      'USER QUESTION:',
      rawQuestion,
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: promptInput,
        system_instruction: systemInstruction,
        store: false,
      });

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
        return;
      }

      res.json({
        answer,
        citedElements: mentioned.map((e) => e.symbol),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upstream AI request failed.';
      console.error('Assistant error:', err);
      res.status(502).json({ error: `Unable to generate response: ${message}` });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
