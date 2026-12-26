import type { AtomicStep, Direction, ProblemSpec, VisualKind } from '../types/tutor';
import { UNITS_PER_FOOT, formatFrom32nds, formatInchesFrom32nds, parseTo32nds } from './shopMath';

/**
 * Pilot topic: Frame Spacing & Datum Offsets.
 * All numbers are made up for training. These are not real ship drawings.
 * On the classroom drawings, frame numbers increase toward FWD.
 * On the real-boat view (Boat Scale), frame numbers increase toward AFT.
 */

interface FrameProblemInput {
  id: string;
  title: string;
  tag: string;
  prompt: string;
  datumFrame: number;
  targetFrame: number;
  spacing32nds: number;
  chartInInches: boolean;
  /** Primary visual. A conversion step can switch to the tape measure. */
  visual: 'blueprint' | 'compartment' | 'boat';
  /** True on classroom drawings (higher FR = FWD). False on the real-boat view. */
  forwardIsIncreasing?: boolean;
}

export function directionOf(datumFrame: number, targetFrame: number, forwardIsIncreasing = true): Direction {
  if (targetFrame === datumFrame) return 'FWD';
  const higher = targetFrame > datumFrame;
  return higher === forwardIsIncreasing ? 'FWD' : 'AFT';
}

export function directionRuleShort(forwardIsIncreasing: boolean): string {
  return forwardIsIncreasing
    ? 'On this drawing, frame numbers increase FWD (higher FR = FWD)'
    : 'On this real-boat view, frame numbers increase AFT (lower FR = FWD)';
}

const MARK_RULE = 'Classroom wood: masking tape. Real steel: paint pen. Soapstone or chalk only where the book says.';

