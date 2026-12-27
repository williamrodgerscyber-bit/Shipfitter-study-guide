import type { PracticeMode, ProblemSpec, StoredMistake, WorkedTwin, WorkedTwinStep } from '../types/tutor';
import { directionOf } from './problems';
import { decimalToExact32nds } from './fractionMath';
import { searchLessons } from './lessons';
import { formatFrom32nds, parseTo32nds } from './shopMath';

/* ------------------------------------------------------------------ */
/* Practice modes (help fades from Learn to Challenge)                 */
/* ------------------------------------------------------------------ */

export interface ModeConfig {
  id: PracticeMode;
  label: string;
  /** open twin = Worked Twin shown before the guess. */
  twin: 'open' | 'faded' | 'hidden';
  hints: boolean;
  desc: string;
}

export const MODES: ModeConfig[] = [
  { id: 'learn', label: 'Learn', twin: 'open', hints: true, desc: 'Teach first: Worked Twin open, full cues.' },
  { id: 'guided', label: 'Guided', twin: 'faded', hints: true, desc: 'Faded Worked Twin and step cues.' },
  { id: 'practice', label: 'Practice', twin: 'hidden', hints: true, desc: 'Your turn: hints on request, no twin.' },
  { id: 'challenge', label: 'Challenge', twin: 'hidden', hints: false, desc: 'Test ready: no hints, no twin.' },
  { id: 'review', label: 'Review', twin: 'faded', hints: true, desc: 'Practice the steps you missed.' },
];

export function modeConfig(mode: PracticeMode): ModeConfig {
  return MODES.find((m) => m.id === mode) ?? MODES[0];
}

/* ------------------------------------------------------------------ */
/* XP and stars                                                        */
/* ------------------------------------------------------------------ */

export function starsForMistakes(mistakeCount: number): number {
  if (mistakeCount <= 0) return 3;
  if (mistakeCount <= 2) return 2;
  return 1;
}

export function xpForDrill(totalSteps: number, mistakeCount: number): number {
  const base = totalSteps * 10;
  const cleanBonus = starsForMistakes(mistakeCount) * 10;
  return base + cleanBonus;
}

/* ------------------------------------------------------------------ */
/* Worked Twin (different numbers, same shop rule)                     */
/* ------------------------------------------------------------------ */

const TWIN_SPACINGS = [`3' 0"`, `5' 0"`, `2' 6"`, `6' 0"`, `4' 6"`];
const TWIN_SPACES = [4, 5, 3, 6, 2];

/**
 * Build a worked example with different numbers for the same drill shape.
 * It uses only made-up training values and the same direction rule.
 */
export function buildWorkedTwin(problem: ProblemSpec, seed: number): WorkedTwin | null {
  if (problem.datumFrame === 0 && problem.targetFrame === 0) return null;
  if (problem.datumFrame === problem.targetFrame) return null;

  const s = Math.abs(Math.floor(seed));
  const spacingLabel = TWIN_SPACINGS[s % TWIN_SPACINGS.length];
  const spacing = parseTo32nds(spacingLabel);
  if (spacing === null) return null;
  const spaces = TWIN_SPACES[s % TWIN_SPACES.length];
  const direction = directionOf(problem.datumFrame, problem.targetFrame, problem.forwardIsIncreasing);

  // Pick a datum that differs from the drill's datum and keeps the target at FR 1 or higher.
  // FWD means higher frame numbers only on classroom drawings. On the real-boat view it means lower numbers.
  const stepSign = (direction === 'FWD') === problem.forwardIsIncreasing ? 1 : -1;
  let datumFrame = 20 + ((s * 7) % 40) + spaces;
  if (datumFrame === problem.datumFrame) datumFrame += 1;
  const targetFrame = datumFrame + stepSign * spaces;
  if (targetFrame < 1) return null;

  const low = Math.min(datumFrame, targetFrame);
  const high = Math.max(datumFrame, targetFrame);
  const span = spaces * spacing;
  const spanLabel = formatFrom32nds(span);
  const rule = problem.forwardIsIncreasing
    ? 'Frame numbers increase FWD (higher FR = FWD).'
    : 'Real-boat view: frame numbers increase AFT (lower FR = FWD).';

  const byHand: WorkedTwinStep[] = [
    { label: 'Count the frame spaces', work: `Spaces = ${high} − ${low} = ${spaces}`, result: `${spaces} spaces` },
    { label: 'Write the chart spacing', work: `Spacing = ${spacingLabel}`, result: spacingLabel },
    { label: 'Multiply spaces by spacing', work: `Span = ${spaces} × ${spacingLabel}`, result: spanLabel },
    {
      label: 'Set the direction from the datum',
      work: `Offset = Span, ${direction} of FR ${datumFrame}`,
      result: `${spanLabel} ${direction}`,
    },
  ];

  const calculator: WorkedTwinStep[] = [
    { label: 'Spaces', work: `${high} − ${low} =`, result: `${spaces}` },
    { label: 'Span', work: `${spaces} × ${spacingLabel} =`, result: spanLabel },
  ];

  return {
    question: `Training twin. Datum frame FR ${datumFrame}. Mark FR ${targetFrame}. Chart spacing ${spacingLabel}. ${rule}`,
    datumFrame,
    targetFrame,
    spacingLabel,
    spaces,
    direction,
    byHand,
    calculator,
    answer: `${spanLabel} (direction ${direction} of datum FR ${datumFrame})`,
  };
}

