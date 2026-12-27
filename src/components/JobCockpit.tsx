import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { calcInit, calcPress, type CalcState } from '../engine/basicCalc';
import { buildJobProblem } from '../engine/jobDoors';
import { DOORS, getDoor } from '../engine/registry';
import { newDraft, type Draft, type Stage } from '../engine/storage';
import type { DoorEntry, Entries } from '../engine/types';
import { Calculator } from './Calculator';
import { BlueprintDrawer, BottomSheet, CheatPanel, Checklist, Coach, DoorHeader, InstructionCard, StepBar, TeachPanel, type SheetTab } from './CockpitParts';
import { MathCockpitShell } from './MathCockpitShell';
import { Scene } from './Scenes';

export interface GateInfo {
  open: boolean;
  prereq: DoorEntry;
  done: boolean[];
}

export interface JobCockpitProps {
  door: DoorEntry;
  draft: Draft | null;
  /** Initial stage/step from the URL on refresh or a shared link. */
  initialRoute?: { stage?: Stage; step?: number } | null;
  /** Report the exact stage and step so the URL stays shareable. */
  onRoute?: (r: { stage: Stage; step: number }) => void;
  gate: GateInfo | null;
  /** Answer from a finished math jump for this exact step, if any. */
  mathResult: { step: number; answer: string } | null;
  onSave: (d: Draft) => void;
  onDoMath: (step: number) => void;
  onOpenDoor: (id: string) => void;
  onIssue: (ledgerKey: string) => void;
  onHome: () => void;
}

/* ---------------- Approved cockpit shell looks for job doors (SAMPLE only) ---------------- */

interface JobShellLook {
  title: string;
  eyebrow: string;
  subtitle: string;
  leadAlert: string;
  panelHead: string;
  chips: { label: string; value: string }[];
  lead: Record<string, string>;
  spotlight: Record<string, string>;
}

