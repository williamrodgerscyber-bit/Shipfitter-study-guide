import { useRef, useState, type PointerEvent } from 'react';
import type { Direction } from '../types/tutor';
import { parseFrameTarget } from '../utils/targets';

export interface BoatScaleViewProps {
  datumFrame: number;
  targetFrame: number;
  direction: Direction;
  forwardIsIncreasing: boolean;
  spacingValue: string;
  highlightTarget: string;
  doMode?: 'inspect' | 'mark';
  actionsEnabled: boolean;
  solvedDoTarget?: string | null;
  verifiedText?: string | null;
  onAction: (id: string) => void;
}

const W = 960;
const H = 540;
const C = {
  steel: '#7c9cb5',
  lineSoft: '#3d5a73',
  text: '#e8f4fb',
  textSoft: '#9fc4dd',
  accent: '#ff7a00',
  accentSoft: 'rgba(255,122,0,0.2)',
  ok: '#4ade80',
  okSoft: 'rgba(74,222,128,0.18)',
  bad: '#f04438',
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Boat Scale view (real job).
 * A huge curved steel hull fills the screen; bulkheads run past the view edges.
 * Frame numbers are low forward (bow) and high aft (stern). Port and starboard
 * show after the frame number.
 *  - Orient mode: zoomed out. Swipe to look and find the frame and the side.
 *  - Work mode: zoomed in. Draw the level cross yourself. No ghost, no target.
 * Real frame spacing is unverified, so this view shows only the made-up training spacing.
 */
export function BoatScaleView({
  datumFrame,
  targetFrame,
  direction,
  forwardIsIncreasing,
  spacingValue,
  highlightTarget,
  doMode = 'inspect',
  actionsEnabled,
  solvedDoTarget,
  verifiedText,
  onAction,
}: BoatScaleViewProps) {
  const [view, setView] = useState<'orient' | 'work'>('orient');
  const [yaw, setYaw] = useState(0);
  const drag = useRef<{ x: number; yaw: number; moved: boolean } | null>(null);
  const movedRef = useRef(false);

  const fMin = Math.max(1, Math.min(datumFrame, targetFrame) - 4);
  const fMax = Math.max(datumFrame, targetFrame) + 4;
  const frames: number[] = [];
  for (let f = fMin; f <= fMax; f++) frames.push(f);

  const highlightStation = parseFrameTarget(highlightTarget, 'station');
  const solvedStation = parseFrameTarget(solvedDoTarget, 'station');
  const markedFrame = parseFrameTarget(solvedDoTarget, 'mark');
  const spacingActive = highlightTarget === 'spacing';
  const spacingSolved = solvedDoTarget === 'spacing';
  const spanActive = highlightTarget === 'span' || highlightTarget === 'offset';
  const isOffset = highlightTarget === 'offset';
  const spanSolved = solvedDoTarget === 'span';
  const inspectEnabled = actionsEnabled && doMode !== 'mark';
  const markAllowed = doMode !== 'mark' || view === 'work';
  // In Work mode with the mark tool, do not spotlight the target frame.
  const spotlightHidden = view === 'work' && doMode === 'mark';

  const geom = (frame: number) => {
    const zoom = view === 'work' ? 1.45 : 0.8;
    const nearRank = forwardIsIncreasing ? fMax - frame : frame - fMin;
    const near = (fMax - fMin) > 0 ? nearRank / (fMax - fMin) : 0;
    const rx = (150 + 300 * near) * zoom;
    const ry = rx * 0.55;
    const cx = 480 + yaw + (1 - near) * 40;
    const cy = 250 - 16 * near + (view === 'work' ? 10 : 30);
    const lx = clamp(cx + rx * 0.42, 70, 890);
    const ly = clamp(cy + ry * 0.92, 350, 458);
    return { near, rx, ry, cx, cy, lx, ly };
  };

  const press = (id: string) => {
    if (!actionsEnabled) return;
    if (doMode === 'mark' && view !== 'work') return;
    onAction(id);
  };
  const stationId = (frame: number) => `${doMode === 'mark' ? 'mark' : 'station'}:${frame}`;

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    drag.current = { x: event.clientX, yaw, moved: false };
    movedRef.current = false;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is optional.
    }
  };
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = event.clientX - d.x;
    if (Math.abs(dx) > 7) {
      d.moved = true;
      movedRef.current = true;
    }
    if (d.moved) setYaw(clamp(d.yaw + dx * 0.35, -70, 70));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const sorted = [...frames].sort((a, b) => {
    const na = forwardIsIncreasing ? fMax - a : a - fMin;
    const nb = forwardIsIncreasing ? fMax - b : b - fMin;
    return na - nb;
  });

  const spanText = `${isOffset ? `OFFSET ${direction}` : 'SPAN'} = ${verifiedText ?? '?'}`;
  const dimColor = spanSolved ? C.ok : spanActive ? C.accent : C.textSoft;

  return (
    <div className="boat-wrap">
      <div className="boat-controls" role="group" aria-label="Boat Scale camera">
        <button
          type="button"
          className="boat-btn"
          aria-pressed={view === 'orient'}
          onClick={() => setView('orient')}
        >
          Orient
        </button>
        <button type="button" className="boat-btn" aria-pressed={view === 'work'} onClick={() => setView('work')}>
          Work
        </button>
        <button type="button" className="boat-btn" onClick={() => setYaw((v) => clamp(v - 16, -70, 70))}>
          ◀ Look port
        </button>
        <button type="button" className="boat-btn" onClick={() => setYaw((v) => clamp(v + 16, -70, 70))}>
          Look stbd ▶
        </button>
      </div>

      <svg
        className="visual-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Boat Scale real-boat view: curved steel hull, frames ${fMin} to ${fMax}, datum FR ${datumFrame}, target FR ${targetFrame}. ${view === 'orient' ? 'Orient mode' : 'Work mode'}.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <defs>
          <linearGradient id="boat-hull" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16232f" />
            <stop offset="55%" stopColor="#0e1a25" />
            <stop offset="100%" stopColor="#08111a" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width={W} height={H} fill="#07111a" />
        <rect x="0" y="58" width={W} height={430} fill="url(#boat-hull)" />

        <text x="24" y="28" fill={C.textSoft} fontSize="14.5" fontWeight="700" letterSpacing="1.1" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
          BOAT SCALE · REAL JOB VIEW · MADE-UP TRAINING NUMBERS
        </text>
        <text x="24" y="48" fill={C.textSoft} fontSize="12" fontWeight="600" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
          Eye 1.6 m · view ≈ 62° · swipe to look · {forwardIsIncreasing ? 'higher' : 'lower'} FR = FWD
        </text>
        <text x="24" y="76" fill={view === 'work' ? C.accent : C.textSoft} fontSize="12.5" fontWeight="700" letterSpacing="1" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
          {view === 'orient' ? 'ORIENT MODE · find the frame and side' : 'WORK MODE · draw the level cross yourself'}
        </text>

        <text x="34" y="290" fill={C.lineSoft} fontSize="15" fontWeight="700" letterSpacing="3" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" transform="rotate(-90 34 290)">
          PORT SIDE
        </text>
        <text x="926" y="240" fill={C.lineSoft} fontSize="15" fontWeight="700" letterSpacing="3" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" transform="rotate(90 926 240)">
          STBD SIDE
        </text>

        {/* Spacing tag: training chart value only. */}
        <g
          className={inspectEnabled ? 'bp-click' : undefined}
          role={inspectEnabled ? 'button' : undefined}
          tabIndex={inspectEnabled ? 0 : -1}
          aria-label={`Training chart, frame spacing ${spacingValue}. Tap the spacing tag.`}
          onClick={() => {
            if (inspectEnabled && !movedRef.current) press('spacing');
          }}
          onKeyDown={(event) => {
            if ((event.key === 'Enter' || event.key === ' ') && inspectEnabled) {
              event.preventDefault();
              press('spacing');
            }
          }}
        >
          {spacingActive && <rect x="696" y="8" width="250" height="72" rx="14" fill={spacingSolved ? C.okSoft : C.accentSoft} />}
          <rect x="706" y="14" width="230" height="60" rx="10" fill="rgba(10,24,38,0.94)" stroke={spacingSolved ? C.ok : spacingActive ? C.accent : C.lineSoft} strokeWidth={spacingActive ? 2.6 : 1.6} />
          <text x="720" y="34" fill={C.textSoft} fontSize="12" fontWeight="700" letterSpacing="1" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            SPACING · TRAINING CHART
          </text>
          <text x="720" y="62" fill={spacingActive || spacingSolved ? C.accent : C.text} fontSize="22" fontWeight="700" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            {spacingValue}
          </text>
        </g>

        {/* Frame rings: bulkheads run past the screen edges. Far first, near last. */}
        {sorted.map((frame) => {
          const g = geom(frame);
          const isDatum = frame === datumFrame;
          const isHighlighted = highlightStation === frame;
          const isSolvedStation = solvedStation === frame;
          const isMarked = markedFrame === frame;
          const datumActive = isDatum && (highlightTarget === 'offset' || highlightTarget === 'datum');
          const showGlow = !spotlightHidden && (isHighlighted || datumActive);
          const stroke = isSolvedStation ? C.ok : isDatum || (isHighlighted && !spotlightHidden) ? C.accent : C.steel;
          const strokeWidth = isDatum ? 6 : isHighlighted && !spotlightHidden ? 5 : 2.2 + 3 * g.near;
          const opacity = isDatum || (isHighlighted && !spotlightHidden) || isSolvedStation ? 1 : 0.35 + 0.5 * g.near;
          const label = `${isDatum ? 'DATUM · ' : ''}FR ${frame} · PORT/STBD`;

          return (
            <g key={frame}>
              {showGlow && (
                <ellipse cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} fill="none" stroke={C.accent} strokeWidth="18" opacity="0.2" />
              )}
              <ellipse cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} fill="none" stroke={stroke} strokeWidth={strokeWidth} opacity={opacity} />

              {actionsEnabled && markAllowed && (
                <ellipse
                  className="bp-click"
                  cx={g.cx}
                  cy={g.cy}
                  rx={g.rx}
                  ry={g.ry}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="28"
                  pointerEvents="stroke"
                  onClick={() => {
                    if (!movedRef.current) press(stationId(frame));
                  }}
                />
              )}

              <text
                x={g.lx}
                y={g.ly}
                fill={isDatum || (isHighlighted && !spotlightHidden) ? C.accent : C.textSoft}
                fontSize={view === 'work' ? 14 : 12}
                fontWeight="700"
                textAnchor="middle"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {label}
              </text>

              {isMarked && (
                <g>
                  <line x1={g.lx - 15} y1={g.ly - 44} x2={g.lx + 15} y2={g.ly - 14} stroke="#ffe2c4" strokeWidth="5" strokeLinecap="round" />
                  <line x1={g.lx + 15} y1={g.ly - 44} x2={g.lx - 15} y2={g.ly - 14} stroke="#ffe2c4" strokeWidth="5" strokeLinecap="round" />
                  <text x={g.lx} y={g.ly - 52} fill="#ffd7b0" fontSize="13" fontWeight="700" textAnchor="middle" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
                    LEVEL CROSS · FR {frame}
                  </text>
                </g>
              )}
              {isSolvedStation && (
                <text x={g.lx} y={g.ly - 16} fill={C.ok} fontSize="14" fontWeight="700" textAnchor="middle" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
                  ✓ CONFIRMED · FR {frame}
                </text>
              )}
            </g>
          );
        })}

        {/* SPAN / OFFSET band */}
        {spanActive && <rect x="320" y="490" width="320" height="38" rx="10" fill="none" stroke={spanSolved ? C.ok : C.accent} strokeWidth="10" opacity="0.22" />}
        <rect x="330" y="496" width="300" height="28" rx="8" fill="rgba(8,17,26,0.9)" stroke={spanSolved ? C.ok : spanActive ? C.accent : C.lineSoft} strokeWidth={spanActive ? 2 : 1.1} />
        <text x="480" y="515" fill={dimColor} fontSize="16" fontWeight="700" textAnchor="middle" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
          {spanText}
        </text>
        {inspectEnabled && (
          <rect className="bp-hit" x="330" y="492" width="300" height="40" fill="transparent" onClick={() => press('span')} />
        )}

        {doMode === 'mark' && actionsEnabled && view === 'orient' && (
          <text x="480" y="482" fill={C.accent} fontSize="13.5" fontWeight="700" textAnchor="middle" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            Zoom in to WORK mode to draw the cross yourself. No ghost, no target.
          </text>
        )}
      </svg>

      <div className="boat-strip" role="group" aria-label="Frame stations (low FR forward = left)">
        {frames.map((frame) => {
          const isDatum = frame === datumFrame;
          const isHighlighted = highlightStation === frame && !spotlightHidden;
          const isSolved = solvedStation === frame;
          const active = actionsEnabled && markAllowed;
          return (
            <button
              key={frame}
              type="button"
              className={`boat-chip${isDatum ? ' is-datum' : ''}${isHighlighted ? ' is-focus' : ''}${isSolved ? ' is-ok' : ''}`}
              disabled={!active}
              aria-label={`${doMode === 'mark' ? 'Draw cross on' : 'Tap'} frame ${frame}${isDatum ? ' (datum)' : ''}`}
              onClick={() => press(stationId(frame))}
            >
              {frame}
            </button>
          );
        })}
        <span className="boat-strip-note">low FR = FWD (bow) · high FR = AFT (stern)</span>
      </div>
    </div>
  );
}
