import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { calcInit, calcPress, runMatches, type CalcState } from '../engine/basicCalc';
import { firstMissFreeze, revealValue } from '../engine/freeze';
import { classifyErrorKind, ERROR_KIND_DESCRIPTIONS, ERROR_KIND_LABELS } from '../engine/errorKinds';
import { HintLadder } from './HintLadder';
import { buildProblem, freshParams, MATH_IMPLS, solvedEntries, jobPracticeParams, jobPracticeMatches, pendingCalculatorStep } from '../engine/mathDoors';
import { isScored } from '../engine/registry';
import { newDraft, type DoorSave, type Draft, type Mastery, type Stage } from '../engine/storage';
import type { DoorEntry, Entries, Params, ProblemInst, StepTemplate } from '../engine/types';
import type { Cell, PaperRow } from '../engine/types';
import { analyzeFeetInches } from '../engine/mathDoors';
import { MathCockpitShell } from './MathCockpitShell';
import { Calculator, KeySequence } from './Calculator';
import { BlueprintDrawer, BottomSheet, CheatPanel, Checklist, Coach, DoorHeader, InstructionCard, StepBar, TeachPanel, type SheetTab } from './CockpitParts';
import { Paper, type BlankView } from './Paper';
import { SceneViewer } from './Scenes';

export interface MathCockpitProps {
  door: DoorEntry;
  mode: 'study' | 'test' | 'jump';
  save?: DoorSave | null;
  /** Initial stage/step from the URL on refresh or a shared link. */
  initialRoute?: { stage?: Stage; step?: number } | null;
  /** Report the exact stage and step so the URL stays shareable. */
  onRoute?: (r: { stage: Stage; step: number }) => void;
  fixedParams?: Params;
  originalJobParams?: Params;
  jumpDraft?: Draft | null;
  jumpLabel?: string;
  help: number;
  ledger: Record<string, number>;
  mastery?: Mastery;
  onSave?: (s: DoorSave) => void;
  onJumpDraft?: (d: Draft) => void;
  onReturn?: () => void;
  onIssue: (ledgerKey: string) => void;
  onRep?: (clean: boolean) => void;
  onTestDone?: (clean: boolean) => void;
  onHome: () => void;
}

/** First step that owns each box (a box can be reopened by a later step, e.g. fill zeros). */
function blankStepMap(inst: ProblemInst): Map<string, number> {
  const m = new Map<string, number>();
  inst.steps.forEach((s, i) => s.blanks.forEach((b) => (m.has(b.id) ? undefined : m.set(b.id, i))));
  return m;
}
/** Every step that writes in each box. */
function blankStepsAll(inst: ProblemInst): Map<string, number[]> {
  const m = new Map<string, number[]>();
  inst.steps.forEach((s, i) => s.blanks.forEach((b) => m.set(b.id, [...(m.get(b.id) ?? []), i])));
  return m;
}
const stepHas = (inst: ProblemInst, i: number, id: string) => !!inst.steps[i]?.blanks.some((b) => b.id === id);

/** Adding Decimals cockpit method checklist. Short UI labels for the VERIFIED method steps. */
const DEC_ADD_METHOD = ['Line up points.', 'Fill zero.', 'Add columns.', 'Drop point straight down.', 'Reverse-check.'];

function decAddPhase(tplId: string): number {
  if (tplId === 'pad') return 1;
  if (tplId === 'add-col' || tplId === 'carry') return 2;
  if (tplId === 'point') return 3;
  if (tplId === 'calc') return 4;
  return 0;
}

function decAddSpotlight(tplId: string): string {
  if (tplId === 'pad') return 'FILL THE ZERO';
  if (tplId === 'add-col') return 'COLUMN DIGITS';
  if (tplId === 'carry') return 'CARRY BOX';
  if (tplId === 'point') return 'POINT COLUMN';
  if (tplId === 'calc') return 'REVERSE-CHECK';
  return 'POINT COLUMN';
}

function decAddLead(tplId: string): string {
  if (tplId === 'pad') return 'Line the points up first. Fill the empty place with zero.';
  if (tplId === 'add-col') return 'Work right to left. Add the column and write only the ones digit.';
  if (tplId === 'carry') return 'Total 10 or more? Carry 1 to the next column left. Under 10? Leave it empty.';
  if (tplId === 'point') return 'Drop the point straight down, under the lined-up points.';
  if (tplId === 'calc') return 'Reverse-check: answer minus the second number equals the first.';
  return 'Line the points up first. Ones under ones. Tenths under tenths.';
}

function decAddFrozenLead(stepId: string): string {
  if (stepId === 'pad') return 'Check the empty place. Fill the zero before you add the column.';
  if (stepId.startsWith('add') || stepId.startsWith('carry') || stepId === 'point') {
    return 'Check your column carry. The decimal points must drop straight down.';
  }
  if (stepId === 'calc') return 'Reverse-check: answer minus the second number equals the first.';
  return 'Check the lining up. Ones under ones, tenths under tenths.';
}

/** Time-Freeze body. First miss: method + different-numbers example, never this box's value. Second miss: reveal. */
function FreezeView({ door, inst, frozen, entries }: { door: DoorEntry; inst: ProblemInst; frozen: NonNullable<Draft['frozen']>; entries: Entries }) {
  const step = inst.steps[frozen.step];
  const head = `Step ${frozen.step + 1} of ${inst.steps.length} · ${step.title}.`;
  const errorKind = frozen.kind ?? 'arithmetic';
  const errorLabel = `${ERROR_KIND_LABELS[errorKind]} — ${ERROR_KIND_DESCRIPTIONS[errorKind]}`;
  if (frozen.reveal) {
    return (
      <Coach kind="bad" title="Time-Freeze · second miss">
        <span className="ck-freeze-head" data-testid="freeze-head">{head}</span>
        <span className="ck-error-kind" data-testid="error-kind" data-error-kind={errorKind}>{`Error kind: ${errorLabel}`}</span>
        <span className="ck-freeze-line" data-testid="freeze-body" data-reveal="true">
          {`Second miss on this box, so here it is. Correct value: ${revealValue(step, frozen.blank, entries)}. ${step.fix(entries)}`}
        </span>
        <span className="ck-freeze-line">Now do a fresh rep of this skill with new numbers.</span>
      </Coach>
    );
  }
  const f = firstMissFreeze(door, inst, frozen.step, frozen.blank, entries);
  return (
    <Coach kind="bad" title="Time-Freeze">
      <span className="ck-freeze-head" data-testid="freeze-head">{head}</span>
      <span className="ck-error-kind" data-testid="error-kind" data-error-kind={errorKind}>{`Error kind: ${errorLabel}`}</span>
      <span data-testid="freeze-body" data-reveal="false">
        <span className="ck-freeze-line">{`Broken: ${f.broken}`}</span>
        <span className="ck-freeze-line">{`Method: ${f.method}`}</span>
        {f.examples.map((x, i) => (
          <span key={i} className="ck-freeze-ex" data-testid="freeze-example">{`Example with different numbers (${x.prompt}): ${x.text}`}</span>
        ))}
        <span className="ck-freeze-line">Only the red box was cleared when you tap Retry. Work this step again yourself.</span>
      </span>
    </Coach>
  );
}

/** Show fraction prompts as a stacked chalk fraction, not a flat "3/8". */
function PromptText({ text }: { text: string }) {
  const parts = text.split(/(\d+\/\d+)/g);
  return (
    <>
      {parts.map((p, i) => {
        const m = /^(\d+)\/(\d+)$/.exec(p);
        if (!m) return <span key={i}>{p}</span>;
        return (
          <span key={i} className="pp-frac pp-prompt-frac">
            <span>{m[1]}</span>
            <span className="pp-slash" aria-hidden="true" />
            <span>{m[2]}</span>
          </span>
        );
      })}
    </>
  );
}

function nextSeed(seed: number): number {
  return (Math.imul(seed || 1, 1103515245) + 12345) >>> 0;
}

/** Clamp a guided draft to the step number in the URL (1-based), when one is present. */
function withRouteStep(d: Draft, step?: number): Draft {
  if (!step || !Number.isFinite(step)) return d;
  const idx = Math.max(0, Math.min(d.done.length - 1, step - 1));
  return idx === d.step ? d : { ...d, step: idx };
}


type ProcedureDetail = 'Simple' | 'Detailed' | 'Explain Why';
type ProcedureMode = 'Teach Me' | 'Help Me';
type ProcedureStep = {
  id: string;
  title: string;
  simple: string;
  detailed: string[];
  why: string;
};
type ProcedureExample = { label: string; inst: ProblemInst; original?: string };

function ProcedureButtons<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void;
}) {
  return <div role="group" aria-label={label} className="sf-tabs" style={{ margin: "8px 0" }}>
    {options.map(option => <button key={option} type="button"
      style={{ flex: "1 1 auto" }} className={`sf-btn sf-btn-small ${value === option ? 'sf-btn-accent' : 'sf-btn-ghost'}`}
      aria-pressed={value === option} onClick={() => onChange(option)}>{option}</button>)}
  </div>;
}

function ProcedureInstruction({ item, detail }: { item: ProcedureStep; detail: ProcedureDetail }) {
  return <>
    <p className="ck-do">{item.simple}</p>
    {detail !== 'Simple' && <ul className="ck-order" style={{ listStyle: "disc" }}>{item.detailed.map(line => <li key={line}>{line}</li>)}</ul>}
    {detail === 'Explain Why' && <p className="ck-note"><strong>Why:</strong> {item.why}</p>}
  </>;
}

