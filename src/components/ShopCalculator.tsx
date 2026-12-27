import { useEffect, useState } from 'react';
import type { MistakeInfo, TapeEntry, UnitMode } from '../types/tutor';
import {
  UNITS_PER_INCH,
  diagnoseMistake,
  evaluateNumericExpression,
  evaluateShopValue,
  formatFrom32nds,
  formatNumber,
  formatStepValue,
  type MistakeContext,
} from '../utils/shopMath';
import { decimalTicksExact } from '../utils/fractionMath';

type CalcMode = 'shop' | 'decimal';

const SHOP_FRACTIONS = ['1/32', '1/16', '1/8', '1/4', '1/2'];

export interface ShopCalculatorProps {
  /** Formula template for the active WRITE step. */
  activeStepPrompt: string;
  unitMode: UnitMode;
  /** True during the THINK phase: the whole right column is dimmed and inert. */
  isLocked: boolean;
  /** Optional note shown above the dimmed calculator (defaults to the THINK message). */
  lockNote?: string;
  expectedValue32nds: number;
  /** Changes when the step changes. Resets the entry and feedback. */
  stepKey: string;
  memoryTape: TapeEntry[];
  mistakeContext?: MistakeContext;
  fallbackHint?: string;
  onStepSolved: (value32nds: number, rawExpr: string) => void;
  onMistake?: (info: MistakeInfo) => void;
  onTapeUse?: (entry: TapeEntry) => void;
}

/* ---------------- pure buffer helpers ---------------- */

function isOperatorChar(ch: string): boolean {
  return ch === '+' || ch === '-' || ch === '−' || ch === '*' || ch === '×' || ch === '/' || ch === '÷';
}

function trimEnd(text: string): string {
  return text.replace(/\s+$/, '');
}

function appendOperator(prev: string, op: string): string {
  const t = trimEnd(prev);
  if (!t) return op === '−' ? '−' : prev;
  if (t.endsWith('(')) return prev;
  if (isOperatorChar(t[t.length - 1])) return t.slice(0, -1) + op;
  return `${t} ${op} `;
}

/** Fraction chip: 6 -> 6 1/2", 14' -> 14' 1/2", after an operator -> 1/2". */
function appendFraction(prev: string, frac: string): string {
  const t = trimEnd(prev);
  const token = `${frac}"`;
  if (!t) return token;
  if (t.endsWith('(')) return `${t}${token}`;
  if (isOperatorChar(t[t.length - 1])) return `${t} ${token}`;
  if (t.endsWith('"') || t.endsWith(')') || t.endsWith('°')) return `${t} + ${token}`;
  return `${t} ${token}`;
}

/** Insert a tape value. After a complete value, × is added (for example: 7 -> 7 × 4' 0"). */
function insertToken(prev: string, token: string): string {
  const t = trimEnd(prev);
  if (!t) return token;
  if (t.endsWith('(')) return `${t}${token}`;
  if (isOperatorChar(t[t.length - 1])) return `${t} ${token}`;
  return `${t} × ${token}`;
}

function appendOpenParen(prev: string): string {
  const t = trimEnd(prev);
  if (!t) return '(';
  if (t.endsWith('(')) return `${t}(`;
  if (isOperatorChar(t[t.length - 1])) return `${t} (`;
  return `${t} × (`;
}

function appendCloseParen(prev: string): string {
  const t = trimEnd(prev);
  const open = (t.match(/\(/g) ?? []).length;
  const close = (t.match(/\)/g) ?? []).length;
  if (open <= close) return prev;
  if (!t || isOperatorChar(t[t.length - 1]) || t.endsWith('(')) return prev;
  return `${t})`;
}

function appendDot(prev: string): string {
  const t = trimEnd(prev);
  if (!t) return '0.';
  const last = t[t.length - 1];
  if (last === '"' || last === "'" || last === ')') return prev;
  if (isOperatorChar(last) || last === '(') return `${t} ${last === '(' ? '' : ''}0.`;
  const segment = t.split(/[\s()+\-−×÷*/]/).pop() ?? '';
  if (segment.includes('.')) return prev;
  return `${t}.`;
}

