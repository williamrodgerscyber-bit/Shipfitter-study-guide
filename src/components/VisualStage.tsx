import type { AtomicStep, ProblemSpec } from '../types/tutor';
import { directionOf } from '../utils/problems';
import { formatInchesFrom32nds, formatStepValue } from '../utils/shopMath';
import { parseFrameTarget, parseTickTarget } from '../utils/targets';
import { BlueprintView } from './BlueprintView';
import { CompartmentView } from './CompartmentView';
import { TapeMeasureView } from './TapeMeasureView';

export interface VisualStageProps {
  problem: ProblemSpec;
  step: AtomicStep;
  writeSolved: boolean;
  doSolved: boolean;
  onAction: (id: string) => void;
}

function describeTarget(target: string): string {
  const station = parseFrameTarget(target, 'station');
  if (station !== null) return `FR ${station}`;
  const tick = parseTickTarget(target);
  if (tick !== null) return `the ${formatInchesFrom32nds(tick)} tick`;
  if (target === 'spacing') return 'the SPACING callout';
  if (target === 'span') return 'the overall SPAN dimension';
  if (target === 'offset') return 'the datum and the offset direction';
  if (target === 'datum') return 'the datum line';
  return target;
}

const VISUAL_NAMES: Record<string, string> = {
  blueprint: 'Blueprint SVG',
  tape: 'Tape Measure',
  compartment: '3D Compartment',
};

export function VisualStage({ problem, step, writeSolved, doSolved, onAction }: VisualStageProps) {
  const visual = step.visual ?? problem.visual;
  const direction = directionOf(problem.datumFrame, problem.targetFrame);
  const actionsEnabled = writeSolved && !doSolved;
  const solvedDoTarget = doSolved ? (step.doTarget ?? null) : null;
  const verifiedText = writeSolved ? formatStepValue(step.expectedValue32nds, step.unitMode) : null;
  const tapeStart =
    step.tapeWindowStartInches ?? (step.unitMode === 'ft-in-32' ? Math.floor(step.expectedValue32nds / 32) : 0);

  return (
    <div className="visual-shell">
      <header className="col-head">
        <div>
          <p className="col-kicker">Column 1 · Visual reference</p>
          <h2 className="col-title">{VISUAL_NAMES[visual] ?? 'Visual'}</h2>
        </div>
        {doSolved ? (
          <span className="chip chip-ok">Action done</span>
        ) : actionsEnabled ? (
          <span className="chip chip-accent">{step.doMode === 'mark' ? 'Chalk tool active' : 'Your turn'}</span>
        ) : (
          <span className="chip chip-muted">Reference</span>
        )}
      </header>

      <div className="visual-stage">
        {visual === 'tape' ? (
          <TapeMeasureView
            startInches={tapeStart}
            highlightTarget={step.highlightTarget}
            actionsEnabled={actionsEnabled}
            solvedDoTarget={solvedDoTarget}
            verifiedText={verifiedText}
            onAction={onAction}
          />
        ) : visual === 'compartment' ? (
          <CompartmentView
            datumFrame={problem.datumFrame}
            targetFrame={problem.targetFrame}
            direction={direction}
            spacingValue={problem.spacingChartValue}
            highlightTarget={step.highlightTarget}
            doMode={step.doMode}
            actionsEnabled={actionsEnabled}
            solvedDoTarget={solvedDoTarget}
            verifiedText={verifiedText}
            onAction={onAction}
          />
        ) : (
          <BlueprintView
            datumFrame={problem.datumFrame}
            targetFrame={problem.targetFrame}
            direction={direction}
            spacingValue={problem.spacingChartValue}
            chartInInches={problem.chartInInches}
            highlightTarget={step.highlightTarget}
            doMode={step.doMode}
            actionsEnabled={actionsEnabled}
            solvedDoTarget={solvedDoTarget}
            verifiedText={verifiedText}
            onAction={onAction}
          />
        )}
      </div>

      <div className={`visual-note${actionsEnabled ? ' is-active' : ''}${doSolved ? ' is-done' : ''}`}>
        {doSolved ? (
          <p>
            <strong>Done:</strong> {step.doAction}
          </p>
        ) : actionsEnabled ? (
          <p>
            <strong>Your turn on the drawing:</strong> {step.doAction}
          </p>
        ) : (
          <p>
            <strong>Spotlight:</strong> {describeTarget(step.highlightTarget)}. Finish the WRITE step to unlock the
            action on this view.
          </p>
        )}
      </div>

      <dl className="visual-facts" aria-label="Drawing facts">
        <div>
          <dt>Datum frame</dt>
          <dd>FR {problem.datumFrame}</dd>
        </div>
        <div>
          <dt>Target frame</dt>
          <dd>FR {problem.targetFrame}</dd>
        </div>
        <div className="visual-fact-wide">
          <dt>Direction rule</dt>
          <dd>
            Higher FR = FWD. FR {problem.targetFrame} is {direction} of datum FR {problem.datumFrame}.
          </dd>
        </div>
        <div>
          <dt>Chart spacing</dt>
          <dd>{problem.spacingChartValue}</dd>
        </div>
        <div>
          <dt>This step shows</dt>
          <dd>{step.visual === 'tape' ? `Tape ${tapeStart}"–${tapeStart + 2}"` : VISUAL_NAMES[visual]}</dd>
        </div>
      </dl>

      <p className="visual-foot">
        Training visuals only. Every number is made up for practice. Always follow your shop drawings and your
        instructor.
      </p>
    </div>
  );
}
