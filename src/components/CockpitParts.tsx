import { useState, type ReactNode } from 'react';
import { BookOpen, X } from 'lucide-react';
import { isScored } from '../engine/registry';
import type { DoorEntry, StepTemplate } from '../engine/types';

export type SheetTab = 'teach' | 'cheat' | 'calc' | 'blueprint';
const DOOR_KIND: Record<DoorEntry['door_type'], string> = {
  math: 'one operation',
  blueprint: 'Blueprint',
  manufacturing: 'Manufacturing',
  installation: 'Installation',
  'spots-dots': 'Spots and Dots',
  boat: 'Boat Scale',
  classroom: 'Classroom Cell',
  test: 'Test Readiness',
};
const TAB_NAMES: Record<SheetTab, string> = { teach: 'Teach', cheat: 'Cheat Sheet', calc: 'Calculator', blueprint: 'Blueprint' };

export function StatusTag({ door }: { door: DoorEntry }) {
  const scored = isScored(door);
  return (
    <span className={`ck-status ${scored ? 'is-ver' : 'is-unv'}`} data-scored={String(scored)}>
      {scored ? 'VERIFIED · scored' : 'UNVERIFIED · unscored'}
      {!scored && <span className="ck-status-note"> — {door.status_note}</span>}
    </span>
  );
}

export function DoorHeader({ door, skill, onHome, children }: { door: DoorEntry; skill: string; onHome: () => void; children?: ReactNode }) {
  return (
    <div className="ck-head">
      <div className="ck-titles">
        <div className="ck-door">
          <button type="button" className="ck-homelink" onClick={onHome}>
            ← Home
          </button>{' '}
          {door.door_type === 'math' ? 'Math door' : door.door_type === 'test' ? 'Test door' : 'Job door'} · {DOOR_KIND[door.door_type]}
        </div>
        <h1 className="ck-skill">{skill}</h1>
        <StatusTag door={door} />
      </div>
      {children}
    </div>
  );
}

export function StepBar({ index, total, title, done }: { index: number; total: number; title: string; done: boolean[] }) {
  return (
    <div className="ck-stepbar" data-step={index + 1} data-total={total}>
      <div className="ck-stepcount">
        Step {index + 1} of {total}
      </div>
      <div className="ck-steptitle">{title}</div>
      <div className="ck-dots" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`ck-dot${done[i] ? ' is-done' : ''}${i === index ? ' is-cur' : ''}`} />
        ))}
      </div>
    </div>
  );
}

export function Checklist({ titles, index, done }: { titles: string[]; index: number; done: boolean[] }) {
  return (
    <ol className="ck-checklist" aria-label="Checklist">
      {titles.map((t, i) => (
        <li key={i} className={`${done[i] ? 'is-done' : ''}${i === index ? ' is-cur' : ''}`}>
          <span className="ck-cn">{done[i] ? '✓' : i + 1}</span> {t}
        </li>
      ))}
    </ol>
  );
}

export function InstructionCard({ tpl, action, collapsed }: { tpl: StepTemplate; action?: string; collapsed?: boolean }) {
  const order = (
    <>
      <div className="ck-sub">Order</div>
      <ol className="ck-order">
        {tpl.procedure_order.map((o) => (
          <li key={o}>{o}</li>
        ))}
      </ol>
      <div className="ck-sub">Why now</div>
      <p className="ck-why">{tpl.why}</p>
    </>
  );
  return (
    <section className="ck-card" aria-label="Do this now">
      <div className="ck-sub">Do this now</div>
      <p className="ck-do">{action ?? tpl.instruction}</p>
      {collapsed ? (
        <details className="ck-more">
          <summary>Show order and why</summary>
          {order}
        </details>
      ) : (
        order
      )}
    </section>
  );
}

export function Coach({ kind, title, children }: { kind: 'bad' | 'good' | 'info'; title: string; children: ReactNode }) {
  return (
    <div className={`sf-coach ck-coach is-${kind}`} role={kind === 'bad' ? 'alert' : 'status'} data-testid={kind === 'bad' ? 'freeze' : undefined}>
      <strong>{title}</strong> <span>{children}</span>
    </div>
  );
}

export function TeachPanel({ door, tpl }: { door: DoorEntry; tpl: StepTemplate | null }) {
  return (
    <div className="ck-teach">
      {tpl && (
        <>
          <h3>{tpl.title}</h3>
          <dl>
            <dt>Before</dt>
            <dd>{tpl.before_state}</dd>
            <dt>Do this</dt>
            <dd>{tpl.instruction}</dd>
            <dt>Order</dt>
            <dd>{tpl.procedure_order.join(' ')}</dd>
            <dt>Why</dt>
            <dd>{tpl.why}</dd>
            <dt>Checked by</dt>
            <dd>{tpl.check}</dd>
            <dt>After</dt>
            <dd>{tpl.after_state}</dd>
            <dt>Common trap</dt>
            <dd>{tpl.common_trap}</dd>
          </dl>
        </>
      )}
      <p className="ck-source">Source: {door.source}</p>
    </div>
  );
}