type EvalOutcome = { ok: true; stepValue: number; display: string } | { ok: false; reason?: string };

/**
 * Find a decimal literal that is not an exact tick (1/32" for inches, or 1/384 ft for feet).
 * The shop calculator must not silently round 0.1" into 3 ticks and score it.
 */
function firstNonExactDecimal(expr: string): string | null {
  const re = /(\d*\.\d+)\s*(')?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(expr))) {
    const factor = m[2] === "'" ? UNITS_PER_INCH * 12 : UNITS_PER_INCH;
    if (decimalTicksExact(m[1], factor) === null) return m[1];
  }
  return null;
}

function evaluateCalc(buffer: string, mode: CalcMode, unitMode: UnitMode): EvalOutcome {
  const expr = buffer.trim();
  if (!expr) return { ok: false };

  if (mode === 'shop') {
    const badDecimal = firstNonExactDecimal(expr);
    if (badDecimal) {
      return {
        ok: false,
        reason: `${badDecimal} is not an exact 32nd. Rounding is not allowed in a scored answer. Use a fraction like 3/32" instead.`,
      };
    }
    const value = evaluateShopValue(expr);
    if (!value) return { ok: false };
    if (unitMode === 'ft-in-32') {
      const units = value.kind === 'length' ? Math.round(value.units) : Math.round(value.value * UNITS_PER_INCH);
      return { ok: true, stepValue: units, display: formatFrom32nds(units) };
    }
    const scalar = value.kind === 'scalar' ? value.value : value.units / UNITS_PER_INCH;
    return { ok: true, stepValue: scalar, display: formatStepValue(scalar, unitMode) };
  }

  const numeric = evaluateNumericExpression(expr);
  if (numeric === null) return { ok: false };
  if (unitMode === 'ft-in-32') {
    const units = Math.round(numeric * UNITS_PER_INCH);
    return { ok: true, stepValue: units, display: formatFrom32nds(units) };
  }
  return { ok: true, stepValue: numeric, display: formatStepValue(numeric, unitMode) };
}

function resultTokenFor(stepValue: number, mode: CalcMode, unitMode: UnitMode): string {
  if (mode === 'shop') {
    if (unitMode === 'ft-in-32') return formatFrom32nds(stepValue);
    if (unitMode === 'degrees') return `${formatNumber(stepValue)}°`;
    return formatNumber(stepValue);
  }
  if (unitMode === 'ft-in-32') return formatNumber(stepValue / UNITS_PER_INCH, 6);
  return formatNumber(stepValue, 6);
}

function isMatch(value: number, expected: number, unitMode: UnitMode): boolean {
  if (unitMode === 'ft-in-32') return Math.round(value) === Math.round(expected);
  if (unitMode === 'count') return Math.abs(value - expected) <= 1e-6;
  return Math.abs(value - expected) <= 0.01;
}

function tapeToken(entry: TapeEntry, mode: CalcMode): string {
  if (mode === 'shop') {
    if (entry.unitMode === 'ft-in-32') return formatFrom32nds(entry.value);
    if (entry.unitMode === 'degrees') return `${formatNumber(entry.value)}°`;
    return formatNumber(entry.value);
  }
  if (entry.unitMode === 'ft-in-32') return formatNumber(entry.value / UNITS_PER_INCH, 4);
  return formatNumber(entry.value, 4);
}

/* ---------------- component ---------------- */

interface KeyProps {
  label: string;
  title?: string;
  variant?: 'op' | 'unit' | 'frac' | 'util' | 'equals';
  onClick: () => void;
  disabled?: boolean;
}

