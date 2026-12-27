import { useState } from 'react';
import { CALC_KEYS, type CalcState } from '../engine/basicCalc';

const NAMES: Record<string, string> = { '⌫': 'Backspace', C: 'Clear', '÷': 'Divide', '×': 'Multiply', '+': 'Add', '−': 'Subtract', '=': 'Equals', '.': 'Point' };

/** Shows a taught key sequence one key at a time, ticking off what he has pressed. */
export function KeySequence({ expected, pressed }: { expected: string[]; pressed: string[] }) {
  let ok = 0;
  while (ok < expected.length && ok < pressed.length && pressed[ok] === expected[ok]) ok += 1;
  const off = pressed.length > ok;
  return (
    <div className="kq" aria-label={`Key sequence: ${expected.join(' ')}`}>
      <span className="kq-label">Press, one key at a time:</span>
      <span className="kq-keys">
        {expected.map((k, i) => (
          <span key={i} className={`kq-key${i < ok ? ' is-done' : ''}${i === ok && !off ? ' is-next' : ''}`}>
            {k}
          </span>
        ))}
      </span>
      {off && <span className="kq-off">Off the sequence: press C and start again.</span>}
    </div>
  );
}

export function Calculator({
  state,
  onPress,
  nextKey,
  collapsible = false,
  expanded,
  onExpandedChange,
}: {
  state: CalcState;
  onPress: (k: string) => void;
  nextKey?: string | null;
  /** Start as a compact bar. Tap the bar to show the keys. */
  collapsible?: boolean;
  /** Optional controlled expanded state (used when a button must open the keys at once). */
  expanded?: boolean;
  onExpandedChange?: (open: boolean) => void;
}) {
  const [localOpen, setLocalOpen] = useState(false);
  const open = expanded ?? localOpen;
  const setOpen = (v: boolean) => {
    setLocalOpen(v);
    onExpandedChange?.(v);
  };

  if (collapsible && !open) {
    return (
      <div className="calc is-collapsed" aria-label="Basic calculator">
        <button
          type="button"
          className="ad-calc-bar calc-expand"
          data-testid="calc-toggle"
          aria-expanded={false}
          onClick={() => setOpen(true)}
        >
          <span className="ad-calc-ops" aria-hidden="true">
            <i>+</i>
            <i>−</i>
            <i>×</i>
            <i>÷</i>
          </span>
          <span>BASIC CALCULATOR (TAP TO EXPAND)</span>
          <span className="calc-mini" data-testid="calc-mini">
            {state.screen}
          </span>
          <span className="ad-calc-caret" aria-hidden="true">
            ⌃
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="calc" aria-label="Basic calculator">
      {collapsible && (
        <button
          type="button"
          className="calc-collapse"
          data-testid="calc-toggle"
          aria-expanded={true}
          onClick={() => setOpen(false)}
        >
          HIDE CALCULATOR KEYS ⌄
        </button>
      )}
      <div className="calc-screen" aria-live="polite">
        <div className="calc-keys-line">{state.keys.join(' ') || ' '}</div>
        <div className="calc-value" data-testid="calc-screen">
          {state.screen}
        </div>
      </div>
      <div className="calc-pad" role="group" aria-label="Calculator keys">
        {CALC_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            className={`calc-key${'÷×−+'.includes(k) ? ' is-op' : ''}${k === '=' ? ' is-eq' : ''}${k === 'C' || k === '⌫' ? ' is-clr' : ''}${
              nextKey === k ? ' is-next' : ''
            }`}
            aria-label={NAMES[k] ?? k}
            data-key={k}
            onClick={() => onPress(k)}
          >
            {k}
          </button>
        ))}
      </div>
      <p className="calc-note">Basic keys only: 0–9 . + − × ÷ C ⌫ =. Works left to right like a desk calculator.</p>
    </div>
  );
}
