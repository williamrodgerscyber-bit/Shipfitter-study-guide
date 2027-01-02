import { useLayoutEffect, useRef, type ReactNode } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator as CalculatorIcon,
  ChevronLeft,
  Columns3,
  Expand,
  Eye,
  GraduationCap,
  ListChecks,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import type { Stage } from '../engine/storage';
import type { SheetTab } from './CockpitParts';

const TAB_LABEL: Record<SheetTab, string> = {
  teach: 'Teach',
  calc: 'Calculator',
  cheat: 'Cheat',
  blueprint: 'Blueprint',
};

const TAB_ICON: Record<SheetTab, ReactNode> = {
  teach: <GraduationCap size={15} aria-hidden="true" />,
  calc: <CalculatorIcon size={15} aria-hidden="true" />,
  cheat: <Zap size={15} aria-hidden="true" />,
  blueprint: <BookOpen size={15} aria-hidden="true" />,
};

const STAGES: { id: Stage; label: string }[] = [
  { id: 'twin', label: 'Watch Twin' },
  { id: 'guided', label: 'Checklist' },
  { id: 'solo', label: 'Solo Blank' },
];

export interface MathCockpitShellProps {
  mode: 'study' | 'test' | 'jump';
  /** Top bar pill text when the stage tabs are not shown (test / open-book mode). */
  pillLabel?: string;
  doorId?: string;
  testId?: string;
  stage: Stage;
  onStage: (stage: Stage) => void;
  onClose: () => void;
  onBlueprint: () => void;
  progress: number;
  status: string;
  statusTone?: 'green' | 'cyan' | 'amber';
  /** Small brand line above the title (e.g. SHIPFITTER TRAINER). */
  eyebrow?: string;
  timeFreeze?: boolean;
  frozen?: boolean;
  spotlightAlert?: boolean;
  title: string;
  subtitle: string;
  /** Amber warning tag over the Lead Fitter bubble (e.g. UNVERIFIED LABEL DETAILS). */
  leadAlert?: string;
  /** Panel title. Defaults to the hand-calculation heading. */
  panelHead?: string;
  /** Drawer view: hide chips, panel and feedback so the sheet body fills the screen. */
  drawer?: boolean;
  chips?: { label: string; value: string }[];
  leadText: string;
  panel: ReactNode;
  spotlight: string;
  note: string;
  feedback?: ReactNode;
  tabs: SheetTab[];
  activeTab: SheetTab | null;
  onTab: (tab: SheetTab) => void;
  sheetContent: ReactNode;
  /** Hide the sheet body and keep only the tab bar (e.g. Solo Time-Freeze, Blueprint drawer). */
  sheetCollapsed?: boolean;
  onBack: () => void;
  backDisabled?: boolean;
  onSkip: () => void;
  skipDisabled?: boolean;
  checkLabel: string;
  onCheck: () => void;
  checkDisabled?: boolean;
  forwardLabel: string;
  onForward: () => void;
  forwardDisabled?: boolean;
}