function buildFrameSteps(input: FrameProblemInput): AtomicStep[] {
  const { datumFrame, targetFrame, spacing32nds, chartInInches, visual } = input;
  const forwardIsIncreasing = input.forwardIsIncreasing ?? true;
  const spaces = Math.abs(targetFrame - datumFrame);
  const direction = directionOf(datumFrame, targetFrame, forwardIsIncreasing);
  const high = Math.max(datumFrame, targetFrame);
  const low = Math.min(datumFrame, targetFrame);
  const span32 = spaces * spacing32nds;
  const inCompartment = visual === 'compartment';
  const inBoat = visual === 'boat';
  const placeWord = inCompartment ? 'in the compartment view' : inBoat ? 'in the Boat Scale view' : 'on the blueprint';
  const rule = directionRuleShort(forwardIsIncreasing);
  const spacingFtIn = formatFrom32nds(spacing32nds);
  const spacingInches = formatInchesFrom32nds(spacing32nds);
  const chartValue = chartInInches ? spacingInches : spacingFtIn;
  const tapeStart = Math.floor(spacing32nds / 32);
  const steps: AtomicStep[] = [];

  steps.push({
    stepNumber: 1,
    title: 'Count the frame spaces',
    think: `Count the gaps between the frame lines, not the lines. From datum FR ${datumFrame} to FR ${targetFrame}, each gap is one frame space. Use: Spaces = ${high} − ${low}.`,
    thinkCheckQuestion: {
      prompt: 'When you count from one frame line to another, what do you count?',
      options: [
        'The frame lines themselves',
        'The spaces (gaps) between the frame lines',
        'The web thickness of each frame',
      ],
      correctIndex: 1,
    },
    writeFormula: `Spaces = ${high} − ${low}`,
    expectedValue32nds: spaces,
    unitMode: 'count',
    doAction: inBoat
      ? `Swipe to look across the hull, then tap FR ${targetFrame} in the Boat Scale view to confirm the station.`
      : `On the drawing, tap FR ${targetFrame} ${placeWord} to confirm the far station.`,
    highlightTarget: `station:${targetFrame}`,
    fallbackHint: `Subtract the smaller frame number from the larger one: ${high} − ${low}. The number of spaces is one less than the number of frame lines you count.`,
    doMode: 'inspect',
    doTarget: `station:${targetFrame}`,
    tapeLabel: 'SPACES',
  });

  if (chartInInches) {
    steps.push({
      stepNumber: 2,
      title: 'Convert the chart spacing',
      think: `The training chart lists the spacing in inches: ${spacingInches}. The shop tape reads feet and inches. Use 12 in = 1 ft. Enter the chart value and read the result in feet and inches.`,
      writeFormula: `Spacing = ${spacingInches} → feet and inches`,
      expectedValue32nds: spacing32nds,
      unitMode: 'ft-in-32',
      doAction: `On the tape, tap the tick for ${spacingInches} (in the ${tapeStart}" to ${tapeStart + 2}" window).`,
      highlightTarget: `tick:${spacing32nds}`,
      fallbackHint: `Type ${spacingInches} in the calculator and press =. Watch how the calculator shows the same length in feet and inches.`,
      visual: 'tape',
      tapeWindowStartInches: tapeStart,
      doMode: 'inspect',
      doTarget: `tick:${spacing32nds}`,
      tapeLabel: 'SPACING',
    });
  } else {
    steps.push({
      stepNumber: 2,
      title: 'Write the spacing from the chart',
      think: `${rule}. The training chart gives one spacing: ${chartValue}. Type the feet with ' and the inches with ". Or type the same length in inches. Do not change the value.`,
      writeFormula: `Spacing = ${chartValue}`,
      expectedValue32nds: spacing32nds,
      unitMode: 'ft-in-32',
      doAction: `Tap the SPACING tag ${placeWord}.`,
      highlightTarget: 'spacing',
      fallbackHint: `Type ${chartValue} exactly: feet, then ', inches, then ". Press = to check.`,
      doMode: 'inspect',
      doTarget: 'spacing',
      tapeLabel: 'SPACING',
    });
  }

  steps.push({
    stepNumber: 3,
    title: 'Calculate the total span (piece length)',
    think: 'Multiply the number of spaces by one frame spacing. Keep the spacing in feet and inches. Tap the SPACING value on the tape to reuse it. This span is the piece length. Manufacturing comes first: measure the piece on the bench before you install it.',
    writeFormula: 'Total Span = Spaces × Spacing',
    expectedValue32nds: span32,
    unitMode: 'ft-in-32',
    doAction: inBoat
      ? 'Tap the overall SPAN band in the Boat Scale view to confirm the piece length before manufacturing.'
      : `Tap the overall SPAN dimension line ${placeWord}.`,
    highlightTarget: 'span',
    fallbackHint: 'Type the number of spaces, press ×, then tap the SPACING value on the tape. Press = to check your units.',
    doMode: 'inspect',
    doTarget: 'span',
    tapeLabel: 'SPAN',
  });

  const offsetFormula =
    targetFrame > datumFrame
      ? 'Offset = (Target FR − Datum FR) × Spacing'
      : 'Offset = (Datum FR − Target FR) × Spacing';

  steps.push({
    stepNumber: 4,
    title: inBoat ? 'Install the mark: set offset and direction' : 'Set the offset and direction from the datum',
    think: `${rule}. FR ${targetFrame} has a ${targetFrame > datumFrame ? 'higher' : 'lower'} number than datum FR ${datumFrame}, so the mark is ${direction} of the datum. The offset length is the same as the span between the two frames. Install only after the piece is manufactured.`,
    thinkCheckQuestion: {
      prompt: 'Frame numbers follow the rule above. In which direction from the datum is the target frame?',
      options: ['FWD (forward, toward the bow)', 'AFT (aft, toward the stern)'],
      correctIndex: direction === 'FWD' ? 0 : 1,
    },
    writeFormula: offsetFormula,
    expectedValue32nds: span32,
    unitMode: 'ft-in-32',
    doAction: inBoat
      ? `Zoom in to Work mode. Draw the level cross yourself on FR ${targetFrame} in the Boat Scale view (no ghost, no target). ${MARK_RULE}`
      : `Place the mark on FR ${targetFrame} ${placeWord}. ${MARK_RULE}`,
    highlightTarget: 'offset',
    fallbackHint: `Use the SPAN value on the tape: the offset is the same length as the span from FR ${datumFrame} to FR ${targetFrame}. Then click FR ${targetFrame} to place the mark.`,
    doMode: 'mark',
    doTarget: `mark:${targetFrame}`,
    tapeLabel: 'OFFSET',
  });

  return steps;
}

