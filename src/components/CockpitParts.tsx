import { useId, useState, type ReactNode } from 'react';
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
  safety: 'Safety / PPE',
  tools: 'Tools / Torch',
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

export type BpCategory = 'epl' | 'jsj' | 'manufacturing' | 'installation';

const BP_CATEGORIES: { id: BpCategory; label: string }[] = [
  { id: 'epl', label: 'EPL' },
  { id: 'jsj', label: 'JSJ' },
  { id: 'manufacturing', label: 'Manufacturing' },
  { id: 'installation', label: 'Installation' },
];

/** Blueprint drawer body shared by the cockpit shell. SAMPLE reference only: no EB drawing, no real size. */
export function BlueprintDrawer({ initial = 'epl', onClose }: { initial?: BpCategory; onClose: () => void }) {
  const [cat, setCat] = useState<BpCategory>(initial);
  const gridId = useId().replace(/:/g, '');
  const label = BP_CATEGORIES.find((c) => c.id === cat)!.label;
  return (
    <div className="ad-bp-drawer" data-testid="blueprint-drawer">
      <div className="ad-bp-head">
        <span className="ad-bp-title">
          <BookOpen size={18} aria-hidden="true" />
          <span>
            <strong>BLUEPRINT —</strong>
            <b>REFERENCE ONLY</b>
          </span>
        </span>
        <button type="button" className="ad-bp-close" onClick={onClose}>
          <X size={16} aria-hidden="true" />
          <span>
            <b>Close</b>
            <small>Returns to same step</small>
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
        <span className="ad-bp-badge">SAMPLE · REFERENCE ONLY</span>
        <svg viewBox="0 0 420 240" role="img" aria-label={`Sample ${label} reference drawing. Not an EB drawing.`}>
          <defs>
            <pattern id={gridId} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" fill="none" stroke="#123056" strokeWidth="1" />
            </pattern>
          </defs>
          <rect x="1" y="1" width="418" height="238" rx="5" fill="#071a33" stroke="#3a6fa8" strokeWidth="2" />
          <rect x="2" y="2" width="416" height="236" rx="4" fill={`url(#${gridId})`} />
          <text x="210" y="128" fill="#9fc6ff" opacity="0.14" fontSize="31" fontWeight="900" letterSpacing="3" textAnchor="middle">
            SAMPLE REFERENCE
          </text>
          <g fill="none" stroke="#56c7ff" strokeWidth="2">
            <rect x="92" y="48" width="196" height="98" rx="6" fill="rgba(22, 70, 122, 0.35)" />
            <path d="M92 48h34v98H92M254 48h34v98h-34" stroke="#3a86c8" strokeWidth="1.4" />
            <rect x="128" y="68" width="124" height="58" rx="4" stroke="#7f8cff" strokeWidth="1.5" strokeDasharray="5 4" />
          </g>
          <line x1="186" y1="36" x2="186" y2="162" stroke="#b266ff" strokeWidth="2" strokeDasharray="11 4 2 4" />
          <line x1="186" y1="162" x2="234" y2="162" stroke="#7f8cff" strokeWidth="1.5" />
          <text x="238" y="166" fill="#c9b6ff" fontSize="9" fontWeight="700">SAMPLE CL</text>
          {[74, 154, 238, 318].map((x) => (
            <circle key={x} cx={x} cy="97" r="4.5" fill="#0a2342" stroke="#56c7ff" strokeWidth="1.6" />
          ))}
          <g stroke="#8fbce8" strokeWidth="1.2" fill="none">
            <line x1="92" y1="192" x2="262" y2="192" />
            <path d="M92 192l7-3v6zM262 192l-7-3v6z" fill="#8fbce8" stroke="none" />
          </g>
          <text x="177" y="187" fill="#8fbce8" fontSize="8.5" fontWeight="700" textAnchor="middle">SAMPLE LENGTH</text>
          <g>
            <rect x="278" y="166" width="130" height="60" rx="3" fill="#06152b" stroke="#3a6fa8" strokeWidth="1.4" />
            <line x1="278" y1="186" x2="408" y2="186" stroke="#3a6fa8" strokeWidth="1" />
            <line x1="278" y1="206" x2="408" y2="206" stroke="#3a6fa8" strokeWidth="1" />
            <text x="285" y="180" fill="#9dc5ef" fontSize="8" fontWeight="700">DWG TYPE: SAMPLE</text>
            <text x="285" y="200" fill="#9dc5ef" fontSize="8" fontWeight="700">SCALE: NTS</text>
            <text x="285" y="220" fill="#9dc5ef" fontSize="8" fontWeight="700">SHEET 1 OF 1</text>
          </g>
        </svg>
      </div>
      <p className="ad-bp-note">
        SAMPLE {label} reference. Not an EB drawing. No real dimensions or tolerances. Close to return to your step.
      </p>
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