export function MathCockpitShell({
  mode,
  pillLabel,
  doorId = 'dec-add',
  testId = 'dec-add-cockpit',
  stage,
  onStage,
  onClose,
  onBlueprint,
  progress,
  status,
  statusTone = 'green',
  eyebrow,
  timeFreeze = false,
  frozen = false,
  spotlightAlert = false,
  title,
  subtitle,
  leadAlert,
  panelHead,
  drawer = false,
  chips = [],
  leadText,
  panel,
  spotlight,
  note,
  feedback,
  tabs,
  activeTab,
  onTab,
  sheetContent,
  sheetCollapsed = false,
  onBack,
  backDisabled,
  onSkip,
  skipDisabled,
  checkLabel,
  onCheck,
  checkDisabled,
  forwardLabel,
  onForward,
  forwardDisabled,
}: MathCockpitShellProps) {
  const pct = Math.max(5, Math.min(100, progress));
  const handRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  // Keep the spotlight pill beside the exact next box when there is one clear next box.
  useLayoutEffect(() => {
    const pill = pillRef.current;
    const hand = handRef.current;
    if (!pill || !hand) return;
    pill.classList.remove('is-left');
    pill.style.left = '';
    pill.style.top = '';
    pill.style.right = '';
    pill.style.bottom = '';
    if (spotlightAlert) return;
    const active = hand.querySelectorAll<HTMLElement>('input.pp-box.is-spot, button.pp-box.is-spot');
    if (active.length !== 1) return;
    const target = active[0];
    const hr = hand.getBoundingClientRect();
    const tr = target.getBoundingClientRect();
    const pr = pill.getBoundingClientRect();
    const gap = 10;
    const top = Math.max(4, Math.min(hr.height - pr.height - 4, tr.top - hr.top + tr.height / 2 - pr.height / 2));
    const rightStart = tr.right - hr.left;
    const leftEdge = tr.left - hr.left;
    if (hr.width - rightStart >= pr.width + gap + 4) {
      pill.style.left = `${rightStart + gap}px`;
      pill.style.top = `${top}px`;
      pill.style.right = 'auto';
    } else if (leftEdge >= pr.width + gap + 4) {
      pill.style.left = `${leftEdge - gap - pr.width}px`;
      pill.style.top = `${top}px`;
      pill.style.right = 'auto';
      pill.classList.add('is-left');
    }
  });

  return (
    <div
      className={`ad-cockpit${drawer ? ' is-drawer' : ''}`}
      data-testid={testId}
      data-door={doorId}
      data-stage={stage}
      data-frozen={frozen ? 'true' : undefined}
    >
      <header className="ad-topbar">
        <button type="button" className="ad-blueprint-btn" onClick={onBlueprint} aria-label="Open blueprint">
          <Eye size={15} aria-hidden="true" />
          <span>BLUEPRINT</span>
        </button>
        {mode !== 'study' ? (
          <span className="ad-test-pill">{pillLabel ?? (mode === 'jump' ? 'PRACTICE · DIFFERENT NUMBERS' : 'TEST REP · OPEN BOOK')}</span>
        ) : (
          <div className="ad-stages" role="group" aria-label="Mode">
            {STAGES.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={stage === s.id}
                data-stage-tab={s.id}
                onClick={() => onStage(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
        <button type="button" className="ad-close" onClick={onClose} aria-label="Close and go home">
          <X size={17} aria-hidden="true" />
        </button>
      </header>

      <div className="ad-progress" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
      {timeFreeze && (
        <div className="ad-freeze-row">
          <span className="ad-time-freeze">
            <Timer size={11} aria-hidden="true" /> TIME-FREEZE
          </span>
        </div>
      )}

      <div className="ad-title-row">
        <span className="ad-crest" aria-hidden="true">
          <svg viewBox="0 0 64 64" role="img">
            <defs>
              <linearGradient id="ad-crest-fill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#1d6fe8" />
                <stop offset="0.55" stopColor="#2545b8" />
                <stop offset="1" stopColor="#6d2eb8" />
              </linearGradient>
            </defs>
            <path
              d="M32 5 56 13v18c0 14-9 24-24 30C17 55 8 45 8 31V13z"
              fill="url(#ad-crest-fill)"
              stroke="#56d8ff"
              strokeWidth="2.5"
            />
            <path d="M19 25 45 43M45 25 19 43" stroke="#e7f8ff" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M18 24l7-1-6 6zM46 24l-7-1 6 6z" fill="#e7f8ff" />
          </svg>
        </span>
        <div className="ad-title-text">
          {eyebrow && <p className="ad-eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
          <p className="ad-subtitle">{subtitle}</p>
        </div>
        <span className={`ad-verified${statusTone !== 'green' ? ` is-${statusTone}` : ''}`} aria-label={`Status: ${status}`}>
          <i aria-hidden="true" /> {status}
        </span>
      </div>

      <div className="ad-lead">
        <div className="ad-avatar">
          <svg viewBox="0 0 64 64" role="img" aria-label="Lead Fitter">
            <defs>
              <radialGradient id="ad-avatar-bg" cx="50%" cy="35%" r="70%">
                <stop offset="0" stopColor="#174a7a" />
                <stop offset="1" stopColor="#0a1d35" />
              </radialGradient>
              <linearGradient id="ad-avatar-ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#35d6ff" />
                <stop offset="0.55" stopColor="#4377ff" />
                <stop offset="1" stopColor="#a855f7" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="30" fill="url(#ad-avatar-bg)" stroke="url(#ad-avatar-ring)" strokeWidth="3" />
            <path d="M8 62c3-12 12-18 24-18s21 6 24 18z" fill="#1a3b63" />
            <path d="M24 45c2 4 5 6 8 6s6-2 8-6l-3-3h-10z" fill="#e8eef5" />
            <ellipse cx="32" cy="31" rx="12.5" ry="14.5" fill="#d9a67e" />
            <path d="M31 39c3 0 5 1.5 5 3.5-2 2.5-8 2.5-10 0 0-2 2-3.5 5-3.5z" fill="#6b3f2a" opacity=".35" />
            <path d="M19 26c0-11 6-17 13-17s13 6 13 17z" fill="#f3f6f9" stroke="#cbd5e1" strokeWidth="1.2" />
            <path d="M18 25h28" stroke="#aebcc9" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M32 9v15" stroke="#cbd5e1" strokeWidth="1.8" />
            <rect x="21" y="27" width="10" height="6" rx="2" fill="none" stroke="#1b2530" strokeWidth="1.6" />
            <rect x="33" y="27" width="10" height="6" rx="2" fill="none" stroke="#1b2530" strokeWidth="1.6" />
            <path d="M31 30h2M28 38c2 1.4 6 1.4 8 0" stroke="#5a3322" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          </svg>
          <span>LEAD FITTER</span>
        </div>
        <div className="ad-bubble">
          {leadAlert ? (
            <span className="ad-bubble-tag is-alert">{`⚠ ${leadAlert}`}</span>
          ) : (
            <span className="ad-bubble-tag">LEAD FITTER</span>
          )}
          <p>{leadText}</p>
        </div>
      </div>

      {!drawer && (
        <>
          {chips.length > 0 && (
            <div className="ad-chips" aria-label="Step details">
              {chips.map((chip, idx) => {
                const Icon = [Columns3, ListChecks, CalculatorIcon][idx] ?? ListChecks;
                return (
                  <div className="ad-chip" key={chip.label}>
                    <Icon size={16} aria-hidden="true" />
                    <span>
                      <small>{chip.label}</small>
                      <b>{chip.value}</b>
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <section className="ad-blueprint-panel" aria-label={panelHead ?? 'Hand calculation'}>
            <div className="ad-panel-head">
              <span>
                <BookOpen size={14} aria-hidden="true" />
                {panelHead ?? 'HAND CALCULATION — YOUR PAPER'}
              </span>
              <Expand size={15} aria-hidden="true" />
            </div>
            <div className="ad-hand" ref={handRef}>
              {panel}
              <span ref={pillRef} className={`ad-spot-pill${spotlightAlert ? ' is-alert' : ''}`}>
                <Eye size={11} aria-hidden="true" />
                <span>
                  SPOTLIGHT:
                  <br />
                  {spotlight}
                </span>
              </span>
            </div>
            {note && <p className="ad-note">{note}</p>}
          </section>

          {feedback && <div className="ad-feedback">{feedback}</div>}
        </>
      )}

      <section
        className={`ad-sheet${sheetCollapsed ? ' is-collapsed' : ''}${drawer ? ' is-drawer' : ''}`}
        aria-label="Help and tools"
        data-tab={activeTab ?? 'paper'}
      >
        <div className="ad-sheet-handle" aria-hidden="true" />
        <div className="ad-tabbar" role="tablist" aria-label="Help tabs">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={activeTab === t}
              data-ad-tab={t}
              onClick={() => onTab(t)}
            >
              {TAB_ICON[t]}
              <span>{TAB_LABEL[t]}</span>
            </button>
          ))}
        </div>
        {activeTab && <div className="ad-sheet-body" role="region" aria-label={`${TAB_LABEL[activeTab]} panel`} tabIndex={0}>{sheetContent}</div>}
      </section>

      <nav className="ad-bottom-nav" aria-label="Step navigation">
        <button type="button" className="ad-nav-btn ad-back" onClick={onBack} disabled={backDisabled}>
          <ChevronLeft size={20} aria-hidden="true" />
          <span>Back</span>
        </button>
        <button type="button" className="ad-nav-btn ad-skip" onClick={onSkip} disabled={skipDisabled}>
          Skip
        </button>
        <button type="button" className="ad-nav-btn ad-check" onClick={onCheck} disabled={checkDisabled}>
          {checkLabel}
        </button>
        <button
          type="button"
          className="ad-nav-btn ad-forward"
          onClick={onForward}
          disabled={forwardDisabled}
        >
          <span>{forwardLabel}</span>
          <ArrowRight size={19} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
