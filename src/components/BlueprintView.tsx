import type { KeyboardEvent } from 'react';
import type { Direction } from '../types/tutor';
import { parseFrameTarget } from '../utils/targets';

export interface BlueprintViewProps {
  datumFrame: number;
  targetFrame: number;
  direction: Direction;
  /** Spacing as the training chart shows it (for example 4' 0" or 46 1/2"). */
  spacingValue: string;
  chartInInches: boolean;
  highlightTarget: string;
  doMode?: 'inspect' | 'mark';
  actionsEnabled: boolean;
  solvedDoTarget?: string | null;
  verifiedText?: string | null;
  onAction: (id: string) => void;
}

const VIEW_W = 960;
const FRAME_Y1 = 178;
const FRAME_Y2 = 416;
const LABEL_Y = 438;
const NUMBER_Y = 459;
const X0 = 72;
const X1 = 888;

const C = {
  bg: '#0c1622',
  line: '#6f9bbd',
  lineSoft: '#3d5a73',
  text: '#e8f4fb',
  textSoft: '#9fc4dd',
  accent: '#ff7a00',
  accentSoft: 'rgba(255,122,0,0.16)',
  ok: '#4ade80',
  okSoft: 'rgba(74,222,128,0.16)',
};

function arrowHead(x: number, y: number, dir: -1 | 1): string {
  return dir === -1 ? `${x},${y} ${x + 11},${y - 5.5} ${x + 11},${y + 5.5}` : `${x},${y} ${x - 11},${y - 5.5} ${x - 11},${y + 5.5}`;
}