/** A learner-facing manual is read-only: no draft, grading, ledger, XP, or mastery writes. */
function ProcedureManual({ door, source, steps, examples, renderExample, onHome, onPractice }: {
  door: DoorEntry;
  source: string;
  steps: ProcedureStep[];
  examples: ProcedureExample[];
  renderExample: (example: ProcedureExample, step: ProcedureStep) => ReactNode;
  onHome: () => void;
  onPractice: () => void;
}) {
  const [mode, setMode] = useState<ProcedureMode>('Help Me');
  const [detail, setDetail] = useState<ProcedureDetail>('Simple');
  const [step, setStep] = useState(0);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [calc, setCalc] = useState<CalcState>(calcInit);
  const current = steps[step];
  return <section className="ck-page" data-testid="feet-procedure-manual" data-door={door.id}>
    <header className="ck-card">
      <button type="button" className="ck-homelink" onClick={onHome}>← Home</button>
      <h1 className="ck-skill">{door.title}</h1>
      <p className="ck-small">Procedure Manual · Pen, paper and calculator</p>
      <ProcedureButtons label="Learning mode" options={['Teach Me', 'Help Me'] as const} value={mode} onChange={next => { setMode(next); window.scrollTo(0, 0); }} />
      <ProcedureButtons label="Instruction detail" options={['Simple', 'Detailed', 'Explain Why'] as const} value={detail} onChange={setDetail} />
    </header>
    {mode === 'Teach Me' ? <>
      <section className="ck-card">
        <label className="ck-sub" style={{ display: "block" }} htmlFor="procedure-example">Demonstration</label>
        <select id="procedure-example" className="sf-btn sf-btn-ghost" style={{ width: "100%" }} value={exampleIndex}
          onChange={event => { setExampleIndex(Number(event.target.value)); setStep(0); setCalc(calcInit()); }}>
          {examples.map((example, index) => <option key={example.label} value={index}>{example.label}</option>)}
        </select>
        <StepBar index={step} total={steps.length} title={current.title} done={[]} />
        <div data-testid="procedure-step" data-step-id={current.id}>
          {renderExample(examples[exampleIndex], current)}
          <ProcedureInstruction item={current} detail={detail} />
        </div>
        <div className="ck-nav" style={{ gridTemplateColumns: "1fr 1fr", paddingBottom: "env(safe-area-inset-bottom, 0px)" }} role="group" aria-label="Teaching steps">
          <button type="button" className="sf-btn sf-btn-ghost" disabled={step === 0}
            onClick={() => { setStep(s => s - 1); setCalc(calcInit()); }}>← Back</button>
          <button type="button" className="sf-btn sf-btn-accent"
            onClick={() => { if (step === steps.length - 1) setMode('Help Me'); else setStep(s => s + 1); setCalc(calcInit()); }}>
            {step === steps.length - 1 ? 'Open Help Me' : 'Next step →'}
          </button>
        </div>
      </section>
      {current.id.startsWith('calculator-') && <section className="ck-card">
        <Calculator state={calc} onPress={key => setCalc(previous => calcPress(previous, key))} collapsible />
      </section>}
    </> : <>
      <section className="ck-card" aria-label="Order of operations">
        <h2>Order of operations</h2>
        <ol style={{ listStyle: "decimal", paddingInlineStart: "1.4rem", margin: 0 }}>
          {steps.map((item, index) => <li key={item.id} style={{ borderBottom: index === steps.length - 1 ? "none" : "1px solid var(--sf-line)", paddingBlock: 10 }}>
            <strong>{item.title}</strong><ProcedureInstruction item={item} detail={detail} />
            <button type="button" className="sf-btn sf-btn-small sf-btn-ghost"
              onClick={() => { setStep(index); setMode('Teach Me'); setCalc(calcInit()); window.scrollTo(0, 0); }}>Show this step</button>
          </li>)}
        </ol>
      </section>
      <section className="ck-card"><Calculator state={calc} onPress={key => setCalc(previous => calcPress(previous, key))} collapsible /></section>
    </>}
    <section className="ck-card">
      <p className="ck-small">{source}</p>
      <button type="button" className="sf-btn sf-btn-ghost ck-wide" onClick={onPractice}>Open existing practice (optional)</button>
    </section>
  </section>;
}

/** Book order: exchange feet for inches when the entire inch amount is short,
 * then apply decimal place-value borrowing. The exact engine computes the
 * same two exchanges by accounting for the tenths borrow first. */
function feetProcedureSteps(door: DoorEntry): ProcedureStep[] {
  const verified = (id: string) => door.steps.find(step => step.id === id)!;
  const fromRegistry = (id: string, title: string, simple: string, detailed?: string[]): ProcedureStep => {
    const tpl = verified(id);
    return { id, title, simple, detailed: detailed ?? tpl.procedure_order, why: tpl.why };
  };
  return [
    { id: 'recognize', title: 'Set up the subtraction',
      simple: 'Copy the first length above the second; do not swap them. Line up feet, inches and decimal points. Regroup each 12 inches as 1 foot first; use 0 ft for inches-only inputs. If the first total is smaller, stop: this method is for nonnegative lengths.',
      detailed: ['Keep the given subtraction order; do not swap the lengths.', 'Write 0 ft if a measurement is only inches. Fill missing tenths with 0.', 'Regroup each full 12 inches into 1 foot before starting. If the first total length is smaller, this nonnegative method does not apply.'],
      why: 'The minus sign tells you which length to take away. Regrouping changes the writing, not the length.' },
    fromRegistry('borrow-foot', 'Check whether to borrow 1 foot',
      'Compare the full inch amounts. If top inches are smaller, subtract 1 from top feet and add 12 to top inches. Otherwise leave them alone.',
      ['Compare inches including their decimal parts.', 'Cross out the old top feet and write one less; cross out the old whole inches and write twelve more.', 'Keep the bottom measurement unchanged.']),
    fromRegistry('borrow-tenths', 'Check whether to borrow 1 inch',
      'If top tenths are smaller, subtract 1 from the adjusted top whole inches and add 10 to top tenths. Otherwise do not borrow.',
      ['Compare the digits after the decimal point.', 'If you already borrowed a foot, use the new whole-inch number.', 'This is a different exchange: 1 inch = 10 tenths, not 12.']),
    fromRegistry('subtract-tenths', 'Subtract tenths', 'Subtract bottom tenths from the adjusted top tenths. Write the digit.'),
    fromRegistry('subtract-inches', 'Subtract whole inches', 'Subtract bottom whole inches from the adjusted top whole inches.',
      ['Use the top whole-inch number after both possible exchanges.', 'Subtract the bottom whole inches.', 'Write the answer to the left of the decimal point.']),
    fromRegistry('subtract-feet', 'Subtract feet', 'Subtract bottom feet from the adjusted top feet. Write the complete answer.',
      ['Use the top feet remaining after any foot borrow.', 'Subtract the bottom feet.', 'Keep feet and inches labeled. Final inches must be less than 12.']),
    { id: 'add-back', title: 'Verify by adding back',
      simple: 'Add your answer to the original bottom length. It must equal the original top length.',
      detailed: ['Add tenths; regroup 10 tenths as 1 inch if needed.', 'Add whole inches and any inch carried. Regroup 12 inches as 1 foot if needed.', 'Add feet and compare with the original first length (equivalent units are fine).'],
      why: 'Addition undoes subtraction. It catches a missed borrow or incorrect unit conversion.' },
    fromRegistry('calculator-top', 'Calculator: first length',
      'Press Clear, first feet × 12 + first inches =. Write total inches A.'),
    fromRegistry('calculator-bottom', 'Calculator: second length',
      'Press Clear, second feet × 12 + second inches =. Write total inches B.'),
    fromRegistry('calculator-result', 'Calculator: subtract totals',
      'Press Clear, A − B =. Write result R in total inches. Compare with your by-hand answer converted to inches.'),
    { id: 'calculator-convert', title: 'Calculator: convert back and check',
      simple: 'Divide result R by 12. Keep only whole feet F; remaining inches = R − (F × 12). Add R + B and check against A.',
      detailed: ['Clear, enter total inches R ÷ 12 =. Write the whole-number part F; do not round up.', 'Clear, enter F × 12 =. Record the product P. Clear, enter R − P = for the remaining inches.', 'Keep the original total R on paper. Clear, enter R + B = and confirm A.'],
      why: 'The quotient counts full feet; the remainder is still inches. Adding the second length back checks the original subtraction.' },
  ];
}

const feetExample = (label: string, topFeet: number, topInches: number, topTenths: number,
  bottomFeet: number, bottomInches: number, bottomTenths: number, original?: string): ProcedureExample => ({
  label, original, inst: buildProblem('sub-ft-in', { operation: '-', topFeet, topInches, topTenths, bottomFeet, bottomInches, bottomTenths }),
});
const feetProcedureExamples = [
  feetExample('Double borrowing', 8, 0, 2, 3, 7, 6),
  feetExample('No borrowing', 5, 9, 0, 2, 8, 0),
  feetExample('Borrow a foot only', 5, 3, 0, 2, 8, 0),
  feetExample('Borrow 10 tenths only', 6, 9, 2, 2, 4, 7),
  feetExample('Regroup inches first', 2, 5, 4, 1, 1, 2, '29.4 in − 13.2 in'),
];