export function CheatPanel({ door }: { door: DoorEntry }) {
  return (
    <div className="ck-cheat">
      <h3>{door.title}</h3>
      <p className="ck-small">{isScored(door) ? 'VERIFIED method.' : `UNVERIFIED — ${door.status_note}.`}</p>
      <ol>
        {door.steps.map((s) => (
          <li key={s.id}>
            <strong>{s.title}:</strong> {s.instruction}
          </li>
        ))}
      </ol>
      {door.calculator_key_sequence && <p className="ck-small">Calculator check: {door.calculator_key_sequence}</p>}
    </div>
  );
}

export type BpCategory = 'epl' | 'jsi' | 'manufacturing' | 'installation';

const BP_CATEGORIES: { id: BpCategory; label: string }[] = [
  { id: 'epl', label: 'EPL' },
  { id: 'jsi', label: 'JSI' },
  { id: 'manufacturing', label: 'Manufacturing' },
  { id: 'installation', label: 'Installation' },
];

interface BpContent {
  title: string;
  columns: string[];
  rows: string[][];
  chain: string[];
  note: string;
}

const BP_FLAGS = [
  'RFR 77 vs RFR 65: book pages disagree on the frame line side — do not pick one.',
  'J0039 J/E (Sheet 19) vs K/F (JSI): paired conflict — stop and ask; no chosen pair is drilled.',
  'Bevel 6-3 inference; C1V.2 root / angle UNVERIFIED.',
  'EB procedure, tolerances, and page ranges await the book, blueprint, or instructor.',
];

/** SAMPLE-only package chain. Real book/blueprint field structure, invented sample values. */
const BP_CONTENT: Record<BpCategory, BpContent> = {
  epl: {
    title: 'EPL — Engineering Parts List (SAMPLE)',
    columns: ['Piece mark', 'Assembly', 'Sheet', 'Zone', 'Material', 'Thickness', 'Remarks'],
    rows: [
      ['SAMPLE-P1', 'SAMPLE-A1', 'Sheet 19', '2C', 'SAMPLE steel', 'SAMPLE 0.375 in', 'sample row'],
      ['SAMPLE-P2', 'SAMPLE-A1', 'Sheet 19', '3C', 'SAMPLE steel', 'SAMPLE 0.500 in', 'sample row'],
      ['SAMPLE-P3', 'SAMPLE-A1', 'Sheet 20', '2C', 'SAMPLE steel', 'SAMPLE 0.500 in', 'sample row'],
    ],
    chain: [
      '1. Find the piece mark on the SAMPLE drawing.',
      '2. Match every character in the EPL and read across that one row only: assembly, sheet, zone, material, thickness.',
      '3. Check EPL sheet and zone against the drawing and the JSI.',
    ],
    note: 'SAMPLE EPL rows. Not an EB parts list. Real EPL values are UNVERIFIED until read in the book / real blueprint.',
  },
  jsi: {
    title: 'JSI — Joint / Surface Index (SAMPLE)',
    columns: ['Joint no.', 'Sheet', 'Zone', 'Material', 'Thickness', 'WS letter / symbol', 'Inspection', 'Remarks'],
    rows: [
      ['SAMPLE-J1', 'Sheet 19', '2C', 'SAMPLE steel', 'SAMPLE 0.375 in', 'SAMPLE-WS · sample symbol', 'SAMPLE VT', 'sample row'],
      ['SAMPLE-J2', 'Sheet 20', '2C', 'SAMPLE steel', 'SAMPLE 0.500 in', 'SAMPLE-WS · sample symbol', 'SAMPLE VT', 'sample row'],
      ['SAMPLE-J3', 'Sheet 19', '3C', 'SAMPLE steel', 'SAMPLE 0.375 in', 'SAMPLE-WS · sample symbol', 'SAMPLE VT', 'sample row'],
    ],
    chain: [
      '1. From the EPL row, take the sheet and zone to the JSI.',
      '2. Match the joint row for the same sheet and zone; read joint no., material, thickness, WS letter / symbol, inspection.',
      '3. EPL and JSI sheet / zone must agree. Stop on a mismatch.',
    ],
    note: 'SAMPLE JSI rows. Joint and material come from the JSI row, never guessed from the weld symbol. EB values UNVERIFIED.',
  },
  manufacturing: {
    title: 'Manufacturing sheet — six sample markings (SAMPLE)',
    columns: ['Check', 'Sample value', 'Status'],
    rows: [
      ['Verify piece mark', 'SAMPLE-P1', 'sample only'],
      ['Measure length and width', 'SAMPLE drawing / list only', 'EB dimensions UNVERIFIED'],
      ['Mark identity', 'SAMPLE-P1', 'EB detail UNVERIFIED'],
      ['Mark reference / datum (BAJ / datum)', 'SAMPLE place only', 'term, format and place UNVERIFIED'],
      ['Mark weld (joint no. + WS letter + symbol)', 'SAMPLE joint row', 'EB detail UNVERIFIED'],
      ['Mark arrow place and direction', 'SAMPLE place only', 'EB place and direction UNVERIFIED'],
      ['Teacher check', 'Required before release', 'sample sequence only'],
    ],
    chain: [
      '1. Verify the piece mark against the list / EPL.',
      '2. Measure length and width from the real drawing; never invent a tolerance.',
      '3. Mark identity, reference / datum, weld, then arrow place and direction.',
      '4. Teacher check before the piece moves on. This is a SAMPLE sequence.',
    ],
    note: 'SAMPLE manufacturing sheet. BAJ / datum, six markings, arrow place and direction, EB procedure, tolerances and page ranges are UNVERIFIED until the book, blueprint, or instructor confirms them.',
  },
  installation: {
    title: 'Installation sheet — fit and weld chain (SAMPLE)',
    columns: ['Step', 'Sample value', 'Status'],
    rows: [
      ['Orient', 'Low frame numbers FWD, high AFT', 'direction rule (Will brief)'],
      ['Fit to centerline / main axis', 'SAMPLE marked line', 'spacing / tolerance UNVERIFIED'],
      ['Check fit-up', 'Real drawing / instructor only', 'tolerance value UNVERIFIED'],
      ['Check weld points', 'JSI row + weld symbol', 'sample only; weld size / procedure UNVERIFIED'],
      ['Teacher check', 'Required after fit and weld points', 'sample sequence only'],
    ],
    chain: [
      '1. Orient from frame numbers, then port / starboard.',
      '2. Fit to the marked centerline / main axis and check tolerance from the real drawing.',
      '3. Confirm weld points from the JSI row and weld symbol.',
      '4. Teacher check. Never a live-work instruction.',
    ],
    note: 'SAMPLE installation sheet. Fit / weld procedure, tolerances, spacing, and page ranges are UNVERIFIED until the book, blueprint, or instructor confirms them.',
  },
};

