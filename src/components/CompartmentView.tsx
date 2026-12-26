import type { KeyboardEvent } from 'react';
import type { Direction } from '../types/tutor';
import { parseFrameTarget } from '../utils/targets';

export interface CompartmentViewProps {
  datumFrame: number;
  targetFrame: number;
  direction: Direction;
  /** Spacing as the training chart shows it. */
  spacingValue: string;
  highlightTarget: string;
  doMode?: 'inspect' | 'mark';
  actionsEnabled: boolean;
  solvedDoTarget?: string | null;
  verifiedText?: string | null;
  onAction: (id: string) => void;
}

const VIEW_W = 960;
const VIEW_H = 540;
const CX = 480;
const CY = 252;
const NEAR_HALF_W = 354;
const NEAR_HALF_H = 182;
const FAR_SCALE = 0.24;

// Clickable station strip below the tunnel.
const STRIP_Y = 462;
const STRIP_H = 54;
const STRIP_X0 = 112;
const STRIP_X1 = 884;
const CHIP_H = 30;
const CHIP_Y = STRIP_Y + (STRIP_H - CHIP_H) / 2;

const C = {
  steel: '#7c9cb5',
  lineSoft: '#3d5a73',
  text: '#e8f4fb',
  textSoft: '#9fc4dd',
  accent: '#ff7a00',
  accentSoft: 'rgba(255,122,0,0.2)',
  ok: '#4ade80',
  okSoft: 'rgba(74,222,128,0.18)',
  chip: '#0a1826',
};

