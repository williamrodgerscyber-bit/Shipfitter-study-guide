import { useMemo, useState } from 'react';
import { buildLessonHintLadder } from '../engine/hints';
import type { DoorEntry, Entries, ProblemInst } from '../engine/types';

/** Native disclosure: hints are not rendered until the learner asks to open them. */
export function HintLadder({
  door,
  inst,
  stepIndex,
  entries,
}: {
  door: DoorEntry;
  inst: ProblemInst;
  stepIndex: number;
  entries: Entries;
}) {
  const [open, setOpen] = useState(false);
  const hints = useMemo(
    () => (open ? buildLessonHintLadder(door, inst, stepIndex, entries) : null),
    [open, door, inst, stepIndex, entries],
  );

  if (door.engine !== 'math' || door.source_status !== 'VERIFIED' || !door.scored) return null;

  return (
    <details
      className="ck-hint-ladder"
      data-testid="hint-ladder"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>Need a hint? Show the hint ladder</summary>
      {hints && (
        <ol className="ck-hint-list">
          <li>
            <strong>Clue</strong>
            <span>{hints.clue}</span>
          </li>
          <li>
            <strong>First step</strong>
            <span>{hints.firstStep}</span>
          </li>
          <li>
            <strong>Parallel example</strong>
            {hints.example ? (
              <span>{hints.example.prompt} → {hints.example.text}</span>
            ) : (
              <span>No safe parallel example is available for this step.</span>
            )}
          </li>
        </ol>
      )}
    </details>
  );
}