function makeProblem(input: FrameProblemInput & { spacingChartLabel: string }): ProblemSpec {
  const spacingFtIn = formatFrom32nds(input.spacing32nds);
  return {
    id: input.id,
    title: input.title,
    tag: input.tag,
    visual: input.visual,
    prompt: input.prompt,
    datumFrame: input.datumFrame,
    targetFrame: input.targetFrame,
    spacing32nds: input.spacing32nds,
    spacingChartLabel: input.spacingChartLabel,
    spacingChartValue: input.chartInInches ? formatInchesFrom32nds(input.spacing32nds) : spacingFtIn,
    chartInInches: input.chartInInches,
    forwardIsIncreasing: input.forwardIsIncreasing ?? true,
    steps: buildFrameSteps(input),
  };
}

const SPACING_4FT = 4 * UNITS_PER_FOOT;
const SPACING_FRACTIONAL = parseTo32nds('46 1/2"') as number; // 3' 10 1/2"

export const PRESET_PROBLEMS: ProblemSpec[] = [
  makeProblem({
    id: 'blueprint-fwd',
    title: 'Blueprint: Frame Spacing & Datum Offset',
    tag: 'Blueprint',
    visual: 'blueprint',
    datumFrame: 64,
    targetFrame: 71,
    spacing32nds: SPACING_4FT,
    chartInInches: false,
    spacingChartLabel: `SPACING 4' 0"`,
    prompt: `Training blueprint. Datum frame FR 64. Lay out the frame line at FR 71. The training chart lists 4' 0" between frames. Frame numbers increase FWD.`,
  }),
  makeProblem({
    id: 'compartment-aft',
    title: '3D Compartment: Offset AFT',
    tag: '3D view',
    visual: 'compartment',
    datumFrame: 52,
    targetFrame: 47,
    spacing32nds: SPACING_4FT,
    chartInInches: false,
    spacingChartLabel: `SPACING 4' 0"`,
    prompt: `First-person compartment view. Datum frame FR 52 is marked on the overhead. Mark FR 47. The training chart lists 4' 0" between frames. Frame numbers increase FWD.`,
  }),
  makeProblem({
    id: 'blueprint-fraction',
    title: 'Blueprint: Fractional Chart Spacing',
    tag: 'Fractions',
    visual: 'blueprint',
    datumFrame: 40,
    targetFrame: 46,
    spacing32nds: SPACING_FRACTIONAL,
    chartInInches: true,
    spacingChartLabel: `SPACING 46 1/2" (chart, inches)`,
    prompt: `Training blueprint. Datum frame FR 40. Lay out the frame line at FR 46. The training chart lists the spacing as 46 1/2" in inches. Frame numbers increase FWD.`,
  }),
  makeProblem({
    id: 'boat-orient',
    title: 'Boat Scale: Orient to FR 18 and Draw the Cross',
    tag: 'Boat Scale',
    visual: 'boat',
    datumFrame: 26,
    targetFrame: 18,
    spacing32nds: SPACING_4FT,
    chartInInches: false,
    forwardIsIncreasing: false,
    spacingChartLabel: `SPACING 4' 0" (made-up training)`,
    prompt: `Real-boat scale view. Datum frame FR 26 is marked on the hull. FR 18 is FWD of FR 26. Real boat frame spacing is not verified, so this drill uses a made-up training spacing of 4' 0". Swipe to look, orient to FR 18, then zoom in to Work mode and draw the cross yourself.`,
  }),
];

/* ------------------------------------------------------------------ */
/* Optional custom frame problem (used by the JIT step generator)      */
/* ------------------------------------------------------------------ */

export const CUSTOM_MAX_SPACES = 12;

export interface CustomDrillForm {
  datumFrame: string;
  targetFrame: string;
  spacingText: string;
  visual: 'blueprint' | 'compartment';
}

export type CustomDrillResult = { ok: true; problem: ProblemSpec } | { ok: false; error: string };