export function BlueprintView({
  datumFrame,
  targetFrame,
  direction,
  spacingValue,
  chartInInches,
  highlightTarget,
  doMode = 'inspect',
  actionsEnabled,
  solvedDoTarget,
  verifiedText,
  onAction,
}: BlueprintViewProps) {
  const minFrame = Math.min(datumFrame, targetFrame) - 2;
  const maxFrame = Math.max(datumFrame, targetFrame) + 2;
  const frames: number[] = [];
  for (let f = minFrame; f <= maxFrame; f++) frames.push(f);
  const gapX = (X1 - X0) / (frames.length - 1);
  const xOf = (frame: number) => X0 + (frame - minFrame) * gapX;

  const xDatum = xOf(datumFrame);
  const xTarget = xOf(targetFrame);
  const adjacent = Math.min(Math.max(datumFrame + (targetFrame > datumFrame ? 1 : -1), minFrame), maxFrame);
  const xAdjacent = xOf(adjacent);
  const spacingLeft = Math.min(xDatum, xAdjacent);
  const spacingWidth = Math.abs(xAdjacent - xDatum);

  const inspectEnabled = actionsEnabled && doMode !== 'mark';
  const highlightStation = parseFrameTarget(highlightTarget, 'station');
  const solvedStation = parseFrameTarget(solvedDoTarget, 'station');
  const markedFrame = parseFrameTarget(solvedDoTarget, 'mark');

  const spacingActive = highlightTarget === 'spacing';
  const spacingSolved = solvedDoTarget === 'spacing';
  const chartActive = spacingActive || spacingSolved;

  const spanActive = highlightTarget === 'span' || highlightTarget === 'offset';
  const isOffset = highlightTarget === 'offset';
  const spanSolved = solvedDoTarget === 'span';

  const dimY = 96;
  const spanText = `${isOffset ? `OFFSET · ${direction}` : 'SPAN'} = ${verifiedText ?? '?'}`;
  const spanLabelW = Math.max(140, spanText.length * 12.2 + 28);
  const spanMid = (xDatum + xTarget) / 2;

  const spacingY = 224;
  const spacingText = `SPACING${spacingSolved || spacingActive ? ` = ${verifiedText ?? '?'}` : ''}`;
  const spacingLabelW = Math.max(92, spacingText.length * 9 + 22);

  const press = (id: string) => {
    if (actionsEnabled) onAction(id);
  };

  const stationId = (frame: number) => `${doMode === 'mark' ? 'mark' : 'station'}:${frame}`;

  const onStationKey = (event: KeyboardEvent<SVGGElement>, frame: number) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      press(stationId(frame));
    }
  };

  return (
    <svg
      className="visual-svg"
      viewBox={`0 0 ${VIEW_W} 540`}
      role="img"
      aria-label={`Training blueprint with frame stations from FR ${minFrame} to FR ${maxFrame}, datum FR ${datumFrame}, target FR ${targetFrame}`}
    >
      <defs>
        <pattern id="bp-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#122235" strokeWidth="1" />
        </pattern>
      </defs>

      <rect x="0" y="0" width={VIEW_W} height="540" fill={C.bg} />
      <rect x="0" y="54" width={VIEW_W} height="440" fill="url(#bp-grid)" opacity="0.8" />

      <text x="24" y="34" fill={C.textSoft} fontSize="16" fontWeight="700" letterSpacing="1.4" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        TRAINING BLUEPRINT · MADE-UP NUMBERS
      </text>

      {/* Training chart card: clickable SPACING callout */}
      <g
        className={inspectEnabled ? 'bp-click' : undefined}
        role={inspectEnabled ? 'button' : undefined}
        tabIndex={inspectEnabled ? 0 : -1}
        aria-label={`Training chart, frame spacing ${spacingValue}. Tap the spacing callout.`}
        onClick={() => {
          if (inspectEnabled) press('spacing');
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (inspectEnabled) press('spacing');
          }
        }}
      >
        {chartActive && <rect x="630" y="10" width="314" height="82" rx="14" fill={spacingSolved ? C.okSoft : C.accentSoft} />}
        <rect
          x="640"
          y="16"
          width="296"
          height="74"
          rx="10"
          fill={chartActive ? 'rgba(255,122,0,0.12)' : 'rgba(16,32,46,0.92)'}
          stroke={spacingSolved ? C.ok : chartActive ? C.accent : C.lineSoft}
          strokeWidth={chartActive ? 2.6 : 1.6}
        />
        <text x="656" y="40" fill={C.textSoft} fontSize="13" fontWeight="700" letterSpacing="1" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
          TRAINING CHART · FRAME SPACING
        </text>
        <text x="656" y="72" fill={chartActive ? C.accent : C.text} fontSize="30" fontWeight="700" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
          {spacingValue}
        </text>
        {chartInInches && (
          <text x="920" y="72" fill={C.textSoft} fontSize="13" textAnchor="end" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            given in inches
          </text>
        )}
      </g>

      {/* Deck / reference band */}
      <rect x="36" y="322" width="888" height="20" fill="#132b40" stroke={C.lineSoft} strokeWidth="1.4" />
      <text x="44" y="336" fill={C.lineSoft} fontSize="11" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        REF LINE
      </text>

      {/* Overall SPAN / OFFSET dimension */}
      {spanActive && <line x1={xDatum} y1={dimY} x2={xTarget} y2={dimY} stroke={C.accent} strokeWidth="14" opacity="0.22" strokeLinecap="round" />}
      <line x1={xDatum} y1={FRAME_Y1 - 24} x2={xDatum} y2={dimY - 8} stroke={C.lineSoft} strokeWidth="1.3" strokeDasharray="5 4" />
      <line x1={xTarget} y1={FRAME_Y1 - 24} x2={xTarget} y2={dimY - 8} stroke={C.lineSoft} strokeWidth="1.3" strokeDasharray="5 4" />
      <line
        x1={xDatum}
        y1={dimY}
        x2={xTarget}
        y2={dimY}
        stroke={spanSolved ? C.ok : spanActive ? C.accent : C.textSoft}
        strokeWidth={spanActive ? 3.4 : 2}
      />
      <polygon points={arrowHead(Math.min(xDatum, xTarget), dimY, -1)} fill={spanSolved ? C.ok : spanActive ? C.accent : C.textSoft} />
      <polygon points={arrowHead(Math.max(xDatum, xTarget), dimY, 1)} fill={spanSolved ? C.ok : spanActive ? C.accent : C.textSoft} />
      <rect
        x={spanMid - spanLabelW / 2}
        y={dimY - 44}
        width={spanLabelW}
        height="36"
        rx="6"
        fill="rgba(12,22,34,0.92)"
        stroke={spanSolved ? C.ok : spanActive ? C.accent : C.lineSoft}
        strokeWidth={spanActive ? 2 : 1.2}
      />
      <text
        x={spanMid}
        y={dimY - 20}
        fill={spanSolved ? C.ok : spanActive ? C.accent : C.textSoft}
        fontSize="20"
        fontWeight="700"
        textAnchor="middle"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {spanText}
      </text>

      {inspectEnabled && (
        <rect
          className="bp-hit"
          x={Math.min(xDatum, xTarget)}
          y={dimY - 42}
          width={Math.abs(xTarget - xDatum)}
          height="62"
          fill="transparent"
          onClick={() => press('span')}
        />
      )}

      {/* Spacing dimension (one frame space from the datum toward the target) */}
      {(spacingActive || spacingSolved) && (
        <line x1={Math.min(xDatum, xAdjacent)} y1={spacingY} x2={Math.max(xDatum, xAdjacent)} y2={spacingY} stroke={C.accent} strokeWidth="13" opacity="0.22" strokeLinecap="round" />
      )}
      <line x1={xDatum} y1={spacingY} x2={xAdjacent} y2={spacingY} stroke={spacingSolved ? C.ok : spacingActive ? C.accent : C.lineSoft} strokeWidth={spacingActive ? 2.6 : 1.6} />
      <polygon points={arrowHead(Math.min(xDatum, xAdjacent), spacingY, -1)} fill={spacingSolved ? C.ok : spacingActive ? C.accent : C.lineSoft} />
      <polygon points={arrowHead(Math.max(xDatum, xAdjacent), spacingY, 1)} fill={spacingSolved ? C.ok : spacingActive ? C.accent : C.lineSoft} />
      <rect
        x={(xDatum + xAdjacent) / 2 - spacingLabelW / 2}
        y={spacingY - 38}
        width={spacingLabelW}
        height="26"
        rx="5"
        fill="rgba(12,22,34,0.94)"
        stroke={spacingSolved ? C.ok : spacingActive ? C.accent : C.lineSoft}
        strokeWidth={spacingActive ? 2 : 1}
      />
      <text
        x={(xDatum + xAdjacent) / 2}
        y={spacingY - 20}
        fill={spacingSolved ? C.ok : spacingActive ? C.accent : C.textSoft}
        fontSize="15"
        fontWeight="700"
        textAnchor="middle"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {spacingText}
      </text>
      {inspectEnabled && (
        <rect
          className="bp-hit"
          x={spacingLeft - 6}
          y={spacingY - 42}
          width={spacingWidth + 12}
          height="62"
          fill="transparent"
          onClick={() => press('spacing')}
        />
      )}

      {/* Frame stations: far frames first, nearest to the datum last */}
      {frames.map((frame) => {
        const x = xOf(frame);
        const isDatum = frame === datumFrame;
        const isTarget = frame === targetFrame;
        const isHighlighted = highlightStation === frame;
        const isSolvedStation = solvedStation === frame;
        const isMarked = markedFrame === frame;
        const datumActive = isDatum && highlightTarget === 'offset';

        return (
          <g key={frame}>
            {datumActive && <line x1={x} y1={FRAME_Y1 - 26} x2={x} y2={FRAME_Y2 + 10} stroke={C.accent} strokeWidth="20" opacity="0.22" strokeLinecap="round" />}
            {isHighlighted && <line x1={x} y1={FRAME_Y1 - 26} x2={x} y2={FRAME_Y2 + 10} stroke={C.accent} strokeWidth="18" opacity="0.3" strokeLinecap="round" />}
            <line
              x1={x}
              y1={FRAME_Y1 - 14}
              x2={x}
              y2={FRAME_Y2}
              stroke={isDatum ? C.accent : isHighlighted ? C.accent : C.line}
              strokeWidth={isDatum ? 4.6 : isHighlighted ? 3.6 : 2.2}
            />
            <circle cx={x} cy={FRAME_Y1 - 14} r={isTarget ? 5.5 : 4} fill={isTarget ? C.accent : isHighlighted ? C.accent : C.line} />
            <text x={x} y={LABEL_Y} fill={isDatum || isHighlighted ? C.accent : C.textSoft} fontSize="12" textAnchor="middle" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
              FR
            </text>
            <text
              x={x}
              y={NUMBER_Y}
              fill={isDatum || isHighlighted ? C.accent : C.text}
              fontSize="21"
              fontWeight="700"
              textAnchor="middle"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {frame}
            </text>
            {isDatum && (
              <text x={x} y={FRAME_Y1 - 44} fill={C.accent} fontSize="15" fontWeight="700" textAnchor="middle" letterSpacing="0.8" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
                DATUM
              </text>
            )}
            {isSolvedStation && (
              <>
                <circle cx={x} cy={NUMBER_Y - 6} r="26" fill="none" stroke={C.ok} strokeWidth="2.6" />
                <text x={x} y={NUMBER_Y + 38} fill={C.ok} fontSize="13.5" fontWeight="700" textAnchor="middle" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
                  CONFIRMED
                </text>
              </>
            )}
            {isHighlighted && !isSolvedStation && (
              <circle cx={x} cy={NUMBER_Y - 6} r="26" fill="none" stroke={C.accent} strokeWidth="2.4" strokeDasharray="6 4" />
            )}
            {isMarked && (
              <g>
                <line x1={x - 15} y1={266 - 15} x2={x + 15} y2={266 + 15} stroke={C.accent} strokeWidth="12" strokeLinecap="round" opacity="0.35" />
                <line x1={x + 15} y1={266 - 15} x2={x - 15} y2={266 + 15} stroke={C.accent} strokeWidth="12" strokeLinecap="round" opacity="0.35" />
                <line x1={x - 15} y1={266 - 15} x2={x + 15} y2={266 + 15} stroke="#ffe2c4" strokeWidth="5" strokeLinecap="round" />
                <line x1={x + 15} y1={266 - 15} x2={x - 15} y2={266 + 15} stroke="#ffe2c4" strokeWidth="5" strokeLinecap="round" />
                <text x={x} y={222} fill="#ffd7b0" fontSize="14" fontWeight="700" textAnchor="middle" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
                  CHALK MARK
                </text>
              </g>
            )}
            {actionsEnabled && (
              <g
                className="bp-click"
                role="button"
                tabIndex={0}
                aria-label={`${doMode === 'mark' ? 'Place chalk mark on' : 'Tap'} frame ${frame}`}
                onClick={() => press(stationId(frame))}
                onKeyDown={(event) => onStationKey(event, frame)}
              >
                <rect x={x - 22} y={FRAME_Y1 - 18} width="44" height={FRAME_Y2 - FRAME_Y1 + 40} fill="transparent" />
                <rect x={x - 28} y={LABEL_Y - 20} width="56" height="54" fill="transparent" />
              </g>
            )}
          </g>
        );
      })}

      {/* Direction notes and training title block */}
      <text x="30" y="518" fill={C.textSoft} fontSize="15" fontWeight="600" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        ← AFT · lower frame numbers
      </text>
      <text x="930" y="518" fill={C.textSoft} fontSize="15" fontWeight="600" textAnchor="end" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        FWD · higher frame numbers →
      </text>
      <text x="480" y="518" fill={C.lineSoft} fontSize="12.5" textAnchor="middle" letterSpacing="0.8" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        TRAINING DRAWING · NOT A SHIP DRAWING
      </text>
    </svg>
  );
}