function FeetProcedureVisual({ example, step }: { example: ProcedureExample; step: ProcedureStep }) {
  const { inst } = example;
  const p = analyzeFeetInches(inst.params)!;
  const stages = ['recognize', 'borrow-foot', 'borrow-tenths', 'subtract-tenths', 'subtract-inches', 'subtract-feet', 'add-back'];
  const index = stages.indexOf(step.id);
  const phase = index < 0 ? stages.length : index;
  const cell = (value: string | number, id?: string, crossBy?: string): Cell => ({ k: 't', t: String(value), id, crossBy });
  const row = (id: string, fromStep: number, cells: Cell[]): PaperRow => ({ id, kind: 'grid', fromStep, cells });
  const adjustedFeet = p.topFeet - p.inchesBorrow;
  const footInches = p.topInches + p.inchesBorrow * 12;
  const adjustedInches = footInches - p.tenthsBorrow;
  const adjustedTenths = p.topTenths + p.tenthsBorrow * 10;
  const footDone = phase >= 1 && p.inchesBorrow === 1;
  const tenthDone = phase >= 2 && p.tenthsBorrow === 1;
  const entries = solvedEntries(inst);
  const amount = (tenths: number) => (tenths / 10).toFixed(1);
  const paper: PaperRow[] = [
    row('manual-head', 0, [cell(''), cell('ft'), cell('in'), cell(''), cell('0.1')]),
    row('manual-inch', 0, [cell(''), cell(''), cell(tenthDone ? adjustedInches : ''), cell(''), cell(tenthDone ? adjustedTenths : '')]),
    row('manual-foot', 0, [cell(''), cell(footDone ? adjustedFeet : ''), cell(footDone ? footInches : '', undefined, 'borrowTenths'), cell(''), cell('')]),
    row('manual-top', 0, [cell(''), cell(p.topFeet, 'top-feet', 'borrowFoot'),
      cell(p.topInches, 'top-inches', 'borrowInches'), cell('.'), cell(p.topTenths, 'top-tenths', 'borrowTenths')]),
    row('manual-bottom', 0, [cell('−'), cell(p.bottomFeet, 'bottom-feet'), cell(p.bottomInches, 'bottom-inches'), cell('.'), cell(p.bottomTenths, 'bottom-tenths')]),
    { id: 'manual-rule', kind: 'rule', fromStep: 0, cells: [] },
    row('manual-result', 0, [cell('='), cell(phase >= 5 ? entries.feetResult : '—', 'result-feet'),
      cell(phase >= 4 ? entries.inchesResult : '—', 'result-inches'), cell('.'), cell(phase >= 3 ? entries.tenthsResult : '—', 'result-tenths')]),
  ];
  const spots: Record<string, string[]> = {
    'borrow-foot': ['top-inches', 'bottom-inches'],
    'borrow-tenths': ['top-tenths', 'bottom-tenths'],
    'subtract-tenths': ['result-tenths'], 'subtract-inches': ['result-inches'], 'subtract-feet': ['result-feet'],
  };
  const calcStep = inst.steps.find(s => s.id === step.id);
  let explanation: ReactNode = null;
  if (step.id === 'recognize') explanation = example.original
    ? <p>{example.original} — regroup full feet first: {inst.prompt}.</p>
    : <p>Copy this new example onto paper: {inst.prompt}.</p>;
  if (step.id === 'borrow-foot') explanation = <p>{p.topInches}.{p.topTenths} in is {p.inchesBorrow ? 'less than' : 'at least'} {p.bottomInches}.{p.bottomTenths} in.
    {p.inchesBorrow ? ` Exchange 1 ft: ${p.topFeet} − 1 = ${adjustedFeet} ft; ${p.topInches} + 12 = ${footInches} whole inches.` : ' No foot borrow.'}</p>;
  if (step.id === 'borrow-tenths') explanation = <p>{p.topTenths} tenths is {p.tenthsBorrow ? 'less than' : 'at least'} {p.bottomTenths} tenths.
    {p.tenthsBorrow ? ` Exchange 1 in: ${footInches} − 1 = ${adjustedInches} whole inches; ${p.topTenths} + 10 = ${adjustedTenths} tenths.` : ' No decimal borrow.'}</p>;
  if (step.id === 'subtract-tenths' || step.id === 'subtract-inches' || step.id === 'subtract-feet') explanation = <p>{calcStep?.show(entries)}</p>;
  if (step.id === 'add-back') {
    const addition = buildProblem('add-ft-in', { operation: '+', topFeet: p.feetResult, topInches: p.inchesResult, topTenths: p.tenthsResult,
      bottomFeet: p.bottomFeet, bottomInches: p.bottomInches, bottomTenths: p.bottomTenths });
    explanation = <p>{addition.prompt} = {addition.answer}. This equals the original top length.</p>;
  }
  if (calcStep?.calc) explanation = <><div className="kq" aria-label="Calculator example key order">
    <strong className="kq-label">Clear, then press:</strong>
    <div className="kq-keys">{calcStep.calc.keys(entries).map((key, i) => <span className="kq-key" key={i}>{key}</span>)}</div>
    </div><p>{calcStep.show(entries)}</p></>;
  if (step.id === 'calculator-convert') explanation = <p>{amount(p.resultTotalTenths)} ÷ 12 → {p.feetResult} whole ft.
    {' '}{amount(p.resultTotalTenths)} − ({p.feetResult} × 12) = {p.inchesResult}.{p.tenthsResult} in.
    {' '}Add back: {amount(p.resultTotalTenths)} + {amount(p.bottomTotalTenths)} = {amount(p.topTotalTenths)} in.</p>;
  return <div className="ck-reading" data-testid="procedure-diagram">
    <Paper inst={{ ...inst, paper }} entries={{ borrowFoot: footDone ? '1' : '', borrowInches: footDone || tenthDone ? '1' : '', borrowTenths: tenthDone ? '1' : '' }}
      upToStep={phase} blankView={() => 'hidden'} spot={spots[step.id]} label="Paper layout · different-number demonstration" />
    {explanation}
  </div>;
}

function FeetProcedureManual({ door, onHome, onPractice }: { door: DoorEntry; onHome: () => void; onPractice: () => void }) {
  return <ProcedureManual door={door} source="Source: Shipfitting Fundamentals, 9th Edition, Chapter 1, pp. 49–52 (method p. 50, conversion p. 51, exercises p. 52)."
    steps={feetProcedureSteps(door)} examples={feetProcedureExamples}
    renderExample={(example, step) => <FeetProcedureVisual example={example} step={step} />}
    onHome={onHome} onPractice={onPractice} />;
}

export function MathCockpit(props: MathCockpitProps) {
  const [practice, setPractice] = useState(() => Boolean(props.initialRoute?.stage));
  const [practiceRoute, setPracticeRoute] = useState(props.initialRoute);
  if (props.door.id !== 'sub-ft-in' || props.door.source_status !== 'VERIFIED' || props.mode !== 'study') return <LegacyMathCockpit {...props} />;
  const returnToManual = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('stage');
    url.searchParams.delete('step');
    window.history.replaceState({}, '', url);
    setPracticeRoute(null);
    setPractice(false);
    window.scrollTo(0, 0);
  };
  return <>
    <div hidden={practice}><FeetProcedureManual door={props.door} onHome={props.onHome} onPractice={() => { setPractice(true); window.scrollTo(0, 0); }} /></div>
    {practice && <>
      <button type="button" className="sf-btn sf-btn-ghost ck-wide" onClick={returnToManual}>← Procedure Manual</button>
      <LegacyMathCockpit {...props} initialRoute={practiceRoute} />
    </>}
  </>;
}