export function CompartmentView({
  datumFrame,
  targetFrame,
  direction,
  spacingValue,
  highlightTarget,
  doMode = 'inspect',
  actionsEnabled,
  solvedDoTarget,
  verifiedText,
  onAction,
}: CompartmentViewProps) {
  const minFrame = Math.min(datumFrame, targetFrame) - 2;
  const maxFrame = Math.max(datumFrame, targetFrame) + 2;
  const frames: number[] = [];
  for (let f = minFrame; f <= maxFrame; f++) frames.push(f);
  const count = frames.length;

  // Higher frame numbers (FWD) sit deeper and smaller in the view.
  const geom = (frame: number) => {
    const k = frame - minFrame;
    const t = count > 1 ? k / (count - 1) : 0;
    const s = 1 - (1 - FAR_SCALE) * t;
    return { t, hw: NEAR_HALF_W * s, hh: NEAR_HALF_H * s };
  };

  const near = geom(minFrame);
  const far = geom(maxFrame);
  const datum = geom(datumFrame);
  const target = geom(targetFrame);

  const nearLeft = CX - near.hw;
  const nearRight = CX + near.hw;
  const nearTop = CY - near.hh;
  const nearBottom = CY + near.hh;
  const farLeft = CX - far.hw;
  const farRight = CX + far.hw;
  const farTop = CY - far.hh;
  const farBottom = CY + far.hh;

  const inspectEnabled = actionsEnabled && doMode !== 'mark';
  const highlightStation = parseFrameTarget(highlightTarget, 'station');
  const solvedStation = parseFrameTarget(solvedDoTarget, 'station');
  const markedFrame = parseFrameTarget(solvedDoTarget, 'mark');

  const spacingActive = highlightTarget === 'spacing';
  const spacingSolved = solvedDoTarget === 'spacing';
  const spanActive = highlightTarget === 'span' || highlightTarget === 'offset';
  const isOffset = highlightTarget === 'offset';
  const spanSolved = solvedDoTarget === 'span';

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

  // Deck dimension line between the datum frame and the target frame.
  const yDatum = CY + datum.hh;
  const yTarget = CY + target.hh;
  const yA = Math.min(yDatum, yTarget);
  const yB = Math.max(yDatum, yTarget);
  const labelMidY = (yA + yB) / 2;
  const dimText = `${isOffset ? `OFFSET · ${direction}` : 'SPAN'} = ${verifiedText ?? '?'}`;
  const dimLabelW = dimText.length * 11.2 + 24;
  const dimLabelX = CX + 18;
  const dimColor = spanSolved ? C.ok : spanActive ? C.accent : C.textSoft;

  const hudValue = spacingSolved && verifiedText ? verifiedText : spacingValue;

  // Station strip geometry.
  const stripGap = count > 1 ? (STRIP_X1 - STRIP_X0) / (count - 1) : 0;
  const chipW = Math.min(52, Math.max(36, stripGap - 6));
  const stationX = (frame: number) => STRIP_X0 + (frame - minFrame) * stripGap;
  const hitW = count > 1 ? Math.min(60, stripGap - 2) : 60;

  return (
    <svg
      className="visual-svg"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label={`First-person training compartment: FR ${minFrame} nearest to FR ${maxFrame} deepest (FWD), datum FR ${datumFrame}, target FR ${targetFrame}`}
    >
      <defs>
        <radialGradient id="comp-glow" cx="50%" cy="46%" r="70%">
          <stop offset="0%" stopColor="#1c3850" />
          <stop offset="100%" stopColor="#07111a" />
        </radialGradient>
      </defs>

      <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="url(#comp-glow)" />

      {/* Tunnel surfaces */}
      <polygon
        points={`${nearLeft},${nearTop} ${nearLeft},${nearBottom} ${farLeft},${farBottom} ${farLeft},${farTop}`}
        fill="#11283a"
        stroke={C.lineSoft}
        strokeWidth="1.2"
      />
      <polygon
        points={`${nearRight},${nearTop} ${nearRight},${nearBottom} ${farRight},${farBottom} ${farRight},${farTop}`}
        fill="#0f2435"
        stroke={C.lineSoft}
        strokeWidth="1.2"
      />
      <polygon
        points={`${nearLeft},${nearTop} ${nearRight},${nearTop} ${farRight},${farTop} ${farLeft},${farTop}`}
        fill="#0b1c2b"
        stroke={C.lineSoft}
        strokeWidth="1.2"
      />
      <polygon
        points={`${nearLeft},${nearBottom} ${nearRight},${nearBottom} ${farRight},${farBottom} ${farLeft},${farBottom}`}
        fill="#132c40"
        stroke={C.lineSoft}
        strokeWidth="1.2"
      />
      <rect x={farLeft} y={farTop} width={far.hw * 2} height={far.hh * 2} fill="#0a1724" stroke={C.lineSoft} strokeWidth="1.4" />

      <text x="24" y="28" fill={C.textSoft} fontSize="15.5" fontWeight="700" letterSpacing="1.2" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        FIRST-PERSON COMPARTMENT · LOOKING FWD · MADE-UP NUMBERS
      </text>
      <text x="24" y="48" fill={C.textSoft} fontSize="12.5" fontWeight="600" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        ▲ FWD = deeper · higher FR      ▼ AFT = nearer · lower FR
      </text>

      {/* Training chart tag: clickable SPACING callout */}
      <g
        className={inspectEnabled ? 'bp-click' : undefined}
        role={inspectEnabled ? 'button' : undefined}
        tabIndex={inspectEnabled ? 0 : -1}
        aria-label={`Training chart, frame spacing ${spacingValue}. Tap the spacing tag.`}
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
        {spacingActive && <rect x="694" y="8" width="252" height="70" rx="14" fill={spacingSolved ? C.okSoft : C.accentSoft} />}
        <rect
          x="704"
          y="14"
          width="232"
          height="58"
          rx="10"
          fill="rgba(10,24,38,0.94)"
          stroke={spacingSolved ? C.ok : spacingActive ? C.accent : C.lineSoft}
          strokeWidth={spacingActive ? 2.6 : 1.6}
        />
        <text x="720" y="36" fill={C.textSoft} fontSize="13" fontWeight="700" letterSpacing="1" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
          SPACING · TRAINING CHART
        </text>
        <text x="720" y="62" fill={spacingActive || spacingSolved ? C.accent : C.text} fontSize="24" fontWeight="700" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
          {hudValue}
        </text>
      </g>

      {/* Frames: far (FWD) drawn first, near (AFT) drawn last */}
      {[...frames].reverse().map((frame) => {
        const g = geom(frame);
        const rx = 10 * (0.35 + 0.65 * (1 - g.t));
        const isDatum = frame === datumFrame;
        const isHighlighted = highlightStation === frame;
        const isSolvedStation = solvedStation === frame;
        const isMarked = markedFrame === frame;
        const datumActive = isDatum && (highlightTarget === 'offset' || highlightTarget === 'datum');
        const topY = CY - g.hh;

        const strokeColor = isSolvedStation ? C.ok : isDatum || isHighlighted ? C.accent : C.steel;
        const strokeWidth = isDatum ? 5.2 : isHighlighted ? 4.4 : 5.6 - 3.8 * g.t;
        const strokeOpacity = isDatum || isHighlighted || isSolvedStation ? 1 : Math.max(0.38, 0.92 - 0.45 * g.t);

        return (
          <g key={frame}>
            {(isHighlighted || datumActive) && (
              <rect
                x={CX - g.hw}
                y={CY - g.hh}
                width={g.hw * 2}
                height={g.hh * 2}
                rx={rx}
                fill="none"
                stroke={isSolvedStation ? C.ok : C.accent}
                strokeWidth="18"
                opacity="0.22"
              />
            )}
            <rect
              x={CX - g.hw}
              y={CY - g.hh}
              width={g.hw * 2}
              height={g.hh * 2}
              rx={rx}
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              opacity={strokeOpacity}
            />

            {isDatum && (
              <g>
                <circle cx={CX} cy={topY} r="6" fill={C.accent} stroke="#ffe2c4" strokeWidth="1.6" />
                <text x={CX} y={topY - 12} fill={C.accent} fontSize="14" fontWeight="700" textAnchor="middle" letterSpacing="0.6" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
                  DATUM · FR {frame}
                </text>
              </g>
            )}

            {isMarked && (
              <g>
                <line x1={CX - 15} y1={topY - 15} x2={CX + 15} y2={topY + 15} stroke={C.accent} strokeWidth="12" strokeLinecap="round" opacity="0.4" />
                <line x1={CX + 15} y1={topY - 15} x2={CX - 15} y2={topY + 15} stroke={C.accent} strokeWidth="12" strokeLinecap="round" opacity="0.4" />
                <line x1={CX - 15} y1={topY - 15} x2={CX + 15} y2={topY + 15} stroke="#ffe2c4" strokeWidth="5" strokeLinecap="round" />
                <line x1={CX + 15} y1={topY - 15} x2={CX - 15} y2={topY + 15} stroke="#ffe2c4" strokeWidth="5" strokeLinecap="round" />
                <text x={CX} y={topY - 22} fill="#ffd7b0" fontSize="14" fontWeight="700" textAnchor="middle" letterSpacing="0.6" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
                  CHALK MARK · FR {frame}
                </text>
              </g>
            )}

            {isSolvedStation && (
              <text x={CX} y={CY + 6} fill={C.ok} fontSize="16" fontWeight="700" textAnchor="middle" letterSpacing="0.6" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
                ✓ CONFIRMED · FR {frame}
              </text>
            )}

            {actionsEnabled && (
              <rect
                x={CX - g.hw}
                y={CY - g.hh}
                width={g.hw * 2}
                height={g.hh * 2}
                rx={rx}
                fill="none"
                stroke="transparent"
                strokeWidth="24"
                pointerEvents="stroke"
                className="bp-click"
                onClick={() => press(stationId(frame))}
              />
            )}
          </g>
        );
      })}

      {/* SPAN / OFFSET dimension along the deck centerline */}
      {spanActive && <line x1={CX} y1={yA} x2={CX} y2={yB} stroke={spanSolved ? C.ok : C.accent} strokeWidth="16" opacity="0.22" strokeLinecap="round" />}
      <line x1={CX} y1={yA} x2={CX} y2={yB} stroke={dimColor} strokeWidth={spanActive ? 3.4 : 2} />
      <polygon points={`${CX},${yA} ${CX - 5.5},${yA + 11} ${CX + 5.5},${yA + 11}`} fill={dimColor} />
      <polygon points={`${CX},${yB} ${CX - 5.5},${yB - 11} ${CX + 5.5},${yB - 11}`} fill={dimColor} />
      <rect
        x={dimLabelX}
        y={labelMidY - 18}
        width={dimLabelW}
        height="36"
        rx="7"
        fill="rgba(8,17,26,0.9)"
        stroke={spanSolved ? C.ok : spanActive ? C.accent : C.lineSoft}
        strokeWidth={spanActive ? 2 : 1.1}
      />
      <text
        x={dimLabelX + 11}
        y={labelMidY + 6.5}
        fill={dimColor}
        fontSize="18"
        fontWeight="700"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {dimText}
      </text>
      {inspectEnabled && (
        <rect
          className="bp-hit"
          x={CX - 30}
          y={yA - 6}
          width="60"
          height={Math.max(24, yB - yA + 12)}
          fill="transparent"
          onClick={() => press('span')}
        />
      )}

      {/* Station strip: one clean clickable chip per frame (low FR left, high FR right) */}
      <rect x="24" y={STRIP_Y} width="912" height={STRIP_H} rx="10" fill="rgba(10,24,38,0.86)" stroke={C.lineSoft} strokeWidth="1.4" />
      <text x="38" y={STRIP_Y + 22} fill={C.textSoft} fontSize="11" fontWeight="700" letterSpacing="1" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        FR
      </text>
      <text x="38" y={STRIP_Y + 38} fill={C.lineSoft} fontSize="10" letterSpacing="0.6" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        STATION
      </text>

      {frames.map((frame) => {
        const x = stationX(frame);
        const isDatum = frame === datumFrame;
        const isHighlighted = highlightStation === frame;
        const isSolvedStation = solvedStation === frame;
        const chipStroke = isSolvedStation ? C.ok : isDatum || isHighlighted ? C.accent : C.lineSoft;
        const chipFill = isSolvedStation ? C.okSoft : isDatum || isHighlighted ? C.accentSoft : C.chip;
        const chipText = isSolvedStation ? C.ok : isDatum || isHighlighted ? C.accent : C.text;
        const label = `${doMode === 'mark' ? 'Place chalk mark on' : 'Tap'} frame ${frame}`;

        return (
          <g
            key={`station-${frame}`}
            className={actionsEnabled ? 'bp-click' : undefined}
            role={actionsEnabled ? 'button' : undefined}
            tabIndex={actionsEnabled ? 0 : -1}
            aria-label={label}
            onClick={() => press(stationId(frame))}
            onKeyDown={(event) => onStationKey(event, frame)}
          >
            {isHighlighted && !isSolvedStation && (
              <rect x={x - chipW / 2 - 6} y={CHIP_Y - 5} width={chipW + 12} height={CHIP_H + 10} rx="10" fill="none" stroke={C.accent} strokeWidth="2" strokeDasharray="5 3" opacity="0.85" />
            )}
            <rect
              x={x - chipW / 2}
              y={CHIP_Y}
              width={chipW}
              height={CHIP_H}
              rx="7"
              fill={chipFill}
              stroke={chipStroke}
              strokeWidth={isDatum || isHighlighted || isSolvedStation ? 2.2 : 1.2}
            />
            <text
              x={x}
              y={CHIP_Y + 20.5}
              fill={chipText}
              fontSize="15"
              fontWeight="700"
              textAnchor="middle"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {frame}
            </text>
            {actionsEnabled && (
              <rect
                x={x - hitW / 2}
                y={CHIP_Y - 6}
                width={hitW}
                height={CHIP_H + 12}
                fill="transparent"
                pointerEvents="all"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
