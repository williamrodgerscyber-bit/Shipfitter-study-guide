import { Fragment, type ReactElement } from 'react';
import type { BlankInst, Cell, Entries, PaperRow, ProblemInst } from '../engine/types';

/** How each blank shows: live input, his written value, an empty spotlit box (Twin before), or hidden (future). */
export type BlankView = 'active' | 'filled' | 'empty' | 'hidden';

export interface PaperProps {
  inst: ProblemInst;
  entries: Entries;
  /** Rows with fromStep above this stay off the paper. */
  upToStep: number;
  blankView: (id: string) => BlankView;
  frozenBlank?: string | null;
  spot?: string[];
  onChange?: (id: string, value: string) => void;
  label?: string;
  testId?: string;
}

function sanitize(kind: BlankInst['kind'], v: string): string {
  if (kind === 'dec') {
    const s = v.replace(/[^0-9.]/g, '');
    const i = s.indexOf('.');
    return (i === -1 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '')).slice(0, 10);
  }
  return v.replace(/[^0-9]/g, '').slice(0, 8);
}

export function Paper({ inst, entries, upToStep, blankView, frozenBlank, spot = [], onChange, label, testId }: PaperProps) {
  const blanks = new Map<string, BlankInst>();
  inst.steps.forEach((s) => s.blanks.forEach((b) => (blanks.has(b.id) ? undefined : blanks.set(b.id, b))));
  const spotSet = new Set(spot);
  const crossed = (by?: string) => (by && entries[by] === '1' ? ' is-crossed' : '');

  const renderCell = (c: Cell, key: string, inGrid: boolean): ReactElement => {
    if (c.k === 'op') return <span key={key} className="pp-op">{c.t}</span>;
    if (c.k === 't')
      return (
        <span key={key} className={`pp-t${crossed(c.crossBy)}${c.id && spotSet.has(c.id) ? ' is-spot' : ''}${inGrid ? ' pp-g' : ''}`}>
          {c.t}
        </span>
      );
    if (c.k === 'ref') {
      const v = entries[c.ref] ?? '';
      return (
        <span key={key} className={`pp-t pp-ref${crossed(c.crossBy)}`}>
          {v || '\u00a0'}
        </span>
      );
    }
    if (c.k === 'drop') {
      const view = blankView(c.id);
      if (view === 'hidden') return <span key={key} className="pp-g" />;
      const on = entries[c.id] === String(c.col);
      const live = view === 'active' && !!onChange;
      const frozen = frozenBlank === c.id;
      return (
        <button
          key={key}
          type="button"
          className={`pp-box pp-g pp-drop${on ? ' is-on' : ''}${frozen ? ' is-frozen' : ''}${live || view === 'empty' ? ' is-spot' : ''}`}
          aria-pressed={on}
          aria-label="Drop the point in this column"
          data-blank={c.id}
          data-col={c.col}
          disabled={!live}
          onClick={() => live && onChange!(c.id, on ? '' : String(c.col))}
        >
          {on ? '.' : live ? '↓' : '\u00a0'}
        </button>
      );
    }
    if (c.k === 'f')
      return (
        <span key={key} className={`pp-frac${c.id && spotSet.has(c.id) ? ' is-spot' : ''}`}>
          {renderCell(c.top, `${key}t`, false)}
          <span className="pp-slash" aria-hidden="true" />
          {renderCell(c.bot, `${key}b`, false)}
        </span>
      );
    // blank
    const bl = blanks.get(c.id);
    if (!bl) return <span key={key} className="pp-t" />;
    const view = blankView(c.id);
    const frozen = frozenBlank === c.id;
    const cls = `pp-box${c.wide ? ' is-wide' : ''}${inGrid ? ' pp-g' : ''}${crossed(c.crossBy)}${frozen ? ' is-frozen' : ''}${
      view === 'active' || view === 'empty' || spotSet.has(c.id) ? ' is-spot' : ''
    }`;
    if (bl.kind === 'mark') {
      if (view === 'hidden') return <span key={key} className="pp-g" />;
      const on = entries[bl.id] === '1';
      const live = view === 'active' && !!onChange;
      const trade = bl.id === 'borrowTenths' || bl.id === 'borrowFoot';
      const tradeNote = live
        ? 'Tap to trade. Leave off to keep. Then Check.'
        : !on ? 'No trade'
        : bl.id === 'borrowFoot' ? '−1 ft → +12 in'
        : inst.params.topInches === 0 ? 'Trade 1 ft for 12 in first. Use 1 in for 10 tenths. Mark the foot trade next.'
        : '−1 in → +10 tenths';
      return (
        <Fragment key={key}>
          <button
            type="button"
            className={`pp-mark${on ? ' is-on' : ''}${frozen ? ' is-frozen' : ''}${live || view === 'empty' ? ' is-spot' : ''}`}
            aria-pressed={on}
            aria-label={bl.label}
            data-blank={bl.id}
            data-blank-view={view}
            disabled={!live || frozen}
            onClick={() => live && !frozen && onChange!(bl.id, on ? '' : '1')}
          >
            {on ? `✓ ${bl.label.replace('Cross out', 'Crossed out')}` : bl.label}
          </button>
          {trade && (live || view === 'filled') && <small>{tradeNote}</small>}
        </Fragment>
      );
    }
    if (bl.kind === 'choice') {
      if (view === 'hidden') return <span key={key} className={`${cls} is-hidden`} aria-hidden="true" />;
      if (view === 'active' && onChange)
        return (
          <select
            key={key}
            className={`${cls} pp-choice`}
            aria-label={bl.label}
            data-blank={bl.id}
            value={entries[bl.id] ?? ''}
            disabled={frozen}
            onChange={(ev) => onChange(bl.id, ev.target.value)}
          >
            <option value="">Choose…</option>
            {(bl.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        );
      return (
        <span key={key} className={`${cls} pp-choice is-static`} data-blank={bl.id}>
          {view === 'filled' ? entries[bl.id] || 'Choose…' : 'Choose…'}
        </span>
      );
    }
    if (view === 'hidden') return <span key={key} className={`${cls} is-hidden`} aria-hidden="true" />;
    if (view === 'active' && onChange)
      return (
        <input
          key={key}
          className={cls}
          inputMode={bl.kind === 'dec' ? 'decimal' : 'numeric'}
          autoComplete="off"
          aria-label={bl.label}
          data-blank={bl.id}
          placeholder="?"
          value={entries[bl.id] ?? ''}
          onChange={(ev) => onChange(bl.id, sanitize(bl.kind, ev.target.value))}
        />
      );
    return (
      <span key={key} className={`${cls} is-static`} data-blank={bl.id}>
        {view === 'filled' ? entries[bl.id] || '\u00a0' : '\u00a0'}
      </span>
    );
  };

  const renderMarks = (row: PaperRow) => (
    <div className="pp-marks" role="group" aria-label="Cross out">
      {row.cells.map((c, i) => {
        if (c.k !== 'b') return null;
        const bl = blanks.get(c.id);
        if (!bl) return null;
        const view = blankView(c.id);
        if (view === 'hidden') return null;
        const on = entries[c.id] === '1';
        const frozen = frozenBlank === c.id;
        const live = view === 'active' && !!onChange;
        return (
          <button
            key={i}
            type="button"
            className={`pp-mark${on ? ' is-on' : ''}${frozen ? ' is-frozen' : ''}${view === 'active' || view === 'empty' ? ' is-spot' : ''}`}
            aria-pressed={on}
            data-blank={c.id}
            disabled={!live}
            onClick={() => live && onChange!(c.id, on ? '' : '1')}
          >
            {on ? `✓ ${bl.label.replace('Cross out', 'Crossed out')}` : bl.label}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="pp-paper" aria-label={label ?? 'Paper'} data-testid={testId}>
      {label && <div className="pp-label">{label}</div>}
      {inst.paper
        .filter((row) => row.fromStep <= upToStep)
        .map((row) => {
          if (row.kind === 'rule') return <div key={row.id} className="pp-rule" data-row={row.id} aria-hidden="true" />;
          if (row.kind === 'marks') return <div key={row.id} data-row={row.id}>{renderMarks(row)}</div>;
          if (row.kind === 'grid')
            return (
              <div key={row.id} className="pp-grid" data-row={row.id} style={{ gridTemplateColumns: `repeat(${row.cells.length}, 44px)` }}>
                {row.cells.map((c, i) => renderCell(c, `${row.id}${i}`, true))}
              </div>
            );
          return (
            <div key={row.id} className="pp-line" data-row={row.id}>
              {row.label && <span className="pp-rowlabel">{row.label}</span>}
              {row.cells.map((c, i) => renderCell(c, `${row.id}${i}`, false))}
            </div>
          );
        })}
    </div>
  );
}