/** Blueprint drawer body shared by the cockpit shell. SAMPLE chain and tables only: no EB drawing, no real size. */
export function BlueprintDrawer({ initial = 'epl', onClose }: { initial?: BpCategory; onClose: () => void }) {
  const [cat, setCat] = useState<BpCategory>(initial);
  const content = BP_CONTENT[cat];
  return (
    <div className="ad-bp-drawer" data-testid="blueprint-drawer">
      <div className="ad-bp-head">
        <span className="ad-bp-title">
          <BookOpen size={18} aria-hidden="true" />
          <span>
            <strong>BLUEPRINT —</strong>
            <b>SAMPLE PACKAGE</b>
          </span>
        </span>
        <button type="button" className="ad-bp-close" onClick={onClose} data-testid="bp-close">
          <X size={16} aria-hidden="true" />
          <span>
            <b>Close</b>
            <small>Returns to same tab and step</small>
          </span>
        </button>
      </div>
      <div className="ad-bp-cats" role="tablist" aria-label="Blueprint category">
        {BP_CATEGORIES.map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="ad-bp-sheet">
        <div className="ad-bp-sheet-head">
          <span className="ad-bp-badge">SAMPLE · REFERENCE ONLY</span>
          <strong>{content.title}</strong>
        </div>
        <div className="ad-bp-tablewrap" role="region" aria-label={`${content.title} table`} tabIndex={0}>
          <table className="ad-bp-table" data-testid={`bp-table-${cat}`}>
            <thead>
              <tr>
                {content.columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {content.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, i) => (
                    <td key={i}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ad-bp-chain" data-testid="bp-chain">
          <b>SAMPLE CHAIN — PIECE MARK → EPL → JSI → VIEW → DIMENSION</b>
          <ol>
            {content.chain.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
        </div>
        <div className="ad-bp-flags" data-testid="bp-flags">
          <b>FLAGGED UNSCORED — CONFIRM WITH BOOK / BLUEPRINT / INSTRUCTOR</b>
          <ul>
            {BP_FLAGS.map((flag) => (
              <li key={flag}>{flag}</li>
            ))}
          </ul>
        </div>
      </div>
      <p className="ad-bp-note">{content.note} Close to return to the same tab and step.</p>
    </div>
  );
}

export function BottomSheet({
  tabs,
  open,
  setOpen,
  panels,
  note,
}: {
  tabs: SheetTab[];
  open: SheetTab | null;
  setOpen: (t: SheetTab | null) => void;
  panels: Partial<Record<SheetTab, ReactNode>>;
  note?: string;
}) {
  return (
    <>
      {open && (
        <div className="ck-sheet" role="dialog" aria-label={TAB_NAMES[open]} data-testid={`sheet-${open}`}>
          <div className="ck-sheet-head">
            <strong>{TAB_NAMES[open]}</strong>
            <button type="button" className="ck-sheet-close" onClick={() => setOpen(null)}>
              Close ✕ <span className="ck-small">back to your step</span>
            </button>
          </div>
          {note && <p className="ck-small ck-sheet-note">{note}</p>}
          <div className="ck-sheet-body">{panels[open]}</div>
        </div>
      )}
      <nav className="ck-tabbar" aria-label="Help tabs">
        {tabs.map((t) => (
          <button key={t} type="button" aria-pressed={open === t} data-tab={t} onClick={() => setOpen(open === t ? null : t)}>
            {TAB_NAMES[t]}
          </button>
        ))}
      </nav>
    </>
  );
}
