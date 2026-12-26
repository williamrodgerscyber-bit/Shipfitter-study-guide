/** Shared types for the Shipfitter Trainer workbench. */

export type UnitMode = 'ft-in-32' | 'count' | 'degrees';
export type VisualKind = 'blueprint' | 'tape' | 'compartment' | 'boat';
export type Direction = 'FWD' | 'AFT';
export type StepPhase = 'think' | 'write' | 'do' | 'step-complete' | 'done';
export type PracticeMode = 'learn' | 'guided' | 'practice' | 'challenge' | 'review';

export interface ThinkCheckQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface AtomicStep {
  stepNumber: number;
  title: string;
  /** Mental model and trap warning shown before the calculator unlocks. */
  think: string;
  /** Optional quick rule check. The calculator stays locked until it is answered correctly. */
  thinkCheckQuestion?: ThinkCheckQuestion;
  /** Formula template written with the answer. */
  writeFormula: string;
  /** Exact target: integer 32nds for lengths, or the scaled integer for counts / degrees. */
  expectedValue32nds: number;
  unitMode: UnitMode;
  /** Physical or visual action on the left column after the math is verified. */
  doAction: string;
  /** Key that the left column spotlights for this step. */
  highlightTarget: string;
  fallbackHint: string;

  /* ---- Workbench extensions (optional, so the handoff schema stays intact) ---- */
  /** Overrides the problem visual for this step (for example, a tape-measure step). */
  visual?: VisualKind;
  /** Window start for a tape-measure step, in whole inches. */
  tapeWindowStartInches?: number;
  /** DO interaction: 'inspect' taps a named target, 'mark' places a mark on a frame. */
  doMode?: 'inspect' | 'mark';
  /** Action id the left column must return to complete the DO phase. */
  doTarget?: string;
  /** Short label used on the memory tape. */
  tapeLabel?: string;
}

export type TrapCode =
  | 'off-by-one-spaces'
  | 'feet-x10'
  | 'wrong-direction'
  | 'ruler-tick-1'
  | 'ruler-tick-2';

export interface ProblemSpec {
  id: string;
  title: string;
  tag: string;
  visual: VisualKind;
  prompt: string;
  datumFrame: number;
  targetFrame: number;
  /** One frame spacing, in 32nds. */
  spacing32nds: number;
  /** Chart notation, for example SPACING 4' 0" or SPACING 46 1/2" (inches). */
  spacingChartLabel: string;
  /** Spacing as the chart writes it (ft-in-32, or inches when chartInInches is true). */
  spacingChartValue: string;
  /** True when the chart gives the spacing in inches and it must be converted to ft-in. */
  chartInInches: boolean;
  /** True when frame numbers increase toward FWD. False on the real-boat view (they increase AFT). */
  forwardIsIncreasing: boolean;
  steps: AtomicStep[];
  /** True when the step wording came from the JIT engine and passed shop-math checks. */
  aiAuthored?: boolean;
}

export interface TapeEntry {
  id: string;
  problemId: string;
  stepNumber: number;
  label: string;
  /** 32nds for lengths; the scalar value for counts and degrees. */
  value: number;
  unitMode: UnitMode;
  display: string;
  rawExpr: string;
}

export interface MistakeInfo {
  userValue: number;
  expectedValue: number;
  rawExpr: string;
  instantFeedback: string | null;
}

export interface MistakeRecord extends MistakeInfo {
  stepNumber: number;
  trapCode: TrapCode | null;
}

export interface RemedialDrill {
  title: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  source: 'ai' | 'local';
}

export interface ChatContext {
  problemTitle: string;
  problemPrompt: string;
  step: AtomicStep;
  stepNumber: number;
  totalSteps: number;
  phase: StepPhase;
  tape: TapeEntry[];
  recentMistakes: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'instructor';
  text: string;
  source?: 'ai' | 'local';
}

/* ---------------- Worked Twin (different numbers) ---------------- */

export interface WorkedTwinStep {
  label: string;
  work: string;
  result: string;
}

export interface WorkedTwin {
  question: string;
  datumFrame: number;
  targetFrame: number;
  spacingLabel: string;
  spaces: number;
  direction: Direction;
  byHand: WorkedTwinStep[];
  calculator: WorkedTwinStep[];
  answer: string;
}

/* ---------------- Saved mistake log (for Review mode) ---------------- */

export interface StoredMistake {
  problemId: string;
  problemTitle: string;
  stepNumber: number;
  stepTitle: string;
  rawExpr: string;
  entered: string;
  expected: string;
  trapCode: TrapCode | null;
  rule: string;
  at: number;
}