const JOB_SHELL_LOOKS: Record<string, JobShellLook> = {
  manufacturing: {
    title: 'Manufacturing Marking',
    eyebrow: 'SHIPFITTER TRAINER · BOOK-TRACED CHECKLIST',
    subtitle: 'Sample marking station. Six sample markings; EB detail and tolerances UNVERIFIED.',
    leadAlert: 'UNVERIFIED LABEL / TOLERANCE DETAILS — FLAGGED UNSCORED',
    panelHead: 'WORKBENCH — MANUFACTURING MARKING STATION',
    chips: [
      { label: 'DATUM / BAJ', value: 'SAMPLE only · UNVERIFIED' },
      { label: 'PIECE ID', value: '#SAMPLE-M42' },
      { label: 'MARKS', value: '6 sample marks' },
    ],
    lead: {
      'match-piece': 'Verify the piece mark on the bench against the SAMPLE list first.',
      'size-fraction': 'Write the SAMPLE size as a tape fraction in lowest terms.',
      'measure-piece': 'Measure the SAMPLE length and width. Real EB dimensions and tolerances are not invented here.',
      'mark-piece': 'Mark the sample piece identity: the piece mark only. Exact EB detail is UNVERIFIED.',
      'mark-reference': 'Mark the SAMPLE reference / datum. BAJ and datum term, format and placement are UNVERIFIED.',
      'mark-weld': 'Mark the SAMPLE joint number, WS letter, and weld symbol. EB detail is UNVERIFIED.',
      'mark-arrow': 'Mark the SAMPLE arrow place and direction. Exact EB place and direction are UNVERIFIED.',
      'check-marks': 'Check the sample marks against the SAMPLE drawing and get the teacher check.',
    },
    spotlight: {
      'match-piece': 'PIECE MARK',
      'size-fraction': 'SAMPLE LIST',
      'measure-piece': 'MEASURE',
      'mark-piece': 'IDENTITY MARK',
      'mark-reference': 'DATUM / REFERENCE',
      'mark-weld': 'WELD MARK',
      'mark-arrow': 'ARROW PLACE',
      'check-marks': 'CHECK MARKS',
    },
  },
  'spots-dots': {
    title: 'Spots & Dots',
    eyebrow: 'SHIPFITTER TRAINER',
    subtitle: 'Sample plate marks. Rules wait on the book.',
    leadAlert: 'UNVERIFIED SPOT / DOT RULES — CHECK BOOK PAGE',
    panelHead: 'WORKBENCH — PLATE LAYOUT STATION',
    chips: [
      { label: 'PIECE', value: 'SAMPLE plate' },
      { label: 'SPOTS', value: '2 sample marks' },
      { label: 'RULES', value: 'UNVERIFIED · unscored' },
    ],
    lead: {
      'find-centerline': 'Focus on the datum line. The dashed line marked CL is your reference.',
      rules: 'Spot, dot and tolerance rules wait on the book. Nothing is guessed here.',
    },
    spotlight: {
      'find-centerline': 'NEXT SPOT',
      rules: 'RULES WAIT ON BOOK',
    },
  },
  safety: {
    title: 'Safety & PPE',
    eyebrow: 'SHIPFITTER TRAINER · BOOK-TRACED',
    subtitle: 'Book safety checklist. Reference only. Never work authorization.',
    leadAlert: 'BOOK-TRACED · UNSCORED — VERIFY PPE MATRIX WITH PRINTED BOOK',
    panelHead: 'SAFETY / PPE — BOOK CHECKLIST',
    chips: [
      { label: 'SOURCE', value: 'Book front matter' },
      { label: 'STATUS', value: 'UNVERIFIED · unscored' },
      { label: 'USAGE', value: 'Never work authorization' },
    ],
    lead: {
      jha: 'Start every shift with a JHA of your work area.',
      clothing: 'Natural fibers only: long pants, long-sleeve shirt, welding jacket in the lab.',
      boots: 'Steel/composite toe, all leather, minimum 5 inches high.',
      eyes: 'Arc UV causes arc burn and flash burn. Helmet and face shield.',
      hearing: 'Earplugs required. Ear buds are not acceptable.',
      grinding: 'Grinding needs goggles with a face shield and shroud.',
      hotwork: 'Cover nearby flammables with nonflammable blankets.',
      'ppe-matrix': 'PPE Matrix safety shoes is UNVERIFIED — no answer is drilled. Check the printed book the printed page / instructor.',
      'stop-work': 'Replace damaged PPE, ask the instructor, and never treat this as work authorization.',
    },
    spotlight: {
      jha: 'JHA',
      clothing: 'CLOTHING',
      boots: 'BOOTS',
      eyes: 'EYE / FACE',
      hearing: 'HEARING',
      grinding: 'GRINDING PPE',
      hotwork: 'HOT WORK',
      'ppe-matrix': 'PPE MATRIX',
      'stop-work': 'STOP + ASK',
    },
  },
  blueprint: {
    title: 'Blueprint',
    eyebrow: 'SHIPFITTER TRAINER · SAMPLE PACKAGE',
    subtitle: 'Sample chain: title → piece mark → EPL row → JSI row → check. Not an EB drawing.',
    leadAlert: 'SAMPLE PACKAGE — EB PROCEDURE / TOLERANCES UNVERIFIED',
    panelHead: 'WORKBENCH — SAMPLE BLUEPRINT PACKAGE',
    chips: [
      { label: 'SHEET', value: 'SAMPLE · not EB' },
      { label: 'CHAIN', value: 'EPL → JSI → check' },
      { label: 'RULES', value: 'EB order UNVERIFIED' },
    ],
    lead: {
      'find-title': 'Find the boxed title block on the SAMPLE sheet.',
      'find-mark': 'Read the label on the SAMPLE part. That is the piece mark.',
      'epl-row': 'Open EPL in the Blueprint drawer and match the piece mark to one row.',
      'jsi-row': 'Open JSI and match the same sheet and zone. EPL and JSI must agree.',
      'chain-check': 'Check the chain agrees: piece mark → EPL → JSI → view. Never scale the drawing.',
      flags: 'Read the flagged unscored conflicts in the drawer. Stop and ask; never guess.',
    },
    spotlight: {
      'find-title': 'TITLE BLOCK',
      'find-mark': 'PIECE MARK',
      'epl-row': 'EPL ROW',
      'jsi-row': 'JSI ROW',
      'chain-check': 'CHECK CHAIN',
      flags: 'FLAGS — UNSCORED',
    },
  },
  installation: {
    title: 'Installation',
    eyebrow: 'SHIPFITTER TRAINER · BOOK-TRACED CHECKLIST',
    subtitle: 'Opens after Manufacturing. Fit / weld sample steps; tolerances UNVERIFIED.',
    leadAlert: 'FIT / WELD TOLERANCES UNVERIFIED — NO INVENTED VALUES',
    panelHead: 'WORKBENCH — INSTALLATION CHECKLIST',
    chips: [
      { label: 'GATE', value: 'Manufacturing first' },
      { label: 'FIT', value: 'Centerline / main axis' },
      { label: 'TOLERANCE', value: 'UNVERIFIED · real drawing' },
    ],
    lead: {
      orient: 'Which way is forward in this SAMPLE space? Use the frame numbers.',
      'offset-total': 'Add the two SAMPLE offsets. Do the math, then write top and bottom.',
      'fit-centerline': 'Set the SAMPLE piece from the marked centerline or main axis.',
      'fit-tolerance': 'Check the SAMPLE fit-up. Real tolerances come from the drawing or instructor only.',
      'weld-points': 'Confirm the SAMPLE joint and weld from the JSI row and its weld symbol.',
      'weld-check': 'Get the teacher check after fit and weld points. Recognition only.',
      'fit-weld': 'Exact fit-up, tolerance, weld size and procedure are UNVERIFIED. Nothing here authorizes live work.',
    },
    spotlight: {
      orient: 'FORWARD',
      'offset-total': 'OFFSET TOTAL',
      'fit-centerline': 'CENTERLINE / MAIN AXIS',
      'fit-tolerance': 'FIT-UP CHECK',
      'weld-points': 'WELD POINTS',
      'weld-check': 'TEACHER CHECK',
      'fit-weld': 'FLAGGED — UNSCORED',
    },
  },
  boat: {
    title: 'Boat Scale',
    eyebrow: 'SHIPFITTER TRAINER · SHELL',
    subtitle: 'Drawn 2D schematic shell. Not to scale.',
    leadAlert: 'SHELL — SAMPLE SCENE, NO REAL DIMENSIONS',
    panelHead: 'WORKBENCH — BOAT SCALE SHELL',
    chips: [
      { label: 'VIEW', value: 'Local bulkhead only' },
      { label: 'STATUS', value: 'UNVERIFIED · unscored' },
      { label: 'SCALE', value: 'Schematic only' },
    ],
    lead: {
      'find-bulkhead': 'Look near your piece for the wall that crosses the SAMPLE boat.',
      forward: 'Use the frame numbers. Low numbers forward, high numbers aft.',
      next: 'After the frame lines, check side: port or starboard.',
    },
    spotlight: {
      'find-bulkhead': 'LOCAL BULKHEAD',
      forward: 'FORWARD',
      next: 'PORT / STARBOARD',
    },
  },
  classroom: {
    title: 'Classroom Cell',
    eyebrow: 'SHIPFITTER TRAINER · SHELL',
    subtitle: 'Drawn 2D schematic. Picture 08 missing; no dimensions or spacing invented.',
    leadAlert: 'PICTURE 08 MISSING — NO DIMENSIONS OR SPACING INVENTED',
    panelHead: 'WORKBENCH — CLASSROOM CELL SHELL',
    chips: [
      { label: 'PICTURE 08', value: 'Missing — not invented' },
      { label: 'STATUS', value: 'UNVERIFIED · unscored' },
      { label: 'SCALE', value: 'Schematic only' },
    ],
    lead: {
      walls: 'Count the walls in the SAMPLE cell. The whole cell is visible.',
      forward: 'Use the frame numbers. Low numbers forward, high numbers aft.',
    },
    spotlight: {
      walls: 'CELL WALLS',
      forward: 'FORWARD',
    },
  },
  tools: {
    title: 'Tools / Torch',
    eyebrow: 'SHIPFITTER TRAINER · BOOK CH. 4',
    subtitle: 'Torch recognition: set up, drop test, light, cut, secure, backfire vs flashback.',
    leadAlert: 'BOOK-TRACED · UNSCORED — SIMULATION ONLY, NEVER LIVE WORK',
    panelHead: 'WORKBENCH — OXY-FUEL CUTTING (Ch. 4)',
    chips: [
      { label: 'SOURCE', value: 'Book Ch. 4' },
      { label: 'STATUS', value: 'UNVERIFIED · unscored' },
      { label: 'USAGE', value: 'Recognition only' },
    ],
    lead: {
      setup: 'Inspect, trace lines, and crack valves standing to the side.',
      adjust: 'Exact PSI settings are UNVERIFIED — no PSI answer is drilled. Use printed book/instructor settings; drop test every set-up.',
      light: 'Striker only. Neutral flame is clear blue; trim the feather with cutting oxygen.',
      cut: 'Soapstone line, bright cherry red, then cutting oxygen. Vertical tip, steady speed.',
      secure: 'Normal order: fuel off first, then oxygen. Supply off, bleed, back off regulators.',
      backfire: 'Rapid popping, flame out and re-ignites: close fuel first, then oxygen. Fix the cause.',
      flashback: 'Loud whistle or hissing: close OXYGEN first, then fuel. Flashback burns back into hoses.',
      oxygen: 'Never use oxygen for cleaning or ventilation.',
      stop: 'Recognition only. Never live-work authorization.',
    },
    spotlight: {
      setup: 'SET-UP',
      adjust: 'DROP TEST',
      light: 'STRIKER / NEUTRAL',
      cut: 'CHERRY RED',
      secure: 'FUEL OFF FIRST',
      backfire: 'BACKFIRE',
      flashback: 'FLASHBACK',
      oxygen: 'OXYGEN SAFETY',
      stop: 'RECOGNITION ONLY',
    },
  },
};