/* ------------------------------------------------------------------ */
/* Own-words search and decimal-to-fraction                            */
/* ------------------------------------------------------------------ */

export interface DecimalFraction {
  decimal: string;
  value: number;
  ticks: number;
  fraction: string;
}

/**
 * Read a decimal inch value (0.375, .375, 0.375") and return its 32nds fraction.
 * Exact only: decimal x 32 must land on a whole tick. A value like 0.1 in (3.2 ticks)
 * returns null. It is never rounded into a scored drill.
 */
export function decimalFractionFromQuery(query: string): DecimalFraction | null {
  if (typeof query !== 'string') return null;
  const q = query.trim().replace(/\s*(in|inch|inches|")\s*$/i, '').trim();
  if (!/^\d*\.\d+$/.test(q)) return null;
  const exact = decimalToExact32nds(q);
  if (!exact) return null;
  return { decimal: q, value: Number(q), ticks: exact.ticks, fraction: exact.fraction };
}

export interface SearchCard {
  title: string;
  subtitle: string;
  body: string[];
}

export const STUDY_CARDS: Record<string, SearchCard> = {
  'safety-ppe': {
    title: 'Safety and PPE',
    subtitle: 'Before any hot work, work at height, or new task',
    body: [
      'Ask your instructor which PPE your shop requires for this task: eye protection, hearing protection, gloves, and work clothing.',
      'This app does not teach PPE rules or ship safety values. Follow your shop safety plan and your instructor.',
      'Stop and ask when a task feels unsafe. No drill is worth an injury.',
    ],
  },
  'tools-torch': {
    title: 'Tools and torch',
    subtitle: 'Cutting, heating, and power tools follow the shop procedure',
    body: [
      'Use the shop approved procedure for the torch or plasma cutter. Ask your instructor for the checklist before you practice.',
      'This app does not list torch settings, gas pressures, or tolerances. Get those from your shop and your instructor.',
      'Check the tool, the leads, and the fire watch before hot work. Follow your shop permit.',
    ],
  },
  'test-readiness': {
    title: 'Test readiness',
    subtitle: 'Use Challenge mode: no hints, no Worked Twin',
    body: [
      'Complete three drills in a row with 3 stars before test day. Challenge mode removes hints and the Worked Twin.',
      'Review mode lists the steps you missed and lets you practice them again.',
      'Say each shop rule out loud while you work. Slow and correct beats fast and wrong.',
    ],
  },
  'marking-rules': {
    title: 'Marking rules',
    subtitle: 'Paint pen, masking tape, soapstone, chalk',
    body: [
      'Real steel: use a paint pen. It writes on metal and stays where you put it.',
      'Classroom wood: use masking tape as the mark.',
      'Soapstone and chalk: use them only where your book and instructor say so.',
    ],
  },
  'sequence-rule': {
    title: 'Manufacturing before installation',
    subtitle: 'Build the piece first, then install it',
    body: [
      'Manufacturing comes first and is atomic: measure the piece, mark its identity, then your instructor checks it.',
      'Installation comes after: orient from the datum, draw the level cross yourself, then fit the piece.',
      'You cannot skip manufacturing by marking the 3D view. The tutor unlocks DO only after WRITE is verified.',
    ],
  },
  'unresolved-flagged': {
    title: 'Unresolved — UNVERIFIED (not scored)',
    subtitle: 'Not drilled, not scored, does not gate progress',
    body: [
      'RFR 77/65 is unresolved: UNVERIFIED · not scored. No drill uses it.',
      'J0039J (3 SIDES) and J0039K (2 SIDES) conflict: UNVERIFIED · not scored. No drill uses them.',
      'Real-boat frame spacing is UNVERIFIED. Boat Scale drills use a made-up 4\' 0" training spacing.',
      'Will resolves these. Until then, ask your instructor.',
    ],
  },
  'blueprint-drawer': {
    title: 'Blueprint drawer',
    subtitle: 'Manufacturing, EPL, JSI, Installation tabs',
    body: [
      'Open the Blueprint drawer from the left column. The tabs are Manufacturing, EPL, JSI, and Installation.',
      'The drawer closes back to your current step. It never shows the answer.',
      'Use it to check what a tab means, then return to THINK and WRITE.',
    ],
  },
};

export type SearchResult =
  | { kind: 'decimal'; id: string; title: string; subtitle: string; decimal: string; ticks: number; fraction: string }
  | { kind: 'lesson'; id: string; lessonId: string; title: string; subtitle: string }
  | { kind: 'drill'; id: string; problemId: string; title: string; subtitle: string }
  | { kind: 'new'; id: string; title: string; subtitle: string }
  | { kind: 'card'; id: string; title: string; subtitle: string; body: string[]; flagged?: boolean };

interface DrillEntry {
  problemId: string;
  title: string;
  subtitle: string;
  keywords: string[];
}

const DRILL_ENTRIES: DrillEntry[] = [
  {
    problemId: 'blueprint-fwd',
    title: 'Frame spacing and datum offset — blueprint',
    subtitle: 'FR 64 → FR 71 · 7 spaces · Blueprint',
    keywords: ['frame', 'frames', 'spacing', 'datum', 'offset', 'fwd', 'forward', 'blueprint', 'frame spaces', 'gaps', '71', '64'],
  },
  {
    problemId: 'compartment-aft',
    title: 'Offset AFT in the 3D compartment',
    subtitle: 'FR 52 → FR 47 · AFT · 3D view',
    keywords: ['3d', 'compartment', 'aft', 'offset', 'room', 'look', '52', '47'],
  },
  {
    problemId: 'blueprint-fraction',
    title: 'Fractional chart spacing (inches to feet)',
    subtitle: `FR 40 → FR 46 · 46 1/2" chart spacing`,
    keywords: ['fraction', 'fractions', 'inches', 'chart', 'convert', 'half', '46', '40', 'reduce'],
  },
  {
    problemId: 'boat-orient',
    title: 'Boat Scale: orient to FR 18 and draw the cross',
    subtitle: 'FR 26 → FR 18 · 8 spaces · real-boat view',
    keywords: ['boat', 'real', 'scale', 'orient', 'work', 'bulkhead', 'port', 'starboard', 'swipe', '18', '26', 'bulkheads'],
  },
];

interface CardEntry {
  cardId: string;
  keywords: string[];
}

const CARD_ENTRIES: CardEntry[] = [
  { cardId: 'safety-ppe', keywords: ['safety', 'ppe', 'gloves', 'eye', 'protection', 'hard hat', 'injury'] },
  { cardId: 'tools-torch', keywords: ['tools', 'tool', 'torch', 'plasma', 'cutting', 'cut', 'heat', 'heating', 'cutter'] },
  { cardId: 'test-readiness', keywords: ['test', 'ready', 'readiness', 'exam', 'quiz', 'score', 'stars', 'challenge'] },
  { cardId: 'marking-rules', keywords: ['mark', 'marking', 'paint', 'pen', 'tape', 'masking', 'chalk', 'soapstone', 'cross'] },
  { cardId: 'sequence-rule', keywords: ['manufacturing', 'manufacture', 'installation', 'install', 'sequence', 'order', 'before'] },
  { cardId: 'unresolved-flagged', keywords: ['unresolved', 'rfr', '77', '65', 'j0039j', 'j0039k', 'sides', 'flagged', 'not scored'] },
  { cardId: 'blueprint-drawer', keywords: ['drawer', 'epl', 'jsi', 'blueprint drawer', 'tabs', 'mfg'] },
];

function matches(keywords: string[], query: string, words: string[]): boolean {
  if (keywords.some((k) => k.includes(query))) return true;
  return words.some((w) => w.length >= 2 && keywords.some((k) => k.startsWith(w) || w.startsWith(k)));
}

/**
 * Own-words search.
 * - A decimal number (for example .375) returns a one-tap decimal → fraction drill.
 * - Words match drills and study cards (safety, torch, test readiness, marking, unresolved).
 */
export function searchWorkbench(query: string): SearchResult[] {
  const q = query.trim().toLowerCase();
  const words = q.split(/[\s,]+/).filter(Boolean);
  const results: SearchResult[] = [];

  const dec = decimalFractionFromQuery(q);
  if (dec) {
    results.push({
      kind: 'decimal',
      id: `dec-${dec.ticks}-${dec.decimal}`,
      title: `${dec.decimal} in = ${dec.ticks}/32 in${dec.fraction === `${dec.ticks}/32"` ? '' : ` = ${dec.fraction}`}`,
      subtitle: `Decimal to fraction drill · tape window · tap to start`,
      decimal: dec.decimal,
      ticks: dec.ticks,
      fraction: dec.fraction,
    });
  }

  if (!q) {
    for (const d of DRILL_ENTRIES) results.push({ kind: 'drill', id: d.problemId, ...d });
    results.push({ kind: 'new', id: 'new-drill', title: 'New drill (your own numbers)', subtitle: 'Build a frame drill with your own datum, target, and spacing' });
    results.push({ kind: 'card', id: 'safety-ppe', ...STUDY_CARDS['safety-ppe'] });
    results.push({ kind: 'card', id: 'tools-torch', ...STUDY_CARDS['tools-torch'] });
    results.push({ kind: 'card', id: 'test-readiness', ...STUDY_CARDS['test-readiness'] });
  } else {
    for (const d of DRILL_ENTRIES) {
      if (matches(d.keywords, q, words)) results.push({ kind: 'drill', id: d.problemId, ...d });
    }
    if (matches(['new', 'custom', 'build', 'own', 'numbers'], q, words)) {
      results.push({ kind: 'new', id: 'new-drill', title: 'New drill (your own numbers)', subtitle: 'Build a frame drill with your own datum, target, and spacing' });
    }
    for (const c of CARD_ENTRIES) {
      if (matches(c.keywords, q, words)) {
        const card = STUDY_CARDS[c.cardId];
        results.push({ kind: 'card', id: c.cardId, ...card, flagged: c.cardId === 'unresolved-flagged' });
      }
    }
  }

  // Lessons come from the single registry. Unresolved items never match a lesson.
  const lessonHits = q ? searchLessons(q) : searchLessons('');
  for (const lesson of lessonHits) {
    results.push({
      kind: 'lesson',
      id: `lesson-${lesson.id}`,
      lessonId: lesson.id,
      title: lesson.title,
      subtitle: `${lesson.subtitle} · ${lesson.status === 'unverified' ? 'UNVERIFIED · not scored' : 'Lesson · 5 Whys + 1 How'}`,
    });
  }
  return results.slice(0, 16);
}

/* ------------------------------------------------------------------ */
/* Saved state (this browser only)                                     */
/* ------------------------------------------------------------------ */

export interface SavedState {
  xp: number;
  stars: Record<string, number>;
  mode: PracticeMode;
  mistakes: StoredMistake[];
  lastProblemId: string | null;
  lastLessonId: string | null;
}

const STORE_KEY = 'sf-workbench-v1';

export function emptySaved(): SavedState {
  return { xp: 0, stars: {}, mode: 'learn', mistakes: [], lastProblemId: null, lastLessonId: null };
}

export function loadSaved(): SavedState {
  try {
    if (typeof localStorage === 'undefined') return emptySaved();
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return emptySaved();
    const data = JSON.parse(raw) as Partial<SavedState>;
    const mode = MODES.some((m) => m.id === data.mode) ? (data.mode as PracticeMode) : 'learn';
    return {
      xp: typeof data.xp === 'number' && data.xp >= 0 ? data.xp : 0,
      stars: data.stars && typeof data.stars === 'object' ? data.stars : {},
      mode,
      mistakes: Array.isArray(data.mistakes) ? data.mistakes.slice(-50) : [],
      lastProblemId: typeof data.lastProblemId === 'string' ? data.lastProblemId : null,
      lastLessonId: typeof data.lastLessonId === 'string' ? data.lastLessonId : null,
    };
  } catch {
    return emptySaved();
  }
}

export function saveState(state: SavedState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORE_KEY, JSON.stringify({ ...state, mistakes: state.mistakes.slice(-50) }));
  } catch {
    // Storage can be full or blocked. The tutor still works for this session.
  }
}