function Key({ label, title, variant, onClick, disabled }: KeyProps) {
  return (
    <button
      type="button"
      className={`calc-key${variant ? ` calc-key-${variant}` : ''}`}
      title={title ?? label}
      aria-label={title ?? label}
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
}

export function ShopCalculator({
  activeStepPrompt,
  unitMode,
  isLocked,
  lockNote,
  expectedValue32nds,
  stepKey,
  memoryTape,
  mistakeContext,
  fallbackHint,
  onStepSolved,
  onMistake,
  onTapeUse,
}: ShopCalculatorProps) {
  const [mode, setMode] = useState<CalcMode>(unitMode === 'ft-in-32' ? 'shop' : 'decimal');
  const [buffer, setBuffer] = useState('');
  const [resultText, setResultText] = useState<string | null>(null);
  const [resultToken, setResultToken] = useState('');
  const [resultBad, setResultBad] = useState(false);
  const [solved, setSolved] = useState(false);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'bad' | 'error'; text: string } | null>(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setMode(unitMode === 'ft-in-32' ? 'shop' : 'decimal');
    setBuffer('');
    setResultText(null);
    setResultToken('');
    setResultBad(false);
    setSolved(false);
    setJustEvaluated(false);
    setFeedback(null);
    setShowHint(false);
  }, [stepKey, unitMode]);

  const interactive = !isLocked && !solved;

  const switchMode = (next: CalcMode) => {
    if (!interactive || next === mode) return;
    setMode(next);
    setResultText(null);
    setResultBad(false);
    setJustEvaluated(false);
    setFeedback(null);
  };

  const pressDigit = (digit: string) => {
    if (!interactive) return;
    setFeedback(null);
    if (justEvaluated) {
      setBuffer(digit);
      setResultText(null);
      setResultBad(false);
      setJustEvaluated(false);
      return;
    }
    setBuffer((prev) => prev + digit);
  };

  const editBuffer = (transform: (prev: string) => string) => {
    if (!interactive) return;
    setFeedback(null);
    setResultText(null);
    setResultBad(false);
    setBuffer((prev) => transform(justEvaluated ? resultToken : prev));
    setJustEvaluated(false);
  };

  const pressOperator = (op: string) => {
    if (!interactive) return;
    setFeedback(null);
    if (justEvaluated) {
      setBuffer(`${resultToken} ${op} `);
      setResultText(null);
      setResultBad(false);
      setJustEvaluated(false);
      return;
    }
    setBuffer((prev) => appendOperator(prev, op));
  };

  const pressEquals = () => {
    if (!interactive) return;
    const rawExpr = buffer.trim();
    if (!rawExpr) {
      setFeedback({ kind: 'error', text: 'Enter a calculation first.' });
      return;
    }
    const outcome = evaluateCalc(rawExpr, mode, unitMode);
    if (!outcome.ok) {
      setResultText('—');
      setResultBad(true);
      setJustEvaluated(false);
      setFeedback({
        kind: 'error',
        text:
          outcome.reason ??
          `The calculator could not read that. Check the units (' and ") and the parentheses.`,
      });
      return;
    }

    setResultText(outcome.display);
    setResultToken(resultTokenFor(outcome.stepValue, mode, unitMode));
    setJustEvaluated(true);

    if (isMatch(outcome.stepValue, expectedValue32nds, unitMode)) {
      setResultBad(false);
      setSolved(true);
      setFeedback({ kind: 'ok', text: `Correct — ${outcome.display}. Step verified. Now do the action on the left.` });
      onStepSolved(unitMode === 'ft-in-32' ? Math.round(outcome.stepValue) : outcome.stepValue, rawExpr);
      return;
    }

    setResultBad(true);
    setShowHint(true);
    const instant = diagnoseMistake(outcome.stepValue, expectedValue32nds, { ...mistakeContext, unitMode });
    setFeedback({
      kind: 'bad',
      text: instant ?? `Not yet. ${outcome.display} is not the value this step needs. Check the formula and the units, then try again.`,
    });
    onMistake?.({
      userValue: outcome.stepValue,
      expectedValue: expectedValue32nds,
      rawExpr,
      instantFeedback: instant,
    });
  };

  const pressBackspace = () => {
    if (!interactive) return;
    setFeedback(null);
    setResultText(null);
    setResultBad(false);
    setJustEvaluated(false);
    setBuffer((prev) => trimEnd(prev).slice(0, -1));
  };

  const pressClear = () => {
    if (!interactive) return;
    setBuffer('');
    setResultText(null);
    setResultToken('');
    setResultBad(false);
    setJustEvaluated(false);
    setFeedback(null);
  };

  const pressTape = (entry: TapeEntry) => {
    if (!interactive) return;
    onTapeUse?.(entry);
    setFeedback(null);
    setResultText(null);
    setResultBad(false);
    const token = tapeToken(entry, mode);
    if (justEvaluated) {
      setBuffer(token);
      setJustEvaluated(false);
      return;
    }
    setBuffer((prev) => insertToken(prev, token));
  };

  const placeholder =
    unitMode === 'ft-in-32'
      ? mode === 'shop'
        ? `e.g. 7 × 4' 0"`
        : 'e.g. 336'
      : unitMode === 'degrees'
        ? 'e.g. 90'
        : 'e.g. 71 − 64';

  return (
    <div className="calc-shell">
      <header className="col-head">
        <div>
          <p className="col-kicker">Column 3 · Shop calculator</p>
          <h2 className="col-title">Live Calculator &amp; Memory Tape</h2>
        </div>
        {solved && <span className="chip chip-ok">Verified</span>}
      </header>

      {isLocked && (
        <div className="lock-note" role="status">
          <span aria-hidden="true">🔒</span>{' '}
          {lockNote ?? 'THINK phase: confirm the shop rule in the middle column to unlock the calculator.'}
        </div>
      )}

      <div
        className={`calc-body${isLocked ? ' is-locked' : ''}`}
        role="group"
        aria-disabled={isLocked}
        data-locked={isLocked ? 'true' : 'false'}
        aria-label={
          isLocked
            ? 'Calculator locked during THINK. Confirm the rule check in the THINK card to unlock the keys.'
            : 'Calculator keys and memory tape'
        }
      >
        <div className="mode-switch" role="group" aria-label="Calculator mode">
          <button
            type="button"
            className="mode-btn"
            aria-pressed={mode === 'shop'}
            disabled={!interactive}
            onClick={() => switchMode('shop')}
          >
            Ft / In / 32nds
          </button>
          <button
            type="button"
            className="mode-btn"
            aria-pressed={mode === 'decimal'}
            disabled={!interactive}
            onClick={() => switchMode('decimal')}
          >
            Decimal / Angles
          </button>
        </div>

        <div className="calc-display" aria-live="polite">
          <div className="calc-prompt">{activeStepPrompt}</div>
          <div className={`calc-expr${buffer ? '' : ' is-placeholder'}`}>{buffer || placeholder}</div>
          <div className="calc-result-row">
            <span className="calc-eq">=</span>
            <span className={`calc-result${resultText ? (resultBad ? ' is-bad' : ' is-ok') : ''}`}>
              {resultText ?? '—'}
            </span>
          </div>
        </div>

        {feedback && (
          <div className={`calc-feedback calc-feedback-${feedback.kind}`} role={feedback.kind === 'ok' ? 'status' : 'alert'}>
            {feedback.text}
          </div>
        )}
        {showHint && fallbackHint && !solved && (
          <div className="calc-hint">
            <strong>Hint:</strong> {fallbackHint}
          </div>
        )}

        {mode === 'shop' && (
          <div className="frac-row" role="group" aria-label="Shop fraction keys">
            {SHOP_FRACTIONS.map((frac) => (
              <Key
                key={frac}
                label={frac}
                title={`Insert ${frac} inch`}
                variant="frac"
                disabled={!interactive}
                onClick={() => editBuffer((prev) => appendFraction(prev, frac))}
              />
            ))}
          </div>
        )}

        <div className={`calc-keys${mode === 'decimal' ? ' is-decimal' : ''}`} role="group" aria-label="Calculator keys">
          <Key label="7" disabled={!interactive} onClick={() => pressDigit('7')} />
          <Key label="8" disabled={!interactive} onClick={() => pressDigit('8')} />
          <Key label="9" disabled={!interactive} onClick={() => pressDigit('9')} />
          <Key label="÷" title="Divide" variant="op" disabled={!interactive} onClick={() => pressOperator('÷')} />

          <Key label="4" disabled={!interactive} onClick={() => pressDigit('4')} />
          <Key label="5" disabled={!interactive} onClick={() => pressDigit('5')} />
          <Key label="6" disabled={!interactive} onClick={() => pressDigit('6')} />
          <Key label="×" title="Multiply" variant="op" disabled={!interactive} onClick={() => pressOperator('×')} />

          <Key label="1" disabled={!interactive} onClick={() => pressDigit('1')} />
          <Key label="2" disabled={!interactive} onClick={() => pressDigit('2')} />
          <Key label="3" disabled={!interactive} onClick={() => pressDigit('3')} />
          <Key label="−" title="Subtract" variant="op" disabled={!interactive} onClick={() => pressOperator('−')} />

          <Key label="0" disabled={!interactive} onClick={() => pressDigit('0')} />
          <Key label="." title="Decimal point" disabled={!interactive} onClick={() => editBuffer(appendDot)} />
          <Key
            label="/"
            title="Fraction bar"
            disabled={!interactive}
            onClick={() => editBuffer((prev) => `${prev}/`)}
          />
          <Key label="+" title="Add" variant="op" disabled={!interactive} onClick={() => pressOperator('+')} />

          {mode === 'shop' ? (
            <>
              <Key label="'" title="Feet" variant="unit" disabled={!interactive} onClick={() => editBuffer((prev) => `${prev}'`)} />
              <Key label='"' title="Inches" variant="unit" disabled={!interactive} onClick={() => editBuffer((prev) => `${prev}"`)} />
              <Key label="(" title="Open parenthesis" disabled={!interactive} onClick={() => editBuffer(appendOpenParen)} />
              <Key label=")" title="Close parenthesis" disabled={!interactive} onClick={() => editBuffer(appendCloseParen)} />
              <Key label="␣" title="Space between whole inches and fraction" variant="util" disabled={!interactive} onClick={() => editBuffer((prev) => (trimEnd(prev) ? `${trimEnd(prev)} ` : prev))} />
              <Key label="⌫" title="Backspace" variant="util" disabled={!interactive} onClick={pressBackspace} />
              <Key label="C" title="Clear" variant="util" disabled={!interactive} onClick={pressClear} />
              <Key label="=" title="Equals: check this step" variant="equals" disabled={!interactive} onClick={pressEquals} />
            </>
          ) : (
            <>
              <Key label="°" title="Degrees" variant="unit" disabled={!interactive} onClick={() => editBuffer((prev) => `${trimEnd(prev)}°`)} />
              <Key label="(" title="Open parenthesis" disabled={!interactive} onClick={() => editBuffer(appendOpenParen)} />
              <Key label=")" title="Close parenthesis" disabled={!interactive} onClick={() => editBuffer(appendCloseParen)} />
              <Key label="⌫" title="Backspace" variant="util" disabled={!interactive} onClick={pressBackspace} />
              <Key label="C" title="Clear" variant="util" disabled={!interactive} onClick={pressClear} />
              <Key label="Ans" title="Use the last result" variant="util" disabled={!interactive || !resultToken} onClick={() => editBuffer(() => resultToken)} />
              <Key label="=" title="Equals: check this step" variant="equals" disabled={!interactive} onClick={pressEquals} />
            </>
          )}
        </div>

        <p className="calc-note">
          Type the WRITE formula, then press = to check it. Mixed number: 6, ␣, 3, /, 8, ".
        </p>

        <section className="tape" aria-label="Memory tape">
          <header className="tape-head">
            <h3>Memory Tape</h3>
            <span className="tape-sub">Tap a verified value to insert it. After a number, × is added.</span>
          </header>
          {memoryTape.length === 0 ? (
            <p className="tape-empty">Verified results from this problem appear here.</p>
          ) : (
            <ul className="tape-list">
              {memoryTape.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    className="tape-item"
                    disabled={!interactive}
                    title={`Insert ${entry.display} into the calculation`}
                    onClick={() => pressTape(entry)}
                  >
                    <span className="tape-step">Step {entry.stepNumber}</span>
                    <span className="tape-label">{entry.label}</span>
                    <span className="tape-value">{entry.display}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