function LegacyMathCockpit(props: MathCockpitProps) {
  const { door, mode, help, ledger } = props;
  const impl = MATH_IMPLS[door.id];
  const tplOf = (id: string): StepTemplate => door.steps.find((s) => s.id === id) ?? door.steps[0];

  const initSeed = props.save?.seed ?? ((Date.now() & 0x7fffffff) ^ 0x5bd1e995) >>> 0;
  const routeStage = props.initialRoute?.stage;
  const routeStep = props.initialRoute?.step;
  const [seed, setSeed] = useState(initSeed);
  const [recent, setRecent] = useState<string[]>(props.save?.recent ?? []);
  const [stage, setStage] = useState<Stage>(() => (mode === 'test' ? 'solo' : mode === 'jump' ? 'guided' : routeStage ?? props.save?.stage ?? 'twin'));
  const [twinStep, setTwinStep] = useState(() => {
    const wanted = routeStage === 'twin' && routeStep ? routeStep - 1 : props.save?.twinStep ?? 0;
    const len = buildProblem(door.id, impl.twin).steps.length;
    return Math.max(0, Math.min(len - 1, wanted));
  });
  const generatePractice = (s: number, avoid: string[], focus?: string) => mode === 'jump' && props.originalJobParams ? jobPracticeParams(door.id, props.originalJobParams, s, avoid) : freshParams(door.id, s, avoid, focus);
  const [guided, setGuided] = useState<Draft>(() => {
    let d: Draft;
    if (mode === 'jump') {
      const original = props.originalJobParams;
      const candidate = buildProblem(door.id, props.fixedParams);
      const unsafe = original && jobPracticeMatches(door.id, original, candidate.params);
      const inst = unsafe ? buildProblem(door.id, generatePractice(initSeed, [])) : candidate;
      d = !unsafe && props.jumpDraft && JSON.stringify(props.jumpDraft.params) === JSON.stringify(inst.params) ? props.jumpDraft : newDraft(inst.params, inst.steps.length);
    } else if (props.save?.guided) {
      d = props.save.guided;
    } else {
      const p = freshParams(door.id, nextSeed(initSeed), recent);
      d = newDraft(p, buildProblem(door.id, p).steps.length);
    }
    return withRouteStep(d, mode !== 'jump' && routeStage === 'guided' ? routeStep : undefined);
  });
  const [solo, setSolo] = useState<Draft>(() => {
    if (mode === 'test') {
      const inst = buildProblem(door.id, props.fixedParams);
      return newDraft(inst.params, inst.steps.length);
    }
    if (props.save?.solo) return props.save.solo;
    const p = freshParams(door.id, initSeed, recent);
    return newDraft(p, buildProblem(door.id, p).steps.length);
  });
  const [calc, setCalc] = useState<CalcState>(calcInit);
  const [calcOpen, setCalcOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetTab | null>(null);
  const prevSheetRef = useRef<SheetTab | null>(null);

  const twinInst = useMemo(() => buildProblem(door.id, impl.twin), [door.id, impl.twin]);
  const guidedInst = useMemo(() => buildProblem(door.id, guided.params), [door.id, guided.params]);
  const soloInst = useMemo(() => buildProblem(door.id, solo.params), [door.id, solo.params]);

  // Save every change (study: door save; jump: the jump draft).
  const saveRef = useRef(props.onSave);
  saveRef.current = props.onSave;
  const jumpRef = useRef(props.onJumpDraft);
  jumpRef.current = props.onJumpDraft;
  useEffect(() => {
    if (mode === 'study') saveRef.current?.({ stage, twinStep, guided, solo, recent, seed });
    if (mode === 'jump') jumpRef.current?.(guided);
  }, [mode, stage, twinStep, guided, solo, recent, seed]);

  // Keep the URL on the exact door stage and step (refresh, share, resume).
  const onRouteRef = useRef(props.onRoute);
  onRouteRef.current = props.onRoute;
  useEffect(() => {
    onRouteRef.current?.({ stage, step: stage === 'twin' ? twinStep + 1 : stage === 'guided' ? guided.step + 1 : 1 });
  }, [stage, twinStep, guided.step]);

  // New stage or problem: fresh calculator, collapsed by default.
  useEffect(() => {
    setCalc(calcInit());
    setCalcOpen(false);
  }, [stage, solo.params, guided.params]);

  const inst = stage === 'solo' ? soloInst : guidedInst;
  const draft = stage === 'solo' ? solo : guided;
  const setDraft = stage === 'solo' ? setSolo : setGuided;
  const bmap = useMemo(() => blankStepMap(inst), [inst]);
  const ballSteps = useMemo(() => blankStepsAll(inst), [inst]);
  const calcIndex = pendingCalculatorStep(inst, draft.done);
  const scratchpad = stage !== 'twin' && (
    <details className="mf-scratchpad">
      <summary>Scratch paper</summary>
      <label htmlFor="math-scratchpad">Write intermediate math or a reverse check.</label>
      <textarea id="math-scratchpad" rows={4} maxLength={1200}
        value={draft.scratchpad ?? ''}
        onChange={event => {
          const scratchpad = event.currentTarget.value;
          setDraft(d => ({ ...d, scratchpad }));
        }}
        placeholder="Write your own steps here." />
      <button type="button" className="sf-btn sf-btn-ghost" onClick={() => setDraft(d => ({ ...d, scratchpad: '' }))}>Clear scratch paper</button>
    </details>
  );

  const setEntry = (id: string, value: string) => setDraft((d) => (d.frozen ? d : { ...d, entries: { ...d.entries, [id]: value } }));
  const setGuidedEntry = (id: string, value: string) => setGuided((d) => (d.frozen ? d : { ...d, entries: { ...d.entries, [id]: value } }));

  const fabVisual = (spot: string) => door.id === 'fab-location' ? (
    <>
      <SceneViewer mode="ship-reference" spot={spot} />
      <section className="ad-fab-classroom-sequence" data-testid="fab-classroom-sequence" aria-label="Verified classroom cell marking sequence">
        <h3>Classroom cell sequence</h3>
        <ol>
          <li>Confirm the packet, EPL, and blueprint agree.</li>
          <li>Verify each piece mark, material, quantity, and thickness.</li>
          <li>Mark the reference, weld symbol, letter, and arrow at the exact place and direction shown.</li>
          <li>Reusable wood: masking tape must already be applied. Metal: use paint pen. Never use tape or chalk on metal.</li>
          <li>Stop for the teacher check before layout.</li>
          <li>Install the classroom spots/dots sequence: centerline → Main Axis → tolerance → cross → fit → weld points → bulkhead.</li>
          <li>Stop for the teacher check after layout.</li>
          <li>Break down the cell and repeat for the next assembly.</li>
        </ol>
        <p>Classroom sequence only. Exact Chapter 12 §12a spot/dot definitions remain title-only and are not taught by this lesson.</p>
      </section>
    </>
  ) : null;

  const freeze = (d: Draft, step: number, blank: string): Draft => {
    const kind = classifyErrorKind(door, inst, step, blank, d.entries);
    props.onIssue(tplOf(inst.steps[step].tpl).mistake_ledger_key);
    props.onIssue(`error-kind.${kind}`);
    const key = `${step}:${blank}`;
    const n = (d.misses?.[key] ?? 0) + 1;
    return { ...d, frozen: { step, blank, kind, ...(n >= 2 ? { reveal: true } : {}) }, freezes: d.freezes + 1, misses: { ...(d.misses ?? {}), [key]: n } };
  };

  const finishSolo = (d: Draft): Draft => {
    const clean = d.freezes === 0 && !d.skipped && !d.helped;
    if (mode === 'study') props.onRep?.(clean);
    if (mode === 'test') props.onTestDone?.(clean);
    return { ...d, solved: true };
  };

  /* ---------- calculator ---------- */
  const calcStepActive =
    stage === 'guided' ? inst.steps[draft.step]?.calc && !draft.done[draft.step] : stage === 'solo' && draft.revealed && calcIndex >= 0 && !draft.frozen;
  const activeCalc = calcStepActive ? inst.steps[stage === 'guided' ? draft.step : calcIndex].calc! : null;
  const expectedKeys = activeCalc ? activeCalc.keys(draft.entries) : null;

  const press = (key: string) => {
    const next = calcPress(calc, key);
    setCalc(next);
    if (next.last && next.last !== calc.last && activeCalc && expectedKeys) {
      if (runMatches(next.last, expectedKeys, activeCalc.target(draft.entries))) {
        const idx = stage === 'guided' ? draft.step : calcIndex;
        const d = draft;
        let nd: Draft = { ...d, entries: { ...d.entries, ...Object.fromEntries(inst.steps[idx].blanks.filter(b => b.kind === 'calc').map(b => [b.id, 'ok'])) }, done: d.done.map((v, i) => (i === idx ? true : v)), frozen: null };
        if (nd.done.every(Boolean)) nd = stage === 'solo' ? finishSolo(nd) : { ...nd, solved: true };
        setDraft(nd);
      }
    }
  };
  const nextKey = expectedKeys ? expectedKeys[calc.keys.length] ?? null : null;

  /* ---------- helpers for Solo help tracking ---------- */
  const openSheet = (t: SheetTab | null) => {
    if (stage === 'solo' && !solo.solved && (t === 'teach' || t === 'cheat')) setSolo((d) => ({ ...d, helped: true }));
    if (t === 'blueprint' && sheet !== 'blueprint') prevSheetRef.current = sheet;
    if (t !== 'calc') setCalcOpen(false);
    setSheet(t);
  };
  const openCalc = () => {
    setCalcOpen(true);
    openSheet('calc');
  };
  const closeBlueprint = () => {
    const prev = prevSheetRef.current;
    prevSheetRef.current = null;
    setSheet(prev);
  };

  /* ---------- Guided actions ---------- */
  const g = guided;
  const gStep = guidedInst.steps[g.step];
  const checkGuided = () => {
    if (g.frozen || g.done[g.step]) return;
    const w = gStep.firstWrong(g.entries);
    if (w) {
      setGuided(freeze(g, g.step, w));
      return;
    }
    setGuided((d) => {
      const done = d.done.map((v, i) => (i === d.step ? true : v));
      return { ...d, done, solved: done.every(Boolean) };
    });
  };
  const skipGuided = () => {
    if (g.frozen || g.done[g.step]) return;
    setGuided((d) => {
      const entries: Entries = { ...d.entries };
      gStep.blanks.forEach((b) => {
        entries[b.id] = b.answer(entries);
      });
      const done = d.done.map((v, i) => (i === d.step ? true : v));
      return { ...d, entries, done, skipped: true, solved: done.every(Boolean) };
    });
  };
  const retry = () => {
    setDraft((d) => {
      if (!d.frozen || d.frozen.reveal) return d;
      const entries = { ...d.entries };
      if (d.frozen.blank !== 'calc') entries[d.frozen.blank] = '';
      return { ...d, entries, frozen: null };
    });
    if (draft.frozen && inst.steps[draft.frozen.step]?.calc) setCalc(calcInit());
  };

  /* ---------- Solo actions ---------- */
  const checkSolo = () => {
    if (solo.frozen || solo.solved) return;
    let d: Draft = { ...solo, done: [...solo.done] };
    for (let i = 0; i < soloInst.steps.length; i += 1) {
      const s = soloInst.steps[i];
      if (s.calc || d.done[i]) continue;
      const w = s.firstWrong(d.entries);
      if (w) {
        setSolo(freeze(d, i, w));
        return;
      }
      d.done[i] = true;
    }
    if (d.done.every(Boolean)) {
      setSolo(finishSolo(d));
      return;
    }
    if (!d.revealed) {
      d = { ...d, revealed: true };
      setSolo(d);
      return;
    }
    // Revealed and Check pressed again without a matching calculator run.
    if (calcIndex >= 0 && !d.done[calcIndex]) setSolo(freeze(d, calcIndex, soloInst.steps[calcIndex].blanks.find(b => b.kind === 'calc')?.id ?? 'calc'));
  };
  const weakest = (): string | undefined => {
    const prefix = `${door.id}.`;
    const list = Object.entries(ledger).filter(([k, v]) => k.startsWith(prefix) && v > 0);
    list.sort((a, b) => b[1] - a[1]);
    return list[0]?.[0];
  };
  const newSolo = () => {
    const ns = nextSeed(seed);
    const key = impl.key(solo.params);
    const nr = [...recent, key].slice(-6);
    const p = freshParams(door.id, ns, nr, weakest());
    setSeed(ns);
    setRecent(nr);
    setSolo(newDraft(p, buildProblem(door.id, p).steps.length));
  };
  const newGuided = () => {
    const ns = nextSeed(seed ^ 0x9e3779b9);
    const p = generatePractice(ns, [...recent, impl.key(guided.params)]);
    setSeed(ns);
    setGuided(newDraft(p, buildProblem(door.id, p).steps.length));
  };

  /** After a second-miss reveal: a fresh random rep of the same skill, focused on the missed step. */
  const freshRep = () => {
    const fr = draft.frozen;
    const focus = fr ? tplOf(inst.steps[fr.step].tpl).mistake_ledger_key : undefined;
    const ns = nextSeed(seed ^ 0x2545f491);
    const nr = [...recent, impl.key(draft.params)].slice(-6);
    const p = generatePractice(ns, nr, focus);
    setSeed(ns);
    setRecent(nr);
    setCalc(calcInit());
    if (stage === 'solo') {
      if (mode === 'study') props.onRep?.(false);
      setSolo(newDraft(p, buildProblem(door.id, p).steps.length));
    } else {
      setGuided(newDraft(p, buildProblem(door.id, p).steps.length));
    }
  };
  const frozenButton = (onCheck: () => void, label: string) =>
    draft.frozen?.reveal ? (
      <button type="button" className="sf-btn sf-btn-go ck-wide" onClick={freshRep} data-testid="fresh-rep">
        Fresh rep — new numbers →
      </button>
    ) : draft.frozen ? (
      <button type="button" className="sf-btn sf-btn-amber ck-wide" onClick={retry}>
        Retry this step
      </button>
    ) : (
      <button type="button" className="sf-btn sf-btn-amber ck-wide" onClick={onCheck}>
        {label}
      </button>
    );

  /* ---------- Shared cockpit shell for every math door (registry topics) ---------- */
  if (door.engine === 'math') {
    const isDecAdd = door.id === 'dec-add';
    const decTabs: SheetTab[] = mode === 'test' ? ['cheat', 'calc', 'blueprint'] : ['teach', 'cheat', 'calc', 'blueprint'];
    const fallbackTab: SheetTab = mode === 'test' ? 'cheat' : 'teach';
    const activeDecTab: SheetTab = sheet && decTabs.includes(sheet) ? sheet : fallbackTab;

    const currentTplForSheet: StepTemplate | null =
      stage === 'twin' ? tplOf(twinInst.steps[twinStep].tpl) : stage === 'guided' ? tplOf(gStep.tpl) : null;

    let stepTitle = 'Solo blank';
    let leadText = isDecAdd
      ? 'Fresh numbers. No checklist. Work each column right to left. Fill zeros where needed.'
      : 'Fresh numbers. No checklist. Work every step on your own.';
    let spotlight = 'YOUR PAPER';
    let note = isDecAdd ? 'No checklist in Solo blank. Use the calculator only for the reverse-check.' : 'No checklist in Solo blank.';
    let progress = 66;
    let panel: ReactElement;
    let feedback: ReactNode = null;
    let backDisabled = true;
    let onBack = () => {};
    let skipDisabled = true;
    let onSkip = () => {};
    let checkLabel = 'Check';
    let onCheck = () => {};
    let checkDisabled = true;
    let forwardLabel = 'Forward';
    let onForward = () => {};
    let forwardDisabled = true;

    if (stage === 'twin') {
      const s = twinInst.steps[twinStep];
      const tpl = tplOf(s.tpl);
      const before = solvedEntries(twinInst, twinStep);
      const after = solvedEntries(twinInst, twinStep + 1);
      const tmap = blankStepMap(twinInst);
      const viewAfter = (id: string): BlankView => ((tmap.get(id) ?? 0) <= twinStep ? 'filled' : 'hidden');
      const total = twinInst.steps.length;
      stepTitle = s.title;
      leadText = isDecAdd ? decAddLead(s.tpl) : tpl.instruction;
      spotlight = isDecAdd ? decAddSpotlight(s.tpl) : (tpl.highlight_target || 'YOUR STEP').toUpperCase();
      note = `Watch out: ${tpl.common_trap}`;
      progress = ((twinStep + 1) / total) * 33;
      panel = (
        <div data-testid="twin" data-twin-id={door.twin_id ?? ''}>
          <div className="ad-problem-strip">
            <strong data-testid="prompt"><PromptText text={twinInst.prompt} /></strong>
          </div>
          {fabVisual(s.spot[0] ?? '')}
          <Paper
            inst={twinInst}
            entries={after}
            upToStep={twinStep}
            blankView={viewAfter}
            spot={s.spot}
            label="Worked example"
            testId="paper-twin-cockpit"
          />
        </div>
      );
      feedback = (
        <Coach kind="info" title="Worked step">
          {s.show(before)}
        </Coach>
      );
      backDisabled = twinStep === 0;
      onBack = () => setTwinStep((n) => Math.max(0, n - 1));
      forwardLabel = 'Forward';
      onForward = () => {
        if (twinStep >= total - 1) {
          setStage('guided');
          setSheet(null);
        } else {
          setTwinStep((n) => Math.min(total - 1, n + 1));
        }
      };
      forwardDisabled = false;
    } else if (stage === 'guided') {
      const tpl = tplOf(gStep.tpl);
      const i = g.step;
      const total = guidedInst.steps.length;
      const viewLive = (id: string): BlankView => {
        if (stepHas(guidedInst, i, id)) return g.done[i] || g.frozen ? 'filled' : 'active';
        return (bmap.get(id) ?? 0) < i ? 'filled' : 'hidden';
      };
      const viewAfter = (id: string): BlankView => ((bmap.get(id) ?? 0) <= i ? 'filled' : 'hidden');
      stepTitle = gStep.title;
      leadText = isDecAdd ? decAddLead(gStep.tpl) : tpl.instruction;
      spotlight = isDecAdd ? decAddSpotlight(gStep.tpl) : (tpl.highlight_target || 'YOUR STEP').toUpperCase();
      note = `Watch out: ${tpl.common_trap}`;
      progress = 33 + ((i + 1) / total) * 33;
      panel = (
        <div data-testid="guided" data-step-id={gStep.id} data-active-question="true">
          <div className="ad-problem-strip">
            <strong data-testid="prompt"><PromptText text={guidedInst.prompt} /></strong>
          </div>
          {fabVisual(gStep.spot[0] ?? '')}
          <Paper
            inst={guidedInst}
            entries={g.entries}
            upToStep={i}
            blankView={g.done[i] ? viewAfter : viewLive}
            frozenBlank={g.frozen?.blank}
            spot={g.done[i] ? [] : gStep.spot}
            onChange={setGuidedEntry}
            label={g.done[i] ? 'STEP DONE' : 'YOUR PAPER'}
            testId={g.done[i] ? 'paper-after' : 'paper-live'}
          />
        </div>
      );
      const fb: ReactNode[] = [];
      fb.push(<HintLadder key="hint-ladder" door={door} inst={guidedInst} stepIndex={i} entries={g.entries} helpAmount={help} />);
      if (g.frozen) fb.push(<FreezeView key="freeze" door={door} inst={guidedInst} frozen={g.frozen} entries={g.entries} />);
      if (gStep.calc && !g.done[i]) {
        fb.push(
          <div className="ck-calcstep" key="calc">
            <KeySequence expected={gStep.calc.keys(g.entries)} pressed={calc.keys} />
            <button type="button" className="sf-btn sf-btn-accent ck-wide" onClick={openCalc}>
              Open calculator
            </button>
          </div>,
        );
      }
      if (g.done[i]) {
        fb.push(
          <Coach key="correct" kind="good" title="Correct">
            {tpl.after_state}
          </Coach>,
        );
      }
      if (g.solved) {
        fb.push(
          <div key="guided-done">
            <Coach kind="good" title="Checklist complete">
              {`All ${total} steps done. Answer: ${guidedInst.answer}.`}
            </Coach>
            {mode === 'jump' && props.onReturn ? (
              <button type="button" className="sf-btn sf-btn-go ck-wide" onClick={props.onReturn}>
                ↩ Return to original job — calculate it yourself
              </button>
            ) : mode === 'study' ? (
              <button type="button" className="sf-btn sf-btn-ghost ck-wide" onClick={newGuided}>
                Another Checklist (new numbers)
              </button>
            ) : null}
          </div>,
        );
      }
      feedback = fb.length ? fb : null;
      backDisabled = i === 0 || !!g.frozen?.reveal;
      onBack = () => setGuided((d) => ({ ...d, step: Math.max(0, d.step - 1), frozen: null }));
      skipDisabled = g.done[i] || !!g.frozen;
      onSkip = skipGuided;
      if (g.done[i]) {
        checkDisabled = true;
      } else if (g.frozen?.reveal) {
        checkLabel = 'Fresh rep';
        onCheck = freshRep;
        checkDisabled = false;
      } else if (g.frozen) {
        checkLabel = 'Retry';
        onCheck = retry;
        checkDisabled = false;
      } else {
        checkLabel = 'Check';
        onCheck = checkGuided;
        checkDisabled = false;
      }
      forwardDisabled = !g.done[i] || !!g.frozen;
      onForward = () => {
        if (g.solved) {
          if (mode === 'study') {
            setStage('solo');
            setSheet(null);
          } else if (mode === 'jump' && props.onReturn) {
            props.onReturn();
          }
          return;
        }
        setGuided((d) => ({ ...d, step: Math.min(total - 1, d.step + 1) }));
      };
    } else {
      const s = solo;
      const total = soloInst.steps.length;
      const viewSolo = (id: string): BlankView => {
        if (id === 'pt') {
          if (s.frozen) return s.frozen.blank === 'pt' ? 'filled' : 'hidden';
          if (s.solved) return 'filled';
          return 'active';
        }
        const filled = (s.entries[id] ?? '') !== '';
        if (s.frozen) return s.frozen.blank === id || filled ? 'filled' : 'hidden';
        if (s.solved) return filled ? 'filled' : 'hidden';
        const owners = ballSteps.get(id) ?? [bmap.get(id) ?? 0];
        if (owners.every((st) => s.done[st])) return 'filled';
        return 'active';
      };
      const calcStep = soloInst.steps[calcIndex];
      const frozenStep = s.frozen ? soloInst.steps[s.frozen.step] : null;
      const frozenTpl = frozenStep ? tplOf(frozenStep.tpl) : null;
      const doneCount = s.done.filter(Boolean).length;
      stepTitle = frozenStep ? frozenStep.title : s.solved ? 'Rep done' : 'Solo blank';
      leadText = s.solved
        ? 'Rep done. Check the answer, then get new numbers.'
        : s.frozen
          ? s.frozen.reveal
            ? 'Read the fix, then get a fresh rep with new numbers.'
            : isDecAdd
              ? decAddFrozenLead(frozenStep?.id ?? '')
              : 'Check that step again. Read the method, then retry this box.'
          : isDecAdd
            ? 'Fresh numbers. No checklist. Work each column right to left. Fill zeros where needed.'
            : 'Fresh numbers. No checklist. Work every step on your own.';
      spotlight = s.frozen ? 'MISTAKE DETECTED' : 'YOUR PAPER';
      note = s.frozen ? '' : isDecAdd ? 'No checklist in Solo blank. Use the calculator only for the reverse-check.' : 'No checklist in Solo blank.';
      progress = 66 + (s.solved ? 34 : (doneCount / total) * 34);
      panel = (
        <div data-testid="solo" data-solved={String(s.solved)}>
          <div className="ad-problem-strip">
            <strong data-testid="prompt"><PromptText text={soloInst.prompt} /></strong>
          </div>
          {fabVisual(frozenStep?.spot[0] ?? 'reference-view')}
          <Paper
            inst={soloInst}
            entries={s.entries}
            upToStep={Infinity}
            blankView={viewSolo}
            frozenBlank={s.frozen?.blank}
            onChange={setEntry}
            label="YOUR PAPER · SOLO"
            testId="paper-solo"
          />
        </div>
      );
      const fb: ReactNode[] = [];
      if (s.frozen && frozenStep) {
        const fz = firstMissFreeze(door, soloInst, s.frozen.step, s.frozen.blank, s.entries);
        fb.push(
          <section className="ad-freeze-card" key="freeze" data-testid="freeze-view">
            <div className="ad-freeze-title">
              <span className="ad-fz-dot" aria-hidden="true" /> TIME-FREEZE DIAGNOSTIC
            </div>
            <div className="ad-fz-row"><span className="ad-fz-label">Error kind:</span><span data-testid="error-kind" data-error-kind={s.frozen.kind ?? "arithmetic"}>{ERROR_KIND_LABELS[s.frozen.kind ?? "arithmetic"]} — {ERROR_KIND_DESCRIPTIONS[s.frozen.kind ?? "arithmetic"]}</span></div>
            <div className="ad-fz-row">
              <span className="ad-fz-label ad-fz-red">Broken Step:</span>
              <span>{fz.broken}</span>
            </div>
            {s.frozen.reveal ? (
              <>
                <p className="ad-fz-reveal">
                  {`Second miss on this box. Correct value: ${revealValue(frozenStep, s.frozen.blank, s.entries)}. ${frozenStep.fix(s.entries)}`}
                </p>
                <p className="ad-fz-ledger">Mistake Ledger: Logged to review</p>
                <button type="button" className="ad-retry is-fresh" onClick={freshRep}>
                  Fresh rep — new numbers →
                </button>
              </>
            ) : (
              <>
                <div className="ad-fz-row">
                  <span className="ad-fz-label ad-fz-blue">Example method:</span>
                  <span>{isDecAdd ? decAddLead(frozenTpl?.id ?? frozenStep.tpl) : frozenTpl?.instruction ?? ''}</span>
                </div>
                {fz.examples.length > 0 && (
                  <div className="ad-fz-ex">
                    {fz.examples.slice(0, 2).map((x, i) => (
                      <span key={i}>{`${x.prompt} → ${x.text}`}</span>
                    ))}
                  </div>
                )}
                <button type="button" className="ad-retry" onClick={retry}>
                  ↻ Retry This Step
                </button>
                <p className="ad-fz-ledger">Mistake Ledger: Logged to review</p>
              </>
            )}
          </section>,
        );
        if (!s.solved && activeDecTab !== 'calc') {
          fb.push(
            <button type="button" className="ad-calc-bar" key="calcbar" onClick={openCalc}>
              <span className="ad-calc-ops" aria-hidden="true">
                <i>+</i>
                <i>−</i>
                <i>×</i>
                <i>÷</i>
              </span>
              <span>BASIC CALCULATOR (TAP TO EXPAND)</span>
              <span className="ad-calc-caret" aria-hidden="true">⌃</span>
            </button>,
          );
        }
      }
      if (s.revealed && !s.solved && calcStep?.calc) {
        fb.push(
          <section className="ck-card" data-testid="verify" key="verify">
            <div className="ck-sub">Now verify</div>
            <p className="ck-do">{tplOf(calcStep.tpl).instruction}</p>
            <KeySequence expected={calcStep.calc.keys(s.entries)} pressed={calc.keys} />
            <button type="button" className="sf-btn sf-btn-accent ck-wide" onClick={openCalc}>
              Open calculator
            </button>
          </section>,
        );
      }
      if (s.solved) {
        const clean = s.freezes === 0 && !s.skipped && !s.helped;
        const weak = weakest();
        const weakStepTitle = weak ? door.steps.find((x) => x.mistake_ledger_key === weak)?.title : null;
        fb.push(
          <Coach key="solo-done" kind="good" title={clean ? 'Clean rep ✓' : 'Rep done'}>
            {`Answer: ${soloInst.answer}. ${s.freezes ? `Freezes: ${s.freezes}. ` : ''}${s.helped ? 'Help was opened. ' : ''}${
              weakStepTitle ? `Weak step on record: ${weakStepTitle}. New numbers bring it back more often.` : ''
            }`}
          </Coach>,
        );
      }
      feedback = fb.length ? fb : null;
      backDisabled = true;
      onBack = () => {};
      skipDisabled = true;
      onSkip = () => {};
      if (s.solved) {
        checkDisabled = true;
        forwardLabel = mode === 'study' ? 'New numbers' : 'Forward';
        forwardDisabled = mode !== 'study';
        onForward = newSolo;
      } else if (s.frozen?.reveal) {
        checkLabel = 'Fresh rep';
        onCheck = freshRep;
        checkDisabled = false;
        forwardDisabled = true;
      } else if (s.frozen) {
        checkLabel = 'Retry';
        onCheck = retry;
        checkDisabled = false;
        forwardDisabled = true;
      } else {
        checkLabel = 'Check';
        onCheck = checkSolo;
        checkDisabled = false;
        forwardDisabled = true;
      }
    }

    let sheetContent: ReactNode;
    if (activeDecTab === 'calc') {
      sheetContent = (
        <>
          {expectedKeys && <KeySequence expected={expectedKeys} pressed={calc.keys} />}
          <Calculator
            state={calc}
            onPress={press}
            nextKey={nextKey}
            collapsible
            expanded={calcOpen}
            onExpandedChange={setCalcOpen}
          />
          {scratchpad}
        </>
      );
    } else if (activeDecTab === 'cheat') {
      sheetContent = <CheatPanel door={door} />;
    } else if (activeDecTab === 'blueprint') {
      sheetContent = <BlueprintDrawer initial="epl" onClose={closeBlueprint} />;
    } else if (stage === 'solo' && !solo.solved) {
      sheetContent = (
        <div className="ad-solo-note">
          <strong>SOLO BLANK</strong>
          Fresh numbers. Work at your pace. Your book, notes and calculator remain available.
        </div>
      );
    } else {
      const teachTpl = currentTplForSheet;
      const phaseInst = stage === 'twin' ? twinInst : stage === 'guided' ? guidedInst : soloInst;
      const doneMap = stage === 'twin' ? twinInst.steps.map((_, idx) => idx < twinStep) : stage === 'guided' ? guided.done : solo.done;
      const activePhase = teachTpl ? decAddPhase(teachTpl.id) : 0;
      const activeStep = stage === 'twin' ? twinStep : stage === 'guided' ? g.step : -1;
      let rows: { label: string; state: 'done' | 'cur' | 'wait' }[];
      if (isDecAdd) {
        rows = DEC_ADD_METHOD.map((label, phase) => {
          const inPhase = phaseInst.steps.map((st, idx) => ({ idx, phase: decAddPhase(st.tpl) })).filter((x) => x.phase === phase);
          if (!inPhase.length) return { label, state: 'done' as const };
          if (inPhase.every((x) => doneMap[x.idx])) return { label, state: 'done' as const };
          if (inPhase.some((x) => x.idx === activeStep)) return { label, state: 'cur' as const };
          return { label, state: 'wait' as const };
        });
        if (teachTpl && rows[activePhase] && rows[activePhase].state === 'wait') {
          rows[activePhase] = { ...rows[activePhase], state: 'cur' };
        }
      } else {
        rows = door.steps.map((st, idx) => ({
          label: st.title,
          state: doneMap[idx] ? 'done' : activeStep === idx ? 'cur' : 'wait',
        }));
      }
      sheetContent = (
        <div className="ad-teach-panel">
          <div className="ad-teach-kicker">RECOGNIZE → FOLLOW THE PROCEDURE → REPEAT</div>
          <div className="mf-procedure">
            <strong>Recognize the problem</strong><p>{door.desc}</p>
            <p><strong>Source:</strong> {door.source_status} · {door.source}</p>
            {teachTpl && <><strong>Why this step matters</strong><p>{teachTpl.why}</p><ol>{teachTpl.procedure_order.map((instruction, index) => <li key={index}>{instruction}</li>)}</ol></>}
            {door.calculator_key_sequence && <p><strong>Calculator:</strong> {door.calculator_key_sequence}</p>}
          </div>
          <div className="ad-checklist-card">
            <div className="ad-checklist-head">
              <span aria-hidden="true">✓</span> CHECKLIST
            </div>
            <ol className="ad-checklist">
              {rows.map((r, idx) => (
                <li key={r.label} className={r.state === 'done' ? 'is-done' : r.state === 'cur' ? 'is-cur' : ''}>
                  <span className="ad-n">{r.state === 'done' ? '✓' : idx + 1}</span>
                  <span>{r.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      );
    }

    return (
      <MathCockpitShell
        mode={mode}
        doorId={door.id}
        testId={`${door.id}-cockpit`}
        stage={stage}
        onStage={(nextStage) => {
          setStage(nextStage);
          prevSheetRef.current = null;
          setCalcOpen(false);
          setSheet(null);
        }}
        onClose={mode === 'jump' && props.onReturn ? props.onReturn : props.onHome}
        onBlueprint={() => openSheet('blueprint')}
        progress={progress}
        status={door.source_status}
        statusTone={door.source_status === 'VERIFIED' ? 'green' : 'amber'}
        timeFreeze={stage === 'solo' && !!solo.frozen}
        frozen={stage === 'solo' && !!solo.frozen}
        spotlightAlert={stage === 'solo' && !!solo.frozen}
        title={door.title}
        subtitle={
          stage === 'solo'
            ? 'Solo Blank Mode — Practice under active shipyard freeze.'
            : isDecAdd
              ? 'Align decimal points & fill trailing zero before adding.'
              : door.id === 'dec-to-frac'
                ? 'Dissect the decimal with the matching key fractions, combine, reduce if needed, and verify.'
                : door.id === 'fab-location'
                  ? 'Frame = fore/aft · Axis = AMA/BMA height · Buttock = off-centerline. Check any named existing-structure reference too. FAB is a memory aid; follow the numbered cell sequence.'
                  : 'Common bottom, rename, tops, reduce, check. UNVERIFIED generic practice.'
        }
        leadText={leadText}
        panel={mode === 'jump' ? <><div className="ck-jump" data-testid="jump-banner"><span>{props.jumpLabel} Practice numbers only.</span><button type="button" className="sf-btn sf-btn-accent" onClick={props.onReturn}>Return to saved job</button></div>{panel}</> : panel}
        spotlight={spotlight}
        note={note}
        feedback={feedback}
        tabs={decTabs}
        activeTab={activeDecTab}
        onTab={(t) => openSheet(t)}
        sheetContent={sheetContent}
        sheetCollapsed={stage === 'solo' && !!solo.frozen}
        drawer={sheet === 'blueprint'}
        onBack={onBack}
        backDisabled={backDisabled}
        onSkip={onSkip}
        skipDisabled={skipDisabled}
        checkLabel={checkLabel}
        onCheck={onCheck}
        checkDisabled={checkDisabled}
        forwardLabel={forwardLabel}
        onForward={onForward}
        forwardDisabled={forwardDisabled}
      />
    );
  }

  /* ---------- views ---------- */
  const weakKey = weakest();
  const weakTitle = weakKey ? door.steps.find((s) => s.mistake_ledger_key === weakKey)?.title : null;

  const currentTpl: StepTemplate | null =
    stage === 'twin' ? tplOf(twinInst.steps[twinStep].tpl) : stage === 'guided' ? tplOf(gStep.tpl) : solo.frozen ? tplOf(soloInst.steps[solo.frozen.step].tpl) : null;

  const tabs: SheetTab[] = mode === 'test' ? ['cheat', 'calc'] : ['teach', 'cheat', 'calc'];
  const sheetEl = (
    <BottomSheet
      tabs={tabs}
      open={sheet}
      setOpen={openSheet}
      note={stage === 'solo' && !solo.solved && sheet && sheet !== 'calc' ? 'Opening help during Solo marks this rep as “with help”.' : undefined}
      panels={{
        teach: <TeachPanel door={door} tpl={stage === 'solo' && !solo.solved ? null : currentTpl} />,
        cheat: <CheatPanel door={door} />,
        calc: (
          <>
            {expectedKeys && <KeySequence expected={expectedKeys} pressed={calc.keys} />}
            <Calculator state={calc} onPress={press} nextKey={nextKey} />
            {scratchpad}
          </>
        ),
      }}
    />
  );

  const stageTabs = mode === 'study' && (
    <div className="sf-tabs ck-stages" role="group" aria-label="Mode">
      {(['twin', 'guided', 'solo'] as Stage[]).map((s, i) => (
        <button key={s} type="button" className="sf-tab" aria-pressed={stage === s} data-stage-tab={s} onClick={() => { setStage(s); setSheet(null); }}>
          {i + 1} · {s === 'twin' ? 'Watch Twin' : s === 'guided' ? 'Guided' : 'Solo blank'}
        </button>
      ))}
    </div>
  );

  const jumpBanner = mode === 'jump' && (
    <div className="ck-jump" data-testid="jump-banner">
      <span>{props.jumpLabel}</span>
      <button type="button" className="sf-btn sf-btn-accent" onClick={props.onReturn}>
        ↩ Return to that job step
      </button>
    </div>
  );

  const reading = (prompt: string, spotPrompt: boolean, sceneSpot = '') => (
    <>
      <div className={`ck-reading${spotPrompt ? ' is-spot' : ''}`} aria-label="Problem, reading form">
        <span className="ck-sub">Problem</span>
        <span className="ck-prompt" data-testid="prompt">{prompt}</span>
      </div>
      {door.id === 'fab-location' && (
        <>
          <SceneViewer mode="ship-reference" spot={sceneSpot} />
          <section className="ad-fab-classroom-sequence" data-testid="fab-classroom-sequence" aria-label="Verified classroom cell marking sequence">
            <h3>Classroom cell sequence</h3>
            <ol>
              <li>Confirm the packet, EPL, and blueprint agree.</li>
              <li>Verify each piece mark, material, quantity, and thickness.</li>
              <li>Mark the reference, weld symbol, letter, and arrow at the exact place and direction shown.</li>
              <li>Reusable wood: masking tape must already be applied. Metal: use paint pen. Never use tape or chalk on metal.</li>
              <li>Stop for the teacher check before layout.</li>
              <li>Install the classroom spots/dots sequence: centerline → Main Axis → tolerance → cross → fit → weld points → bulkhead.</li>
              <li>Stop for the teacher check after layout.</li>
              <li>Break down the cell and repeat for the next assembly.</li>
            </ol>
            <p>Classroom sequence only. Exact Chapter 12 §12a spot/dot definitions remain title-only and are not taught by this lesson.</p>
          </section>
        </>
      )}
    </>
  );

  let body: ReactElement;
  if (stage === 'twin') {
    const s = twinInst.steps[twinStep];
    const tpl = tplOf(s.tpl);
    const before = solvedEntries(twinInst, twinStep);
    const after = solvedEntries(twinInst, twinStep + 1);
    const tmap = blankStepMap(twinInst);
    const viewBefore = (id: string): BlankView => (stepHas(twinInst, twinStep, id) ? 'empty' : (tmap.get(id) ?? 0) < twinStep ? 'filled' : 'hidden');
    const viewAfter = (id: string): BlankView => ((tmap.get(id) ?? 0) <= twinStep ? 'filled' : 'hidden');
    body = (
      <div data-testid="twin" data-twin-id={door.twin_id ?? ''}>
        <div className="ck-kicker">Watch Twin — a worked example with different numbers. Nothing is scored here.</div>
        {reading(twinInst.prompt, s.spot.includes('prompt'), s.spot[0] ?? '')}
        <StepBar index={twinStep} total={twinInst.steps.length} title={s.title} done={twinInst.steps.map((_, i) => i < twinStep)} />
        <Paper inst={twinInst} entries={before} upToStep={twinStep} blankView={viewBefore} spot={s.spot} label="BEFORE" />
        <InstructionCard tpl={tpl} action={s.show(before)} />
        {s.calc && <KeySequence expected={s.calc.keys(before)} pressed={[]} />}
        <Paper inst={twinInst} entries={after} upToStep={twinStep} blankView={viewAfter} label="AFTER" />
        <div className="ck-nav">
          <button type="button" className="sf-btn sf-btn-ghost" disabled={twinStep === 0} onClick={() => setTwinStep(twinStep - 1)}>
            ◀ Back
          </button>
          <button type="button" className="sf-btn sf-btn-accent" disabled={twinStep >= twinInst.steps.length - 1} onClick={() => setTwinStep(twinStep + 1)}>
            Next ▶
          </button>
        </div>
        {twinStep >= twinInst.steps.length - 1 && (
          <button type="button" className="sf-btn sf-btn-go ck-wide" onClick={() => setStage('guided')}>
            Start Guided (fresh numbers) →
          </button>
        )}
      </div>
    );
  } else if (stage === 'guided') {
    const tpl = tplOf(gStep.tpl);
    const i = g.step;
    const viewLive = (id: string): BlankView => {
      if (stepHas(guidedInst, i, id)) return g.done[i] || g.frozen ? 'filled' : 'active';
      return (bmap.get(id) ?? 0) < i ? 'filled' : 'hidden';
    };
    const viewAfter = (id: string): BlankView => ((bmap.get(id) ?? 0) <= i ? 'filled' : 'hidden');
    const beforeEntries: Entries = { ...g.entries };
    gStep.blanks.forEach((b) => (g.done[i] ? delete beforeEntries[b.id] : undefined));
    body = (
      <div data-testid="guided" data-step-id={gStep.id} data-active-question="true">
        {jumpBanner}
        {reading(guidedInst.prompt, gStep.spot.includes('prompt'), gStep.spot[0] ?? '')}
        <StepBar index={i} total={guidedInst.steps.length} title={gStep.title} done={g.done} />
        <Checklist titles={guidedInst.steps.map((s) => s.title)} index={i} done={g.done} />
        <Paper
          inst={guidedInst}
          entries={g.done[i] ? beforeEntries : g.entries}
          upToStep={i}
          blankView={g.done[i] ? (id) => (stepHas(guidedInst, i, id) ? 'empty' : (bmap.get(id) ?? 0) < i ? 'filled' : 'hidden') : viewLive}
          frozenBlank={g.frozen?.blank}
          spot={gStep.spot}
          onChange={setGuidedEntry}
          label={`BEFORE · Step ${i + 1}`}
          testId="paper-live"
        />
        <InstructionCard tpl={tpl} collapsed={help <= 1} />
        {gStep.calc && !g.done[i] && (
          <div className="ck-calcstep">
            <KeySequence expected={gStep.calc.keys(g.entries)} pressed={calc.keys} />
            <button type="button" className="sf-btn sf-btn-accent ck-wide" onClick={() => setSheet('calc')}>
              Open calculator
            </button>
          </div>
        )}
        {g.frozen && <FreezeView door={door} inst={guidedInst} frozen={g.frozen} entries={g.entries} />}
        {!g.done[i] && frozenButton(checkGuided, `Check step ${i + 1}`)}
        {g.done[i] && (
          <>
            <Coach kind="good" title="Correct">
              {tpl.after_state}
            </Coach>
            <Paper inst={guidedInst} entries={g.entries} upToStep={i} blankView={viewAfter} label={`AFTER · Step ${i + 1}`} testId="paper-after" />
          </>
        )}
        <div className="ck-nav">
          <button type="button" className="sf-btn sf-btn-ghost" disabled={i === 0 || !!g.frozen?.reveal} onClick={() => setGuided((d) => ({ ...d, step: d.step - 1, frozen: null }))}>
            ◀ Back
          </button>
          <button type="button" className="sf-btn sf-btn-ghost" disabled={g.done[i] || !!g.frozen} onClick={skipGuided}>
            Skip known
          </button>
          <button type="button" className="sf-btn sf-btn-accent" disabled={!g.done[i] || i >= guidedInst.steps.length - 1} onClick={() => setGuided((d) => ({ ...d, step: d.step + 1 }))}>
            Forward ▶
          </button>
        </div>
        {g.solved && (
          <div className="ck-done">
            <Coach kind="good" title="Guided complete">
              {`All ${guidedInst.steps.length} steps done. Answer: ${guidedInst.answer}.`}
            </Coach>
            {mode === 'jump' && props.onReturn ? (
              <button type="button" className="sf-btn sf-btn-go ck-wide" onClick={props.onReturn}>
                ↩ Return to original job — calculate it yourself
              </button>
            ) : (
              <>
                <button type="button" className="sf-btn sf-btn-go ck-wide" onClick={() => setStage('solo')}>
                  Start Solo blank →
                </button>
                <button type="button" className="sf-btn sf-btn-ghost ck-wide" onClick={newGuided}>
                  Another Guided (new numbers)
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  } else {
    const s = solo;
    const viewSolo = (id: string): BlankView => {
      const owners = ballSteps.get(id) ?? [bmap.get(id) ?? 0];
      if (owners.every((st) => s.done[st]) || s.frozen || s.solved) return 'filled';
      return 'active';
    };
    const calcStep = soloInst.steps[calcIndex];
    const frozenStep = s.frozen ? soloInst.steps[s.frozen.step] : null;
    body = (
      <div data-testid="solo" data-solved={String(s.solved)}>
        <div className="ck-kicker">
          Solo blank — fresh numbers, no checklist. {isScored(door) ? (mode === 'test' ? 'Scored test rep.' : 'Scored rep.') : 'Practice rep (unscored).'}
          {props.mastery && mode === 'study' && <span className="ck-reps"> Clean reps: {props.mastery.cleanReps} of {props.mastery.reps}</span>}
        </div>
        {reading(soloInst.prompt, false, soloInst.steps[solo.step]?.spot[0] ?? '')}
        <Paper inst={soloInst} entries={s.entries} upToStep={Infinity} blankView={viewSolo} frozenBlank={s.frozen?.blank} onChange={setEntry} label="Your paper" testId="paper-solo" />
        {s.frozen && frozenStep && <FreezeView door={door} inst={soloInst} frozen={s.frozen} entries={s.entries} />}
        {s.revealed && !s.solved && calcStep?.calc && (
          <section className="ck-card" data-testid="verify">
            <div className="ck-sub">Now verify</div>
            <p className="ck-do">{tplOf(calcStep.tpl).instruction}</p>
            <KeySequence expected={calcStep.calc.keys(s.entries)} pressed={calc.keys} />
            <button type="button" className="sf-btn sf-btn-accent ck-wide" onClick={() => setSheet('calc')}>
              Open calculator
            </button>
          </section>
        )}
        {!s.solved && frozenButton(checkSolo, 'Check')}
        {s.solved && (
          <div className="ck-done">
            <Coach kind="good" title={s.freezes === 0 && !s.skipped && !s.helped ? 'Clean rep ✓' : 'Rep done'}>
              {`Answer: ${soloInst.answer}. ${s.freezes ? `Freezes: ${s.freezes}. ` : ''}${s.helped ? 'Help was opened. ' : ''}${
                weakTitle ? `Weak step on record: ${weakTitle}. New numbers bring it back more often.` : ''
              }`}
            </Coach>
            {mode === 'study' && (
              <button type="button" className="sf-btn sf-btn-go ck-wide" onClick={newSolo} data-testid="new-numbers">
                New numbers →
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="ck-page" data-door={door.id} data-stage={stage}>
      <DoorHeader door={door} skill={door.title} onHome={props.onHome}>
        {stageTabs}
      </DoorHeader>
      {body}
      {sheetEl}
    </div>
  );
}