/** Every non-math door renders in the same cockpit shell. Unknown topics are honest shells. */
function shellLookFor(door: DoorEntry): JobShellLook {
  const known = JOB_SHELL_LOOKS[door.id];
  if (known) return known;
  const placeholder = door.engine === 'placeholder' || door.steps.every((s) => s.id === 'placeholder');
  return {
    title: door.title,
    eyebrow: placeholder ? 'SHIPFITTER TRAINER · WAITS ON THE BOOK' : 'SHIPFITTER TRAINER · SHELL',
    subtitle: `${door.desc} ${placeholder ? 'UNVERIFIED — waits on the book.' : 'UNVERIFIED sample shell.'}`,
    leadAlert: placeholder ? 'UNVERIFIED — WAITS ON THE BOOK' : 'UNVERIFIED SHELL — SAMPLE ONLY',
    panelHead: placeholder ? 'NO PAPER YET — METHOD NOT CONFIRMED' : `WORKBENCH — ${door.title.toUpperCase()} SHELL`,
    chips: [
      { label: 'TYPE', value: placeholder ? 'Waits on the book' : 'Sample shell' },
      { label: 'STATUS', value: 'UNVERIFIED · unscored' },
      { label: 'PAGES', value: 'Not cited' },
    ],
    lead: {},
    spotlight: {},
  };
}

interface JobFreeze {
  broken: string;
  method: string;
  label: string;
  text: string;
  numbers: boolean;
}

/** First-miss Time-Freeze for job doors: exact broken step, method, different sample numbers. Never this answer. */
const JOB_FREEZE: Record<string, Record<string, JobFreeze>> = {
  manufacturing: {
    'match-piece': {
      broken: 'Match the piece to the list: the piece mark does not match the line you chose.',
      method: 'Read the mark on the piece, then choose the list line with that same mark.',
      label: 'SAMPLE piece P-9',
      text: 'read P-9 on the piece, then choose the list line marked P-9.',
      numbers: true,
    },
    'size-fraction': {
      broken: 'Write the size as a tape fraction: the decimal was not turned into a reduced fraction.',
      method: 'Write the decimal digits over place value, then divide top and bottom by the same number.',
      label: '0.5 in',
      text: '5/10 → ÷5 → 1/2.',
      numbers: true,
    },
    'mark-piece': {
      broken: 'Mark the piece: the piece was not marked after its match was confirmed.',
      method: 'Confirm the piece match first, then set the mark box.',
      label: 'SAMPLE piece P-2',
      text: 'confirm P-2, then mark the piece P-2.',
      numbers: true,
    },
    'check-marks': {
      broken: 'Check marks against the drawing: the check box was not set.',
      method: 'Open the Blueprint drawer, compare the marks with the SAMPLE drawing, then set the check box.',
      label: 'SAMPLE piece P-3',
      text: 'open the Blueprint, compare the marks, then tick the check box.',
      numbers: true,
    },
  },
  'spots-dots': {
    'find-centerline': {
      broken: 'Find the sample centerline: the line you chose is not the labelled centerline.',
      method: 'Look for the line that carries its own centreline label. The frame line and the plate edge do not.',
      label: 'SAMPLE plate FR 42',
      text: 'the centreline is the line that carries its own label beside it.',
      numbers: true,
    },
    rules: {
      broken: 'Spot / dot rules: the rule box is not confirmed.',
      method: 'Spot, dot, cross and tolerance rules wait on the book. Do not guess a tolerance.',
      label: 'SAMPLE plate 12',
      text: 'no tolerance is guessed until the book page is brought.',
      numbers: true,
    },
  },
  safety: {
    'ppe-matrix': {
      broken: 'PPE Matrix acknowledgement is not set.',
      method: 'This item is UNVERIFIED: read the printed book the printed page and ask the instructor. No safety-shoe answer is taught or scored.',
      label: 'SAMPLE safety door',
      text: 'no safety-shoe task-column answer is taught or scored here.',
      numbers: false,
    },
    placeholder: {
      broken: 'Waits on the book: the acknowledge box is not set.',
      method: 'Read the safety reference and ask the instructor. Nothing here is taught or scored.',
      label: 'SAMPLE safety door',
      text: 'no PPE rule is confirmed here; the door stays unscored and never authorizes work.',
      numbers: false,
    },
  },
  tools: {
    adjust: {
      broken: 'Torch settings acknowledgement is not set.',
      method: 'Exact regulator PSI settings are UNVERIFIED: use the printed book and instructor, then do the drop test with supply valves closed.',
      label: 'SAMPLE torch set-up',
      text: 'no PSI answer is taught or scored here; the drop test is mandatory every set-up.',
      numbers: false,
    },
  },
};

