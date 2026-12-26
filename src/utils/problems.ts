import type { AtomicStep, Direction, ProblemSpec, VisualKind } from '../types/tutor';
import { UNITS_PER_FOOT, formatFrom32nds, formatInchesFrom32nds, parseTo32nds } from './shopMath';

/**
 * Pilot topic: Frame Spacing & Datum Offsets.
 * All numbers are made up for training. These are not real ship drawings.
 * On every training drawing, frame numbers increase toward FWD.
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
  visual: 'blueprint' | 'compartment';
}

export function directionOf(datumFrame: number, targetFrame: number): Direction {
  return targetFrame > datumFrame ? 'FWD' : 'AFT';
}

function buildFrameSteps(input: FrameProblemInput): AtomicStep[] {
  const { datumFrame, targetFrame, spacing32nds, chartInInches, visual } = input;
  const spaces = Math.abs(targetFrame - datumFrame);
  const direction = directionOf(datumFrame, targetFrame);
  const high = Math.max(datumFrame, targetFrame);
  const low = Math.min(datumFrame, targetFrame);
  const span32 = spaces * spacing32nds;
  const inCompartment = visual === 'compartment';
  const placeWord = inCompartment ? 'in the compartment view' : 'on the blueprint';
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
    doAction: `On the drawing, tap FR ${targetFrame} ${placeWord} to confirm the far station.`,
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
      think: `The training chart gives one spacing: ${chartValue}. Type the feet with ' and the inches with ". Or type the same length in inches. Do not change the value.`,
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
    title: 'Calculate the total span',
    think: 'Multiply the number of spaces by one frame spacing. Keep the spacing in feet and inches. Tap the SPACING value on the tape to reuse it.',
    writeFormula: 'Total Span = Spaces × Spacing',
    expectedValue32nds: span32,
    unitMode: 'ft-in-32',
    doAction: `Tap the overall SPAN dimension line ${placeWord}.`,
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
    title: 'Set the offset and direction from the datum',
    think: `On this drawing, frame numbers increase FWD. FR ${targetFrame} has a ${targetFrame > datumFrame ? 'higher' : 'lower'} number than datum FR ${datumFrame}, so the mark is ${direction} of the datum. The offset length is the same as the span between the two frames.`,
    thinkCheckQuestion: {
      prompt: `On this drawing, frame numbers increase FWD. FR ${targetFrame} is in which direction from datum FR ${datumFrame}?`,
      options: ['FWD (toward higher frame numbers)', 'AFT (toward lower frame numbers)'],
      correctIndex: direction === 'FWD' ? 0 : 1,
    },
    writeFormula: offsetFormula,
    expectedValue32nds: span32,
    unitMode: 'ft-in-32',
    doAction: `Place the chalk cross on FR ${targetFrame} ${placeWord}.`,
    highlightTarget: 'offset',
    fallbackHint: `Use the SPAN value on the tape: the offset is the same length as the span from FR ${datumFrame} to FR ${targetFrame}. Then click FR ${targetFrame} to place the chalk mark.`,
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
    forwardIsIncreasing: true,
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
  const visual: VisualKind = form.visual;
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
