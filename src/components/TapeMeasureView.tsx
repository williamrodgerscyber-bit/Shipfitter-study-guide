import { useEffect, useState } from 'react';
import { formatFrom32nds, formatInchesFrom32nds } from '../utils/shopMath';
import { parseTickTarget } from '../utils/targets';

export interface TapeMeasureViewProps {
  /** Whole inch at the left edge of the 2-inch window. */
  startInches: number;
  /** 'tick:<absolute 32nds>' to spotlight. */
  highlightTarget: string;
  actionsEnabled: boolean;
  solvedDoTarget?: string | null;
  verifiedText?: string | null;
  onAction: (id: string) => void;
}

const VIEW_W = 960;
const X0 = 64;
const X1 = 896;
const TAPE_TOP = 172;
const TAPE_BOTTOM = 356;
const WINDOW_TICKS = 64; // 2 inches in 32nds

const C = {
  bg: '#0c1622',
  steel: '#1e2b38',
  edge: '#4f6b82',
  strip: '#d9a520',
  tick: '#9fb3c6',
  tickMajor: '#f0f7fc',
  text: '#e8f4fb',
  textSoft: '#9fc4dd',
  accent: '#ff7a00',
  accentSoft: 'rgba(255,122,0,0.14)',
  ok: '#4ade80',
  okSoft: 'rgba(74,222,128,0.16)',
  bad: '#f04438',
};

function tickLength(i: number): number {
  if (i % 32 === 0) return 92;
  if (i % 16 === 0) return 74;
  if (i % 8 === 0) return 56;
  if (i % 4 === 0) return 42;
  if (i % 2 === 0) return 31;
  return 21;
}

