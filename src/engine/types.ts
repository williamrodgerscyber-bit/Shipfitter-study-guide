/** One step contract for every door: math and job doors share it. */
import type { Rational } from './rational';

export type DoorType =
  | 'math'
  | 'blueprint'
  | 'manufacturing'
  | 'installation'
  | 'spots-dots'
  | 'boat'
  | 'classroom'
  | 'test';

export type SourceStatus = 'VERIFIED' | 'UNVERIFIED';
export const ERROR_KINDS = ['recognition', 'order', 'calculator', 'arithmetic', 'blueprint', 'unit'] as const;
export type ErrorKind = (typeof ERROR_KINDS)[number];
export type SceneMode =
  | 'paper'
  | 'classroom'
  | 'boat'
  | 'blueprint'
  | 'manufacturing'
  | 'installation'
  | 'spots-dots'
  | 'ship-reference'
  | 'test';

/** math = full engine (Twin/Guided/Solo), job = walk-through scene, placeholder = waits on the book, test = Test screen. */
export type EngineKind = 'math' | 'job' | 'placeholder' | 'test';
export type HomeSection = 'math' | 'book-math' | 'job' | 'test';
export type BlankKind = 'num' | 'dec' | 'mark' | 'choice' | 'calc' | 'col';

export interface BlankFieldSpec {
  id: string;
  /** Neutral label. Never contains an answer value. */
  label: string;
  kind: BlankKind;
}

/** Registry step template: what the step is, in words, for every problem of this door. */
export interface StepTemplate {
  id: string;
  title: string;
  before_state: string;
  instruction: string;
  procedure_order: string[];
  why: string;
  blank_fields: BlankFieldSpec[];
  /** The deterministic check, in words. The code for it lives in the door's generator. */
  check: string;
  after_state: string;
  highlight_target: string;
  /** Plain-English name of the broken instruction, shown on Time-Freeze. */
  coach_broken_step: string;
  common_trap: string;
  mistake_ledger_key: string;
  /** Step only appears when the numbers need it (e.g. lining up points). */
  optional?: boolean;
  /** Step may repeat (e.g. once per column). */
  repeats?: boolean;
}

export interface DoorEntry {
  id: string;
  title: string;
  desc: string;
  aliases: string[];
  door_type: DoorType;
  section: HomeSection;
  engine: EngineKind;
  source_status: SourceStatus;
  /** True only when VERIFIED. */
  scored: boolean;
  /** Plain label shown on the door, e.g. "generic practice, method not yet verified against the book". */
  status_note: string;
  steps: StepTemplate[];
  /** Different-numbers worked example id, or null when the door has no twin yet. */
  twin_id: string | null;
  /** Taught key sequence in words, or null when the door does not use the calculator. */
  calculator_key_sequence: string | null;
  scene_mode: SceneMode;
  install_gate: boolean;
  /** Door that must be finished first (in order), or null. */
  prerequisite: string | null;
  /** Door-level ledger key (weak steps use their own step keys). */
  mistake_ledger_key: string;
  /** Source trace. Never invented: UNVERIFIED doors say so. */
  source: string;
}

export type Entries = Record<string, string>;
export type Params = Record<string, string | number>;

/* ---------- Paper (handwriting) model ---------- */

export type Cell =
  | { k: 't'; t: string; id?: string; crossBy?: string; cls?: string }
  /** Text copied from another box (e.g. the common bottom he wrote). */
  | { k: 'ref'; ref: string; id?: string; crossBy?: string }
  | { k: 'b'; id: string; crossBy?: string; wide?: boolean }
  | { k: 'f'; top: Cell; bot: Cell; id?: string }
  | { k: 'op'; t: string }
  /** Drop-the-point target: one tap button in this grid column for blank `id`. */
  | { k: 'drop'; id: string; col: number };

export interface PaperRow {
  id: string;
  cells: Cell[];
  /** grid = fixed columns (decimals), line = free row, marks = cross-out buttons. */
  kind: 'grid' | 'line' | 'marks' | 'rule';
  /** Row appears when this step is reached (Guided/Twin). Solo shows every row. */
  fromStep: number;
  label?: string;
}

/* ---------- One generated problem ---------- */

export interface BlankInst {
  id: string;
  label: string;
  kind: BlankKind;
  options?: string[];
  /** Correct entry given the entries so far (used for Skip and the Twin). */
  answer: (e: Entries) => string;
  /**
   * Values from THIS problem that a first-miss Time-Freeze must never show for this box.
   * Default: the box's own answer for num/dec boxes; nothing for marks/choices/calculator.
   * Boxes whose answer is a fixed rule constant (carry 1, fill 0) list the value that decides them instead.
   */
  leak?: (e: Entries) => string[];
  /** 'col' blanks: the grid columns he may tap (drop-the-point row). */
  cols?: number[];
}

export interface StepInst {
  id: string;
  /** Registry template id. */
  tpl: string;
  title: string;
  blanks: BlankInst[];
  /** First wrong blank id, or null when the step is right. Deterministic integer checks. */
  firstWrong: (e: Entries) => string | null;
  /** Worked action with numbers (Twin only). */
  show: (e: Entries) => string;
  /** Correct method for this one step, with its numbers (Time-Freeze only). */
  fix: (e: Entries) => string;
  /** Paper cells to spotlight besides the blanks. */
  spot: string[];
  calc?: { keys: (e: Entries) => string[]; target: (e: Entries) => Rational };
  /** Job steps: the math door this step needs. */
  needsMath?: { door: string; params: Params; label: string };
  /** Job steps: extra scene/sample text for this step. */
  note?: string;
}

export interface ProblemInst {
  doorId: string;
  params: Params;
  /** Problem in reading form ("sideways"). */
  prompt: string;
  paper: PaperRow[];
  steps: StepInst[];
  answer: string;
}
