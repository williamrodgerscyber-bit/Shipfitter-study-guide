import { useMemo, useState } from 'react';
import { buildLessonHintLadder, visibleHintSteps } from '../engine/hints';
import type { DoorEntry, Entries, ProblemInst } from '../engine/types';

/** Native disclosure: hints are not rendered until the learner asks to open them. */
export function HintLadder({
  door,
  inst,
  stepIndex,
  entries,
  helpAmount,
}: {
  door: DoorEntry;
  inst: ProblemInst;
  stepIndex: number;
  entries: Entries;
  helpAmount: number;
}) {
  const [open, setOpen] = useState(false);
  const hints = useMemo(
    () => (open ? buildLessonHintLadder(door, inst, stepIndex, entries) : null),
    [open, door, inst, stepIndex, entries],
  );
  const visible = useMemo(() => (hints ? visibleHintSteps(hints, helpAmount) : []), [hints, helpAmount]);

  if (door.engine !== 'math' || door.source_status !== 'VERIFIED' || !door.scored || helpAmount <= 0) return null;

  return (
    <details
      className="ck-hint-ladder"
      data-testid="hint-ladder"
      data-help-amount={helpAmount}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>Need a hint? Show the hint ladder</summary>
      {hints && (
        <ol className="ck-hint-list">
          {visible.map((item) => (
            <li key={item.label}>
              <strong>{item.label}</strong>
              <span>{item.text}</span>
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}