function tightInches(absUnits: number): string {
  return formatInchesFrom32nds(absUnits).replace(/"$/, '');
}

export function TapeMeasureView({
  startInches,
  highlightTarget,
  actionsEnabled,
  solvedDoTarget,
  verifiedText,
  onAction,
}: TapeMeasureViewProps) {
  const [tapped, setTapped] = useState<number | null>(null);
  const startUnits = startInches * 32;
  const xOfIndex = (index: number) => X0 + (index / WINDOW_TICKS) * (X1 - X0);
  const xOfUnits = (absUnits: number) => xOfIndex(absUnits - startUnits);

  const targetUnits = parseTickTarget(highlightTarget);
  const solvedUnits = parseTickTarget(solvedDoTarget);
  const targetIndex = targetUnits === null ? -1 : targetUnits - startUnits;
  const hasTarget = targetIndex >= 0 && targetIndex <= WINDOW_TICKS;
  const targetSolved = hasTarget && targetUnits !== null && solvedUnits === targetUnits;

  useEffect(() => {
    setTapped(null);
  }, [startInches, highlightTarget]);

  const tapTick = (absUnits: number) => {
    if (!actionsEnabled) return;
    setTapped(absUnits);
    onAction(`tick:${absUnits}`);
  };

  const targetX = hasTarget ? xOfIndex(targetIndex) : 0;
  const bubbleText = hasTarget && targetUnits !== null
    ? `${formatInchesFrom32nds(targetUnits)}${targetSolved && verifiedText ? ` = ${verifiedText}` : ''}`
    : '';
  const bubbleW = Math.max(104, bubbleText.length * 11.6 + 30);
  const bubbleX = Math.min(Math.max(targetX - bubbleW / 2, 16), VIEW_W - 16 - bubbleW);
  const showWrongTap = tapped !== null && tapped !== targetUnits && tapped >= startUnits && tapped <= startUnits + WINDOW_TICKS;

  return (
    <svg
      className="visual-svg"
      viewBox={`0 0 ${VIEW_W} 440`}
      role="img"
      aria-label={`Tape measure showing the window from ${startInches} inches to ${startInches + 2} inches, marked in 1/32 inch ticks`}
    >
      <rect x="0" y="0" width={VIEW_W} height="440" fill={C.bg} />

      <text x="24" y="30" fill={C.textSoft} fontSize="17" fontWeight="700" letterSpacing="1.4" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        SHOP TAPE MEASURE · 32NDS SCALE
      </text>
      <text x="24" y="54" fill={C.textSoft} fontSize="14" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        Each small tick = 1/32&quot; (0.03125) · 1/16 = 2 ticks · 1/8 = 4 ticks · 1/4 = 8 ticks · 1/2 = 16 ticks
      </text>

      <text x={X0} y="136" fill={C.textSoft} fontSize="15" fontWeight="600" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        Window: {startInches}&quot; to {startInches + 2}&quot;
      </text>

      {/* Spotlighted answer tick */}
      {hasTarget && (
        <g>
          <line x1={targetX} y1={TAPE_TOP - 6} x2={targetX} y2={TAPE_BOTTOM} stroke={targetSolved ? C.ok : C.accent} strokeWidth="16" opacity="0.22" strokeLinecap="round" />
          <line x1={targetX} y1={TAPE_TOP - 6} x2={targetX} y2={TAPE_BOTTOM} stroke={targetSolved ? C.ok : C.accent} strokeWidth="3.6" />
          <polygon
            points={`${targetX},${TAPE_TOP - 6} ${targetX - 10},${TAPE_TOP - 24} ${targetX + 10},${TAPE_TOP - 24}`}
            fill={targetSolved ? C.ok : C.accent}
          />
          <rect x={bubbleX} y="84" width={bubbleW} height="34" rx="8" fill={targetSolved ? C.okSoft : C.accentSoft} stroke={targetSolved ? C.ok : C.accent} strokeWidth="2" />
          <text
            x={bubbleX + bubbleW / 2}
            y="107"
            fill={targetSolved ? C.ok : C.accent}
            fontSize="21"
            fontWeight="700"
            textAnchor="middle"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            {bubbleText}
          </text>
        </g>
      )}

      {/* Tape body */}
      <rect x="36" y={TAPE_TOP} width={VIEW_W - 72} height={TAPE_BOTTOM - TAPE_TOP} rx="10" fill={C.steel} stroke={C.edge} strokeWidth="1.6" />
      <rect x="36" y={TAPE_TOP} width={VIEW_W - 72} height="9" rx="4" fill={C.strip} opacity="0.85" />
      <line x1={X0 - 14} y1={TAPE_TOP} x2={X1 + 14} y2={TAPE_TOP} stroke={C.tickMajor} strokeWidth="1.6" />

      {/* Ticks */}
      {Array.from({ length: WINDOW_TICKS + 1 }, (_, i) => {
        const x = xOfIndex(i);
        const len = tickLength(i);
        const absUnits = startUnits + i;
        const major = i % 32 === 0;
        const quarter = i % 8 === 0;
        const isTarget = hasTarget && i === targetIndex;
        const isTapped = tapped === absUnits && !isTarget;
        return (
          <g key={i}>
            <line
              x1={x}
              y1={TAPE_TOP}
              x2={x}
              y2={TAPE_TOP + len}
              stroke={isTarget ? (targetSolved ? C.ok : C.accent) : isTapped ? C.bad : major ? C.tickMajor : C.tick}
              strokeWidth={major ? 2.6 : quarter ? 2 : 1.2}
            />
            {quarter && (
              <text
                x={x}
                y={TAPE_TOP + len + 22}
                fill={major ? C.text : C.textSoft}
                fontSize={major ? 24 : 16}
                fontWeight={major ? 700 : 600}
                textAnchor="middle"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {tightInches(absUnits)}
              </text>
            )}
          </g>
        );
      })}

      {/* Invisible hit areas: one per 1/32 tick */}
      {Array.from({ length: WINDOW_TICKS + 1 }, (_, i) => {
        const x = xOfIndex(i);
        const absUnits = startUnits + i;
        const half = (X1 - X0) / WINDOW_TICKS / 2;
        return (
          <rect
            key={`hit-${i}`}
            className={actionsEnabled ? 'tape-hit' : undefined}
            x={x - half}
            y={TAPE_TOP - 4}
            width={half * 2}
            height={TAPE_BOTTOM - TAPE_TOP + 8}
            fill="transparent"
            pointerEvents={actionsEnabled ? 'all' : 'none'}
            onClick={() => tapTick(absUnits)}
          />
        );
      })}

      {showWrongTap && tapped !== null && (
        <g>
          <line x1={xOfUnits(tapped)} y1={TAPE_TOP} x2={xOfUnits(tapped)} y2={TAPE_BOTTOM} stroke={C.bad} strokeWidth="2" strokeDasharray="5 4" />
          <circle cx={xOfUnits(tapped)} cy={TAPE_BOTTOM + 22} r="11" fill="none" stroke={C.bad} strokeWidth="2.4" />
          <text x={xOfUnits(tapped)} y={TAPE_BOTTOM + 27} fill={C.bad} fontSize="13" fontWeight="700" textAnchor="middle" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            ✕
          </text>
          <text x={Math.min(Math.max(xOfUnits(tapped), 120), VIEW_W - 120)} y={TAPE_BOTTOM + 54} fill={C.bad} fontSize="14" fontWeight="600" textAnchor="middle" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
            You tapped {formatInchesFrom32nds(tapped)}. Try again.
          </text>
        </g>
      )}

      {/* Footer legend */}
      <text x="24" y="426" fill={C.textSoft} fontSize="13.5" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
        1/32 = 0.03125 · 1/16 = 0.0625 · 1/8 = 0.125 · 1/4 = 0.25 · 1/2 = 0.5
      </text>
      {hasTarget && targetUnits !== null && (
        <text x={VIEW_W - 24} y="426" fill={C.textSoft} fontSize="13.5" textAnchor="end" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">
          Full value: {formatFrom32nds(targetUnits)}
        </text>
      )}
    </svg>
  );
}