function jobFreezeOf(door: DoorEntry, tplId: string): JobFreeze {
  const f = JOB_FREEZE[door.id]?.[tplId];
  if (f) return f;
  const tpl = door.steps.find((s) => s.id === tplId);
  return {
    broken: tpl?.coach_broken_step ?? 'This step is not correct yet.',
    method: tpl?.instruction ?? '',
    label: 'SAMPLE',
    text: 'work the step again in order.',
    numbers: false,
  };
}

export function JobCockpit({ door, draft: saved, initialRoute, onRoute, gate, mathResult, onSave, onDoMath, onOpenDoor, onIssue, onHome }: JobCockpitProps) {
  const inst = useMemo(() => buildJobProblem(door.id), [door.id]);
  const [d, setD] = useState<Draft>(() => {
    let base = saved && saved.done.length === inst.steps.length ? saved : newDraft({}, inst.steps.length);
    const initStage = initialRoute?.stage ?? 'guided';
    const rs = initialRoute?.step;
    if (rs && Number.isFinite(rs) && initStage !== 'twin') {
      base = { ...base, step: Math.max(0, Math.min(base.done.length - 1, rs - 1)) };
    }
    return base;
  });
  const [calc, setCalc] = useState<CalcState>(calcInit);
  const [sheet, setSheet] = useState<SheetTab | null>(null);
  const prevSheetRef = useRef<SheetTab | null>(null);
  const savedSame = !!saved && saved.done.length === inst.steps.length;
  const [stage, setStage] = useState<Stage>(() => initialRoute?.stage ?? (savedSame ? saved?.stage ?? 'guided' : 'guided'));
  const [twinStep, setTwinStep] = useState(() => {
    const fromRoute = initialRoute?.stage === 'twin' ? initialRoute.step : undefined;
    const wanted = fromRoute !== undefined ? fromRoute - 1 : savedSame ? saved?.twinStep ?? 0 : 0;
    return Math.max(0, Math.min(inst.steps.length - 1, wanted));
  });
  const saveRef = useRef(onSave);
  saveRef.current = onSave;
  useEffect(() => saveRef.current({ ...d, stage, twinStep }), [d, stage, twinStep]);
  const onRouteRef = useRef(onRoute);
  onRouteRef.current = onRoute;
  useEffect(() => {
    onRouteRef.current?.({ stage, step: stage === 'twin' ? twinStep + 1 : d.step + 1 });
  }, [stage, twinStep, d.step]);

  if (gate && !gate.open) {
    return (
      <div className="ck-page" data-door={door.id} data-gate="closed">
        <DoorHeader door={door} skill={door.title} onHome={onHome} />
        <div className="ck-gate" data-testid="gate-closed">
          <h2>Blocked: {gate.prereq.title} comes first</h2>
          <p>
            {door.title} / work stays shut until the {gate.prereq.title} checklist is done, in order. ({gate.done.filter(Boolean).length} of{' '}
            {gate.done.length} done)
          </p>
          <ol className="ck-checklist">
            {gate.prereq.steps.map((s, i) => (
              <li key={s.id} className={gate.done[i] ? 'is-done' : ''}>
                <span className="ck-cn">{gate.done[i] ? '✓' : i + 1}</span> {s.title}
              </li>
            ))}
          </ol>
          <button type="button" className="sf-btn sf-btn-accent ck-wide" onClick={() => onOpenDoor(gate.prereq.id)}>
            Open {gate.prereq.title}
          </button>
        </div>
      </div>
    );
  }

  const i = d.step;
  const step = inst.steps[i];
  const tpl = door.steps[i];
  const isGatePrereq = door.id === 'manufacturing';
  const setEntry = (id: string, v: string) => setD((x) => (x.frozen || x.done[x.step] ? x : { ...x, entries: { ...x.entries, [id]: v } }));
  const check = () => {
    if (d.frozen || d.done[i]) return;
    const w = step.firstWrong(d.entries);
    if (w) {
      onIssue(tpl.mistake_ledger_key);
      setD({ ...d, frozen: { step: i, blank: w }, freezes: d.freezes + 1 });
      return;
    }
    const done = d.done.map((v, k) => (k === i ? true : v));
    setD({ ...d, done, solved: done.every(Boolean) });
  };
  const retry = () => {
    if (!d.frozen) return;
    const entries: Entries = { ...d.entries, [d.frozen.blank]: '' };
    setD({ ...d, entries, frozen: null });
  };
  const skip = () => {
    if (d.frozen || d.done[i]) return;
    const entries: Entries = { ...d.entries };
    step.blanks.forEach((b) => (entries[b.id] = b.answer(entries)));
    const done = d.done.map((v, k) => (k === i ? true : v));
    setD({ ...d, entries, done, skipped: true, solved: done.every(Boolean) });
  };
  const locked = d.done[i] || !!d.frozen;
  const result = mathResult && mathResult.step === i ? mathResult.answer : null;
  const mathDoor = step.needsMath ? getDoor(step.needsMath.door) : null;

  /* ---------------- Shared cockpit shell for every job / placeholder door ---------------- */
  const look: JobShellLook = shellLookFor(door);
  if (look) {
    const total = inst.steps.length;
    const curIdx = stage === 'twin' ? twinStep : i;
    const curInst = inst.steps[curIdx];
    const curTpl = door.steps.find((s) => s.id === curInst.tpl) ?? door.steps[0];
    const isTwin = stage === 'twin';
    const isSolo = stage === 'solo';
    const twinEntries: Entries = {};
    inst.steps.forEach((s) => s.blanks.forEach((b) => (twinEntries[b.id] = b.answer(twinEntries))));
    const curEntries = isTwin ? twinEntries : d.entries;
    const frozenHere = !isTwin && !!d.frozen;
    const lockedHere = isTwin || locked;
    const tabs: SheetTab[] = ['teach', 'cheat', 'calc', 'blueprint'];
    const activeTab: SheetTab = sheet && tabs.includes(sheet) ? sheet : 'teach';
    const drawer = activeTab === 'blueprint';
    const openTab = (t: SheetTab | null) => {
      if (t === 'blueprint' && sheet !== 'blueprint') prevSheetRef.current = sheet;
      setSheet(t);
    };
    const closeBlueprint = () => {
      const prev = prevSheetRef.current;
      prevSheetRef.current = null;
      setSheet(prev);
    };

    const leadText = look.lead[curInst.tpl] ?? curTpl.instruction;
    let spotlight = frozenHere ? 'MISTAKE DETECTED' : look.spotlight[curInst.tpl] ?? 'YOUR STEP';
    if (isTwin) spotlight = look.spotlight[curInst.tpl] ?? 'YOUR STEP';
    let progress = 33 + ((i + 1) / total) * 33;
    if (isTwin) progress = ((twinStep + 1) / total) * 33;
    if (isSolo) progress = 66 + ((i + (d.done[i] ? 1 : 0)) / total) * 34;
    if (!isTwin && d.solved) progress = 100;

    const panel = (
      <div data-testid={isTwin ? 'twin' : isSolo ? 'solo' : 'guided'} data-step-id={curInst.id}>
        <Scene mode={door.scene_mode} spot={curTpl.highlight_target} />
      </div>
    );

    /* Answer card: choice options, fraction boxes, or acknowledge mark. */
    const answerUi: ReactNode[] = [];
    curInst.blanks.forEach((b) => {
      if (b.kind === 'choice' && b.options) {
        answerUi.push(
          <div key={b.id} className="ad-opt-list" role="group" aria-label={b.label}>
            {b.options.map((o, idx) => {
              const on = isTwin ? o === b.answer(curEntries) : curEntries[b.id] === o;
              const isFrozen = !isTwin && d.frozen?.blank === b.id && d.entries[b.id] === o;
              return (
                <button
                  key={o}
                  type="button"
                  className={`ad-opt${on ? ' is-on' : ''}${isFrozen ? ' is-frozen' : ''}`}
                  aria-pressed={isTwin ? undefined : curEntries[b.id] === o}
                  disabled={lockedHere}
                  onClick={() => setEntry(b.id, o)}
                >
                  <span className="ad-opt-letter" aria-hidden="true">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{o}</span>
                </button>
              );
            })}
          </div>,
        );
      }
      if (b.kind === 'mark') {
        const on = isTwin ? true : curEntries[b.id] === '1';
        answerUi.push(
          <button
            key={b.id}
            type="button"
            className={`ad-markbtn${on ? ' is-on' : ''}${!isTwin && d.frozen?.blank === b.id ? ' is-frozen' : ''}`}
            aria-pressed={isTwin ? undefined : curEntries[b.id] === '1'}
            disabled={lockedHere}
            onClick={() => setEntry(b.id, d.entries[b.id] === '1' ? '' : '1')}
          >
            <span className="ad-checkbox" aria-hidden="true">
              {on ? '✓' : ''}
            </span>
            <span>{b.label}</span>
          </button>,
        );
      }
    });
    const nums = curInst.blanks.filter((b) => b.kind === 'num');
    if (nums.length) {
      answerUi.push(
        <div key="nums" className="ad-num-row" role="group" aria-label="Fraction answer">
          {nums.map((b, idx) => (
            <span key={b.id} className="ad-num-field">
              <small>{idx === 0 ? 'Top' : 'Bottom'}</small>
              {isTwin ? (
                <span className="ad-num-in is-static">{twinEntries[b.id] ?? ''}</span>
              ) : (
                <input
                  className={`ad-num-in${locked && d.frozen?.blank === b.id ? ' is-frozen' : ''}`}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label={b.label}
                  value={d.entries[b.id] ?? ''}
                  disabled={locked}
                  onChange={(e) => setEntry(b.id, e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                />
              )}
            </span>
          ))}
        </div>,
      );
    }

    const doneHere = !isTwin && d.done[i];
    const qKicker = isTwin
      ? 'WORKED EXAMPLE'
      : doneHere
        ? 'CORRECT ✓'
        : curInst.blanks.some((b) => b.kind === 'choice')
          ? 'CHOOSE ONE'
          : curInst.blanks.some((b) => b.kind === 'num')
            ? 'WRITE THE FRACTION'
            : 'CHECK THE BOX';
    const questionCard = (
      <section className="ad-job-card" key="question">
        <div className={`ad-job-kicker${doneHere ? ' is-done' : ''}`}>{qKicker}</div>
        <p className="ad-job-do">{doneHere ? curTpl.after_state : curTpl.instruction}</p>
        {answerUi}
        {!isTwin && curInst.needsMath && mathDoor && !d.done[i] && (
          <div className="ad-job-math">
            <button type="button" className="ad-opt-math" data-testid="do-math" onClick={() => onDoMath(i)}>
              Do the math → {mathDoor.title}
            </button>
            {result && (
              <p className="ck-small" data-testid="math-result">
                Your math answer: {result}. Now write it here.
              </p>
            )}
          </div>
        )}
        {curInst.note && !isTwin && <p className="ad-job-note">{curInst.note}</p>}
      </section>
    );

    const fb: ReactNode[] = [questionCard];
    if (isTwin) {
      fb.push(
        <Coach key="worked" kind="info" title="Worked step">
          {curInst.show(twinEntries)}
        </Coach>,
      );
    } else {
      if (d.frozen) {
        const fz = jobFreezeOf(door, curInst.tpl);
        fb.push(
          <section className="ad-freeze-card" key="freeze" data-testid="freeze-view">
            <div className="ad-freeze-title">
              <span className="ad-fz-dot" aria-hidden="true" /> TIME-FREEZE DIAGNOSTIC
            </div>
            <div className="ad-fz-row">
              <span className="ad-fz-label ad-fz-red">Broken Step:</span>
              <span>{fz.broken}</span>
            </div>
            <div className="ad-fz-row">
              <span className="ad-fz-label ad-fz-blue">Example method:</span>
              <span>{fz.method}</span>
            </div>
            <div className="ad-fz-ex">
              <span>{`${fz.numbers ? 'Example with different numbers' : 'Example'} (${fz.label}): ${fz.text}`}</span>
            </div>
            <p className="ad-fz-ledger">Only the red box was cleared when you tap Retry. Work this step again yourself.</p>
          </section>,
        );
      }
      if (d.solved) {
        fb.push(
          <div className="ad-solved" key="solved">
            <Coach kind="good" title="Walk-through done (unscored)">
              {isGatePrereq ? 'Manufacturing checklist complete, in order. The Installation gate is open.' : 'Every step in this sample door is done.'}
            </Coach>
            {isGatePrereq && (
              <button type="button" className="ad-retry is-fresh" onClick={() => onOpenDoor('installation')}>
                Open Installation →
              </button>
            )}
          </div>,
        );
      }
    }

    const placeholderDoor = door.engine === 'placeholder' || door.steps.every((s) => s.id === 'placeholder');
    const listLabel =
      door.id === 'manufacturing'
        ? 'MARKING CHECKLIST'
        : door.id === 'spots-dots'
          ? 'SPOT CHECKLIST'
          : door.id === 'safety'
            ? 'SAFETY CHECKLIST'
            : placeholderDoor
              ? 'WAITS ON THE BOOK'
              : `${door.title.toUpperCase()} CHECKLIST`;
    const listKicker = door.id === 'safety' ? 'SAFETY REFERENCE' : listLabel;

    let sheetContent: ReactNode;
    if (activeTab === 'calc') {
      sheetContent = <Calculator state={calc} onPress={(k) => setCalc(calcPress(calc, k))} collapsible />;
    } else if (activeTab === 'cheat') {
      sheetContent = <CheatPanel door={door} />;
    } else if (activeTab === 'blueprint') {
      sheetContent = <BlueprintDrawer initial={door.id === 'manufacturing' ? 'manufacturing' : 'epl'} onClose={closeBlueprint} />;
    } else if (isSolo && !d.solved) {
      sheetContent = (
        <div className="ad-solo-note">
          <strong>SOLO BLANK</strong>
          No checklist and no hints. Work each step yourself, then tap Check.
        </div>
      );
    } else {
      const curMark = isTwin ? twinStep : i;
      sheetContent = (
        <div className="ad-teach-panel">
          <div className="ad-teach-kicker">{listKicker}</div>
          <div className="ad-checklist-card">
            <div className="ad-checklist-head">
              <span aria-hidden="true">✓</span> {listLabel}
            </div>
            <ol className="ad-checklist">
              {inst.steps.map((s, idx) => {
                const done = isTwin ? idx < twinStep : d.done[idx];
                const cur = idx === curMark && !done;
                return (
                  <li key={s.id} className={done ? 'is-done' : cur ? 'is-cur' : ''}>
                    <span className="ad-n">{done ? '✓' : idx + 1}</span>
                    <span>{s.title}</span>
                  </li>
                );
              })}
            </ol>
          </div>
          {door.id === 'safety' && (
            <div className="ad-ref-card" data-testid="safety-checklist">
              <div className="ad-ref-head">SAFETY / PPE BOOK CHECKLIST — UNSCORED REFERENCE</div>
              <ul className="ad-ref-list">
                <li>
                  <b>Start of every shift</b>
                  <span>Complete a JHA (Job Hazard Analysis) of your work area.</span>
                </li>
                <li>
                  <b>Clothing</b>
                  <span>Long pants and long-sleeve natural-fiber shirt; welding jacket in the lab; no shorts, hoodies, or synthetics.</span>
                </li>
                <li>
                  <b>Steel-toe boots</b>
                  <span>All leather, steel/composite toe, minimum 5 inches high; heel 3/8 to 1-1/2 inches.</span>
                </li>
                <li>
                  <b>Eye, face, head</b>
                  <span>Safety glasses, goggles, face shield; helmet lens minimum shade 10. Arc UV causes arc burn and flash burn.</span>
                </li>
                <li>
                  <b>Hearing and gloves</b>
                  <span>Earplugs required — ear buds are not acceptable. Gloves when burning and welding.</span>
                </li>
                <li>
                  <b>Grinding and hot work</b>
                  <span>Grinding: goggles + face shield + shroud. Cover nearby flammables with nonflammable blankets.</span>
                </li>
                <li>
                  <b>PPE Matrix</b>
                  <span>UNVERIFIED — no answer drilled. Check the printed book the printed page / instructor.</span>
                </li>
                <li>
                  <b>Damaged PPE and stop work</b>
                  <span>Replace damaged PPE before any task. Ask the instructor when unsure.</span>
                </li>
              </ul>
              <p className="ad-ref-warn">BOOK-TRACED REFERENCE ONLY — NEVER WORK AUTHORIZATION. EB / INSTRUCTOR AND THE PRINTED PPE MATRIX OVERRIDE.</p>
            </div>
          )}
          {door.id === 'tools' && (
            <div className="ad-ref-card" data-testid="tools-checklist">
              <div className="ad-ref-head">TORCH RECOGNITION — BOOK CH. 4 (UNSCORED)</div>
              <ul className="ad-ref-list">
                <li>
                  <b>Set up</b>
                  <span>Inspect, caps off, crack valves standing to the side, trace lines, regulators on with screws backed off, ID tags on hoses.</span>
                </li>
                <li>
                  <b>Adjust and drop-test</b>
                  <span>Regulator PSI settings UNVERIFIED — no PSI answer drilled. Use printed book/instructor; torch valves closed; line pressure Drop Test mandatory every set-up.</span>
                </li>
                <li>
                  <b>Light</b>
                  <span>Striker only. Neutral flame is clear blue; trim the feather with cutting oxygen.</span>
                </li>
                <li>
                  <b>Cut</b>
                  <span>Soapstone line, preheat to bright cherry red, cutting oxygen trigger, vertical tip, uniform speed.</span>
                </li>
                <li>
                  <b>Secure</b>
                  <span>Normal order: fuel off first, then oxygen; supply off; bleed lines; back off regulators; disconnect.</span>
                </li>
                <li>
                  <b>Backfire vs flashback</b>
                  <span>Backfire: popping, flame out — close fuel first, then oxygen. Flashback: loud whistle/hissing — close OXYGEN first, then fuel (only exception).</span>
                </li>
                <li>
                  <b>Oxygen safety</b>
                  <span>Never use oxygen for cleaning or ventilation. Check valves help prevent flashback to the hoses.</span>
                </li>
              </ul>
              <p className="ad-ref-warn">SIMULATION / RECOGNITION ONLY — NEVER LIVE TORCH WORK. CONFIRM SETTINGS AND CHARTS WITH THE PRINTED BOOK AND INSTRUCTOR.</p>
            </div>
          )}
          {placeholderDoor && (
            <div className="ad-ref-card" data-testid="placeholder-list">
              <div className="ad-ref-head">WAITS ON THE BOOK — EXACT LIST (NOT BUILT, NOT SCORED)</div>
              <ul className="ad-ref-list">
                <li>
                  <b>Math placeholders</b>
                  <span>{DOORS.filter((d) => d.engine === 'placeholder').map((d) => d.title).join(' · ')}</span>
                </li>
                <li>
                  <b>Adding Fractions</b>
                  <span>Playable generic practice only — book method UNVERIFIED (not book truth, not scored).</span>
                </li>
              </ul>
              <p className="ad-ref-warn">NOTHING HERE IS TAUGHT OR SCORED. BRING THE BOOK PAGE TO HARK.</p>
            </div>
          )}
          {(door.id === 'manufacturing' || door.id === 'blueprint' || door.id === 'installation') && (
            <div className="ad-ref-card" data-testid="flags-card">
              <div className="ad-ref-head">FLAGGED UNSCORED — CONFIRM WITH BOOK / BLUEPRINT / INSTRUCTOR</div>
              <ul className="ad-ref-list">
                <li>
                  <b>RFR 77 vs RFR 65</b>
                  <span>Book pages disagree on the frame line side — do not pick one.</span>
                </li>
                <li>
                  <b>J0039 J/E vs K/F</b>
                  <span>Sheet 19 vs JSI paired conflict — stop and ask; no chosen pair is drilled.</span>
                </li>
                <li>
                  <b>Bevel 6-3 · C1V.2 root/angle</b>
                  <span>Inference / root / angle UNVERIFIED.</span>
                </li>
                <li>
                  <b>BAJ / datum · six markings · arrow place</b>
                  <span>Term, format, direction and placement UNVERIFIED until confirmed.</span>
                </li>
                <li>
                  <b>EB procedure · tolerances · page ranges</b>
                  <span>UNVERIFIED — sample steps only; never a real work instruction.</span>
                </li>
              </ul>
              <p className="ad-ref-warn">UNSCORED REFERENCES. NOTHING HERE IS AN EB PROCEDURE OR TOLERANCE.</p>
            </div>
          )}
          {door.id === 'classroom' && (
            <div className="ad-ref-card" data-testid="classroom-note">
              <div className="ad-ref-head">PICTURE 08 MISSING — NO DIMENSIONS OR SPACING INVENTED</div>
              <ul className="ad-ref-list">
                <li>
                  <b>Classroom Cell</b>
                  <span>Drawn 2D schematic only. Real cell dimensions, spacing, tools and tolerances await the book / blueprint / instructor.</span>
                </li>
                <li>
                  <b>Boat Scale is separate</b>
                  <span>Boat Scale door is its own shell; this classroom door never pretends to be the whole boat.</span>
                </li>
              </ul>
              <p className="ad-ref-warn">SAMPLE SCENE ONLY. NOT TO SCALE. NO REAL DIMENSIONS.</p>
            </div>
          )}
        </div>
      );
    }

    /* navigation */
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

    if (isTwin) {
      backDisabled = twinStep === 0;
      onBack = () => setTwinStep((n) => Math.max(0, n - 1));
      forwardDisabled = false;
      onForward = () => {
        if (twinStep >= total - 1) {
          setStage('guided');
          setTwinStep(0);
        } else setTwinStep((n) => Math.min(total - 1, n + 1));
      };
    } else {
      backDisabled = isSolo || i === 0 || !!d.frozen;
      onBack = () => setD({ ...d, step: Math.max(0, i - 1), frozen: null });
      skipDisabled = isSolo || isGatePrereq || locked;
      onSkip = skip;
      if (d.done[i]) {
        checkDisabled = true;
      } else if (d.frozen) {
        checkLabel = 'Retry';
        onCheck = retry;
        checkDisabled = false;
      } else {
        checkLabel = 'Check';
        onCheck = check;
        checkDisabled = false;
      }
      forwardDisabled = !d.done[i] || i >= total - 1 || d.solved;
      onForward = () => setD({ ...d, step: Math.min(total - 1, i + 1) });
    }

    return (
      <MathCockpitShell
        mode="study"
        doorId={door.id}
        testId={`${door.id}-cockpit`}
        stage={stage}
        onStage={(nextStage) => {
          setStage(nextStage);
          prevSheetRef.current = null;
          setSheet(null);
        }}
        onClose={onHome}
        onBlueprint={() => openTab('blueprint')}
        progress={progress}
        status="UNVERIFIED"
        statusTone="amber"
        eyebrow={look.eyebrow}
        timeFreeze={frozenHere}
        frozen={frozenHere}
        spotlightAlert={frozenHere}
        title={look.title}
        subtitle={look.subtitle}
        leadAlert={look.leadAlert}
        panelHead={look.panelHead}
        chips={look.chips}
        leadText={leadText}
        panel={panel}
        spotlight={spotlight}
        note=""
        feedback={<div className="ad-feedback-stack">{fb}</div>}
        tabs={tabs}
        activeTab={activeTab}
        onTab={openTab}
        sheetContent={sheetContent}
        sheetCollapsed={(frozenHere || isTwin) && !drawer}
        drawer={drawer}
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

  /* ---------------- Older doors (gate/blueprint/installation/boat/classroom/tools) ---------------- */
  const blanksUi = step.blanks.map((b) => {
    const frozen = d.frozen?.blank === b.id;
    if (b.kind === 'choice')
      return (
        <div key={b.id} className="ck-choices" role="group" aria-label={b.label}>
          {b.options!.map((o) => (
            <button
              key={o}
              type="button"
              className={`ck-choice${d.entries[b.id] === o ? ' is-on' : ''}${frozen && d.entries[b.id] === o ? ' is-frozen' : ''}`}
              aria-pressed={d.entries[b.id] === o}
              disabled={locked}
              onClick={() => setEntry(b.id, o)}
            >
              {o}
            </button>
          ))}
        </div>
      );
    if (b.kind === 'mark')
      return (
        <button
          key={b.id}
          type="button"
          className={`pp-mark ck-markbtn${d.entries[b.id] === '1' ? ' is-on' : ''}${frozen ? ' is-frozen' : ''}`}
          aria-pressed={d.entries[b.id] === '1'}
          disabled={locked}
          onClick={() => setEntry(b.id, d.entries[b.id] === '1' ? '' : '1')}
        >
          {d.entries[b.id] === '1' ? `✓ ${b.label}` : b.label}
        </button>
      );
    return null;
  });
  const numBlanks = step.blanks.filter((b) => b.kind === 'num');

  return (
    <div className="ck-page" data-door={door.id} data-step-id={step.id}>
      <DoorHeader door={door} skill={door.title} onHome={onHome} />
      <Scene mode={door.scene_mode} spot={tpl.highlight_target} />
      <StepBar index={i} total={inst.steps.length} title={step.title} done={d.done} />
      <Checklist titles={inst.steps.map((s) => s.title)} index={i} done={d.done} />
      <InstructionCard tpl={tpl} />
      {step.note && <p className="ck-note">{step.note}</p>}
      {step.needsMath && mathDoor && (
        <div className="ck-mathjump">
          <button type="button" className="sf-btn sf-btn-accent ck-wide" data-testid="do-math" disabled={d.done[i]} onClick={() => onDoMath(i)}>
            Do the math → {mathDoor.title}
          </button>
          {result && <p className="ck-small" data-testid="math-result">Your math answer: {result}. Now write it here.</p>}
        </div>
      )}
      <section className="ck-card ck-answer" aria-label="Your answer">
        <div className="ck-sub">Your answer</div>
        {blanksUi}
        {numBlanks.length === 2 && (
          <span className="pp-frac ck-jobfrac">
            {numBlanks.map((b, k) => (
              <span key={b.id} style={{ display: 'contents' }}>
                {locked ? (
                  <span className={`pp-box is-static${d.frozen?.blank === b.id ? ' is-frozen' : ''}`}>{d.entries[b.id] || '\u00a0'}</span>
                ) : (
                  <input
                    className="pp-box is-spot"
                    inputMode="numeric"
                    aria-label={b.label}
                    data-blank={b.id}
                    placeholder="?"
                    value={d.entries[b.id] ?? ''}
                    onChange={(e) => setEntry(b.id, e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                  />
                )}
                {k === 0 && <span className="pp-slash" aria-hidden="true" />}
              </span>
            ))}
          </span>
        )}
      </section>
      {d.frozen && (
        <Coach kind="bad" title="Time-Freeze">
          {`Step ${i + 1} of ${inst.steps.length} · ${step.title}. ${step.fix(d.entries)}`}
        </Coach>
      )}
      {!d.done[i] &&
        (d.frozen ? (
          <button type="button" className="sf-btn sf-btn-amber ck-wide" onClick={retry}>
            Retry this step
          </button>
        ) : (
          <button type="button" className="sf-btn sf-btn-amber ck-wide" onClick={check}>
            Check step {i + 1}
          </button>
        ))}
      {d.done[i] && (
        <Coach kind="good" title="AFTER">
          {tpl.after_state}
        </Coach>
      )}
      <div className="ck-nav">
        <button type="button" className="sf-btn sf-btn-ghost" disabled={i === 0} onClick={() => setD({ ...d, step: i - 1, frozen: null })}>
          ◀ Back
        </button>
        {!isGatePrereq && (
          <button type="button" className="sf-btn sf-btn-ghost" disabled={locked} onClick={skip}>
            Skip known
          </button>
        )}
        <button type="button" className="sf-btn sf-btn-accent" disabled={!d.done[i] || i >= inst.steps.length - 1} onClick={() => setD({ ...d, step: i + 1 })}>
          Forward ▶
        </button>
      </div>
      {isGatePrereq && <p className="ck-small">Checklist in order: no skipping. Installation opens only when all {inst.steps.length} are done.</p>}
      {d.solved && (
        <div className="ck-done">
          <Coach kind="good" title="Walk-through done (unscored)">
            {isGatePrereq ? 'Manufacturing checklist complete, in order. The Installation gate is open.' : 'Every step in this sample door is done.'}
          </Coach>
          {isGatePrereq && (
            <button type="button" className="sf-btn sf-btn-go ck-wide" onClick={() => onOpenDoor('installation')}>
              Open Installation →
            </button>
          )}
        </div>
      )}
      <BottomSheet
        tabs={['teach', 'cheat', 'calc', 'blueprint']}
        open={sheet}
        setOpen={setSheet}
        panels={{
          teach: <TeachPanel door={door} tpl={tpl} />,
          cheat: <CheatPanel door={door} />,
          calc: <Calculator state={calc} onPress={(k) => setCalc(calcPress(calc, k))} />,
          blueprint: (
            <div data-testid="blueprint-drawer">
              <Scene mode="blueprint" spot="" />
              <p className="ck-small">SAMPLE drawing for practice — not an EB drawing. Close to return to Step {i + 1}.</p>
            </div>
          ),
        }}
      />
    </div>
  );
}