export function buildCustomFrameProblem(form: CustomDrillForm): CustomDrillResult {
  const datumFrame = Number(form.datumFrame.trim());
  const targetFrame = Number(form.targetFrame.trim());
  if (!Number.isInteger(datumFrame) || !Number.isInteger(targetFrame)) {
    return { ok: false, error: 'Frame numbers must be whole numbers.' };
  }
  if (datumFrame < 1 || targetFrame < 1 || datumFrame > 999 || targetFrame > 999) {
    return { ok: false, error: 'Use frame numbers from 1 to 999.' };
  }
  if (datumFrame === targetFrame) {
    return { ok: false, error: 'Datum frame and target frame must be different.' };
  }
  const spaces = Math.abs(targetFrame - datumFrame);
  if (spaces > CUSTOM_MAX_SPACES) {
    return { ok: false, error: `Use ${CUSTOM_MAX_SPACES} spaces or fewer so the drawing stays readable.` };
  }
  const spacing32nds = parseTo32nds(form.spacingText);
  if (spacing32nds === null) {
    return { ok: false, error: `Spacing not recognized. Try 4' 0" or 46 1/2".` };
  }
  if (spacing32nds < 32 || spacing32nds > 12 * UNITS_PER_FOOT) {
    return { ok: false, error: `Use a spacing from 1" to 12' 0".` };
  }
  const spacingFtIn = formatFrom32nds(spacing32nds);
  const visual: 'blueprint' | 'compartment' = form.visual;
  const viewName = visual === 'compartment' ? 'compartment view' : 'blueprint';
  const problem = makeProblem({
    id: `custom-${datumFrame}-${targetFrame}-${spacing32nds}`,
    title: `Custom Drill: FR ${datumFrame} → FR ${targetFrame}`,
    tag: 'Custom',
    visual,
    datumFrame,
    targetFrame,
    spacing32nds,
    chartInInches: false,
    spacingChartLabel: `SPACING ${spacingFtIn}`,
    prompt: `Training ${viewName}. Datum frame FR ${datumFrame}. Mark FR ${targetFrame}. The training chart lists ${spacingFtIn} between frames. Frame numbers increase FWD.`,
  });
  return { ok: true, problem };
}

/* ------------------------------------------------------------------ */
/* Decimal inch to fraction drill (tape measure, 32nds)                */
/* ------------------------------------------------------------------ */

export function buildDecimalFractionProblem(decimal: string, ticks: number): ProblemSpec | null {
  if (!Number.isInteger(ticks) || ticks < 1 || ticks > 24 * 32) return null;
  const fraction = formatInchesFrom32nds(ticks);
  const windowStart = Math.floor(ticks / 32);
  const windowText = `${windowStart}" to ${windowStart + 2}"`;

  const steps: AtomicStep[] = [
    {
      stepNumber: 1,
      title: 'Change the decimal to 32nds',
      think: `1 inch = 32 small ticks on the shop tape. Multiply the decimal by 32 to count the ticks. ${decimal} × 32 = number of 32nds.`,
      thinkCheckQuestion: {
        prompt: 'How do you change a decimal inch to 32nds of an inch?',
        options: ['Multiply by 32', 'Divide by 32', 'Multiply by 12'],
        correctIndex: 0,
      },
      writeFormula: `Ticks = ${decimal} × 32`,
      expectedValue32nds: ticks,
      unitMode: 'count',
      doAction: `On the tape, tap the tick for ${fraction} in the ${windowText} window.`,
      highlightTarget: `tick:${ticks}`,
      fallbackHint: `Type ${decimal} × 32 and press =. The result is the number of 1/32" ticks.`,
      visual: 'tape',
      tapeWindowStartInches: windowStart,
      doMode: 'inspect',
      doTarget: `tick:${ticks}`,
      tapeLabel: 'TICKS',
    },
    {
      stepNumber: 2,
      title: 'Write the fraction in lowest terms',
      think: `Write the ticks as a fraction of an inch: ${ticks}/32. Reduce it by dividing the top and the bottom by the same number. Each small tick is 1/32 in.`,
      writeFormula: `${ticks}/32 = ?`,
      expectedValue32nds: ticks,
      unitMode: 'ft-in-32',
      doAction: `Tap the ${fraction} tick again to confirm the reading on the tape.`,
      highlightTarget: `tick:${ticks}`,
      fallbackHint: `Type ${ticks}/32" and press =. The calculator reduces the fraction for you.`,
      visual: 'tape',
      tapeWindowStartInches: windowStart,
      doMode: 'inspect',
      doTarget: `tick:${ticks}`,
      tapeLabel: 'FRACTION',
    },
  ];

  return {
    id: `decimal-${ticks}-${decimal}`,
    title: `Decimal → Fraction: ${decimal} in`,
    tag: 'Fractions',
    visual: 'tape',
    prompt: `Training tape. Change ${decimal} inches to a fraction of an inch with ticks of 1/32, then reduce it.`,
    datumFrame: 0,
    targetFrame: 0,
    spacing32nds: 32,
    spacingChartLabel: '—',
    spacingChartValue: '—',
    chartInInches: false,
    forwardIsIncreasing: true,
    steps,
  };
}
