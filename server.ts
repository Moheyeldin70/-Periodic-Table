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

type AssistantLevel = 'middle-school' | 'high-school' | 'university';
type AssistantMode = 'explain' | 'solve' | 'equation' | 'quiz';

const VALID_LEVELS = new Set<AssistantLevel>(['middle-school', 'high-school', 'university']);
const VALID_MODES = new Set<AssistantMode>(['explain', 'solve', 'equation', 'quiz']);
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_IMAGE_BASE64_LEN = 5_600_000; // ~4 MB binary
const REQUEST_TIMEOUT_MS = 25_000;

// Simple in-memory per-IP rate limiter (20 requests / 60s window)
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQ = 20;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const history = (rateBuckets.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (history.length >= RATE_MAX_REQ) {
    rateBuckets.set(ip, history);
    return true;
  }
  history.push(now);
  rateBuckets.set(ip, history);
  if (rateBuckets.size > 500) {
    for (const [k, vals] of rateBuckets.entries()) {
      if (vals.every((t) => now - t >= RATE_WINDOW_MS)) rateBuckets.delete(k);
    }
  }
  return false;
}

function buildFollowUps(mode: AssistantMode, cited: (typeof ALL_ELEMENTS)[number][]): string[] {
  const first = cited[0];
  if (mode === 'quiz') {
    return first
      ? [
          `Give me a harder question about ${first.enName} (${first.symbol}).`,
          `Explain the electron configuration of ${first.enName}.`,
        ]
      : ['Give me 3 practice questions on periodic trends.', 'Quiz me on stoichiometry basics.'];
  }
  if (mode === 'equation') {
    return [
      'Identify the oxidation states in this reaction.',
      'Which species is oxidized and which is reduced?',
    ];
  }
  if (first) {
    return [
      `Compare ${first.enName} (${first.symbol}) with a neighbor in Group ${first.group}.`,
      `What are the most important compounds of ${first.enName}?`,
      `Quiz me on ${first.enName} (${first.symbol}).`,
    ];
  }
  return [
    'Give me a worked example of this concept.',
    'What common misconceptions should I avoid?',
  ];
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/assistant/ask', express.json({ limit: '6mb' }), async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Rate limit reached (20 requests per minute). Please wait a moment and try again.',
      });
      return;
    }

    const body = req.body as
      | {
          question?: unknown;
          language?: unknown;
          level?: unknown;
          mode?: unknown;
          image?: { mimeType?: unknown; base64?: unknown };
        }
      | undefined;

    const rawQuestion = typeof body?.question === 'string' ? body.question.trim() : '';
    const langCode = typeof body?.language === 'string' ? body.language.slice(0, 8) : 'en';
    const level: AssistantLevel =
      typeof body?.level === 'string' && VALID_LEVELS.has(body.level as AssistantLevel)
        ? (body.level as AssistantLevel)
        : 'high-school';
    const mode: AssistantMode =
      typeof body?.mode === 'string' && VALID_MODES.has(body.mode as AssistantMode)
        ? (body.mode as AssistantMode)
        : 'explain';

    if (!rawQuestion) {
      res.status(400).json({ error: 'Please enter a chemistry question.' });
      return;
    }
    if (rawQuestion.length > 800) {
      res.status(400).json({ error: 'Question must be 800 characters or fewer.' });
      return;
    }

    let validatedImage: { mimeType: string; data: string } | null = null;
    if (body?.image && typeof body.image === 'object') {
      const mimeType = typeof body.image.mimeType === 'string' ? body.image.mimeType.trim() : '';
      const rawData = typeof body.image.base64 === 'string' ? body.image.base64.trim() : '';
      if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
        res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
        return;
      }
      if (!rawData || rawData.length > MAX_IMAGE_BASE64_LEN || !/^[A-Za-z0-9+/=\s]+$/.test(rawData)) {
        res.status(400).json({ error: 'Image must be a valid base64 file under 4 MB.' });
        return;
      }
      validatedImage = { mimeType, data: rawData.replace(/\s+/g, '') };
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

    const levelGuidance: Record<AssistantLevel, string> = {
      'middle-school': 'Use intuitive everyday analogies, simple vocabulary, and clear foundational steps.',
      'high-school': 'Use standard high-school / AP chemistry notation, balanced equations, and clear units.',
      university: 'Use rigorous undergraduate-level chemistry terminology (orbital mechanics, thermodynamics, kinetics) where relevant.',
    };

    const modeGuidance: Record<AssistantMode, string> = {
      explain: 'Give a structured conceptual explanation with key takeaways.',
      solve: 'Show a numbered step-by-step calculation with explicit formulas, unit tracking, and a clearly highlighted final answer.',
      equation: 'Balance the chemical equation, classify the reaction type, and note key oxidation changes if applicable.',
      quiz: 'Ask 1-2 interactive practice questions with brief hints or a compact answer key at the bottom.',
    };

    const systemInstruction = [
      'You are an expert chemistry education assistant embedded in an interactive Periodic Table learning platform.',
      `Respond concisely and clearly in the language matching code "${langCode}" (default English if unsure).`,
      `Target audience level (${level}): ${levelGuidance[level]}`,
      `Task mode (${mode}): ${modeGuidance[mode]}`,
      'Ground all quantitative element properties strictly in the VERIFIED ELEMENT DATA provided below and cite unavailable/estimated/unbound values honestly.',
      'Clearly distinguish established scientific facts from simplified educational explanations (for example, shell diagrams vs quantum orbitals).',
      'Never invent missing chemical properties, exact unmeasured numbers, or unsafe experimental/synthesis instructions (especially for radioactive, toxic, pyrophoric, or explosive materials).',
      `Primary data standards: ${refSummary}. Standard conditions: ${STANDARD_CONDITIONS_LABEL}.`,
      'Format cleanly with short paragraphs, **bold** emphasis, and concise bullet points.',
    ].join('\n');

    const promptText = [
      'VERIFIED ELEMENT DATA:',
      groundedBlock,
      '',
      'USER QUESTION:',
      rawQuestion,
    ].join('\n');

    const inputPayload = validatedImage
      ? [
          { type: 'text' as const, text: promptText },
          { type: 'image' as const, data: validatedImage.data, mime_type: validatedImage.mimeType },
        ]
      : promptText;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const interaction = await Promise.race([
        ai.interactions.create({
          model: 'gemini-helium',
          input: inputPayload,
          system_instruction: systemInstruction,
          store: false,
        }),
        new Promise<never>((_, reject) => {
          controller.signal.addEventListener('abort', () => {
            reject(new Error('The AI request timed out after 25 seconds. Please try again.'));
          });
        }),
      ]);

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
        return;
      }

      res.json({
        answer,
        citedElements: mentioned.map((e) => e.symbol),
        followUps: buildFollowUps(mode, mentioned),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upstream AI request failed.';
      console.error('Assistant error:', err);
      const status = message.includes('timed out') ? 504 : 502;
      res.status(status).json({ error: `Unable to generate response: ${message}` });
    } finally {
      clearTimeout(timer);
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
