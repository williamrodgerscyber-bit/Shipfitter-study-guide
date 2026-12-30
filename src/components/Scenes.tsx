import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import type { SceneMode } from '../engine/types';

/** Simple 2D schematics. Not to scale, sample only, no real dimensions. */
export function Scene({ mode, spot }: { mode: SceneMode; spot: string }) {
  const hi = (id: string) => (spot === id ? 'sc-hi' : undefined);
  let body: ReactElement;
  let label: string;
  switch (mode) {
    case 'classroom':
      label = 'Classroom cell: a small four-wall room, whole cell visible. Picture 08 is missing; no dimensions or spacing are invented. Low frame numbers at the forward end, high frame numbers at the aft end.';
      body = (
        <>
          <rect x="70" y="70" width="500" height="230" fill="#0b1d33" stroke="#38d6f5" strokeWidth="3" className={hi('walls')} />
          <line x1="70" y1="70" x2="140" y2="125" stroke="#1e3a5c" strokeWidth="3" />
          <line x1="570" y1="70" x2="500" y2="125" stroke="#1e3a5c" strokeWidth="3" />
          <line x1="70" y1="300" x2="140" y2="245" stroke="#1e3a5c" strokeWidth="3" />
          <line x1="570" y1="300" x2="500" y2="245" stroke="#1e3a5c" strokeWidth="3" />
          <rect x="140" y="125" width="360" height="120" fill="none" stroke="#1e3a5c" strokeWidth="3" />
          {[220, 320, 420].map((x) => (
            <line key={x} x1={x} y1="70" x2={x} y2="300" stroke="#2f7fe0" strokeWidth="2" strokeDasharray="7 6" />
          ))}
          <circle cx="320" cy="185" r="13" fill="#ffb020" />
          <text x="320" y="212" fill="#f2f7ff" fontSize="17" fontWeight="700" textAnchor="middle">your piece</text>
          <g className={hi('forward')}>
            <text x="70" y="26" fill="#35d99a" fontSize="19" fontWeight="800">← FORWARD</text>
            <text x="70" y="50" fill="#35d99a" fontSize="16" fontWeight="700">low frame numbers</text>
            <text x="570" y="26" fill="#ffb020" fontSize="19" fontWeight="800" textAnchor="end">AFT →</text>
            <text x="570" y="50" fill="#ffb020" fontSize="16" fontWeight="700" textAnchor="end">high frame numbers</text>
          </g>
          <text x="320" y="335" fill="#ffb020" fontSize="15" fontWeight="700" textAnchor="middle">Picture 08 missing — no dimensions or spacing invented · SAMPLE only</text>
        </>
      );
      break;
    case 'boat':
      label = 'Boat scale: a huge curved compartment. Only the local bulkhead near you is visible; the rest runs beyond the screen. Low frame numbers forward, high frame numbers aft.';
      body = (
        <>
          <path d="M -80 330 Q 320 -160 720 330" fill="none" stroke="#38d6f5" strokeWidth="5" />
          <path d="M -80 290 Q 320 -110 720 290" fill="none" stroke="#1e3a5c" strokeWidth="3" />
          <line x1="320" y1="40" x2="320" y2="330" stroke="#ffb020" strokeWidth="6" className={hi('find-bulkhead')} />
          <g className={hi('next')}>
            <line x1="150" y1="96" x2="150" y2="330" stroke="#2f7fe0" strokeWidth="2" strokeDasharray="7 6" />
            <line x1="490" y1="96" x2="490" y2="330" stroke="#2f7fe0" strokeWidth="2" strokeDasharray="7 6" />
          </g>
          <g className={hi('work-piece')}>
            <rect x="288" y="238" width="64" height="44" fill="#005ea8" rx="4" />
            <text x="320" y="310" fill="#f2f7ff" fontSize="17" fontWeight="700" textAnchor="middle">your piece (small, local work)</text>
          </g>
          <text x="320" y="28" fill="#ffb020" fontSize="19" fontWeight="800" textAnchor="middle">local bulkhead</text>
          <g className={hi('forward')}>
            <text x="24" y="66" fill="#35d99a" fontSize="19" fontWeight="800">← FORWARD · low frames</text>
            <text x="616" y="66" fill="#ffb020" fontSize="19" fontWeight="800" textAnchor="end">AFT · high frames →</text>
          </g>
          <text x="320" y="352" fill="#a9c2dd" fontSize="16" textAnchor="middle">SCHEMATIC · NOT TO SCALE · no real dimensions</text>
        </>
      );
      break;
    case 'ship-reference':
      label = 'Ship reference schematic: frame plane for fore/aft, Main Axis plane for height, Buttock plane for port/starboard, vertical centerline, and an existing-structure check. Looking direction controls left/right. SAMPLE only; not to scale.';
      body = (
        <>
          <text x="150" y="28" fill="#102a43" fontSize="17" fontWeight="800" textAnchor="middle">SIDE VIEW · FWD / AFT</text>
          <path d="M 25 170 Q 145 80 275 170 L 275 250 L 25 250 Z" fill="#dbeafe" stroke="#334e68" strokeWidth="2" />
          <g data-scene-part="reference-frame" className={hi('reference-frame')}>
            <line x1="150" y1="90" x2="150" y2="250" stroke="#005ea8" strokeWidth="5" />
            <text x="150" y="76" fill="#005ea8" fontSize="14" fontWeight="800" textAnchor="middle">FRAME</text>
          </g>
          <g data-scene-part="reference-axis" className={hi('reference-axis')}>
            <line x1="28" y1="180" x2="272" y2="180" stroke="#15803d" strokeWidth="3" strokeDasharray="8 5" />
            <line x1="28" y1="140" x2="272" y2="140" stroke="#15803d" strokeWidth="4" />
            <text x="150" y="128" fill="#15803d" fontSize="14" fontWeight="800" textAnchor="middle">SAMPLE AMA / BMA HEIGHT PLANE</text>
            <text x="150" y="202" fill="#15803d" fontSize="13" fontWeight="700" textAnchor="middle">MAIN AXIS</text>
          </g>
          <g className={hi('reference-point')}>
            <circle cx="150" cy="140" r="8" fill="#ffb020" stroke="#102a43" strokeWidth="2" />
            <text x="166" y="146" fill="#102a43" fontSize="13" fontWeight="800">sample point</text>
          </g>
          <text x="28" y="276" fill="#15803d" fontSize="14" fontWeight="800">← FWD</text>
          <text x="272" y="276" fill="#b45309" fontSize="14" fontWeight="800" textAnchor="end">AFT →</text>

          <text x="475" y="28" fill="#102a43" fontSize="17" fontWeight="800" textAnchor="middle">CROSS-SECTION · LOOKING FORWARD</text>
          <circle cx="475" cy="170" r="105" fill="#dbeafe" stroke="#334e68" strokeWidth="2" />
          <g className={hi('reference-centerline')}>
            <line x1="475" y1="65" x2="475" y2="275" stroke="#64748b" strokeWidth="3" strokeDasharray="6 5" />
            <text x="475" y="294" fill="#334e68" fontSize="13" fontWeight="700" textAnchor="middle">VERTICAL CENTERLINE</text>
          </g>
          <g data-scene-part="reference-buttock" className={hi('reference-buttock')}>
            <line x1="520" y1="75" x2="520" y2="265" stroke="#7c3aed" strokeWidth="5" />
            <text x="525" y="58" fill="#7c3aed" fontSize="13" fontWeight="800" textAnchor="middle">BUTTOCK</text>
          </g>
          <g className={hi('reference-axis')}>
            <line x1="370" y1="170" x2="580" y2="170" stroke="#15803d" strokeWidth="4" />
            <text x="475" y="160" fill="#15803d" fontSize="13" fontWeight="800" textAnchor="middle">MAIN AXIS</text>
          </g>
          <g className={hi('reference-point')}>
            <circle cx="520" cy="135" r="8" fill="#ffb020" stroke="#102a43" strokeWidth="2" />
          </g>
          <g className={hi('reference-view')}>
            <text x="370" y="310" fill="#005ea8" fontSize="13" fontWeight="800">PORT ← · FWD</text>
            <text x="580" y="310" fill="#b45309" fontSize="13" fontWeight="800" textAnchor="end">AFT · PORT →</text>
            <text x="475" y="328" fill="#334e68" fontSize="12" fontWeight="700" textAnchor="middle">Looking aft reverses the left / right picture.</text>
          </g>
          <g className={hi('reference-existing')}>
            <rect x="565" y="112" width="18" height="48" fill="#64748b" />
            <text x="575" y="96" fill="#334e68" fontSize="12" fontWeight="700" textAnchor="end">EXISTING</text>
          </g>
          <text x="320" y="345" fill="#b45309" fontSize="14" fontWeight="800" textAnchor="middle">SAMPLE ONLY · NOT TO SCALE · read the view label before assigning sides</text>
        </>
      );
      break;
    case 'blueprint':
      if (spot.startsWith('j0039-')) {
        label = 'SAMPLE three-side weld extent schematic only: three highlighted runs on the top, left, and right edges; the flat fourth bottom edge stays dark and unwelded. Not to scale. J0039 J/E versus K/F reference conflict remains unresolved and is not decided by this diagram.';
        body = (
          <>
            <rect x="70" y="72" width="500" height="220" fill="#f7fafc" stroke="#102a43" strokeWidth="3" />
            <text x="320" y="42" fill="#102a43" fontSize="18" fontWeight="800" textAnchor="middle">SAMPLE · THREE-SIDE EXTENT ONLY</text>
            <line data-testid="j0039-run-1" data-highlighted="true" data-current={String(spot === 'j0039-run-1')} x1="150" y1="112" x2="490" y2="112" stroke="#005ea8" strokeWidth={spot === 'j0039-run-1' ? 14 : 9} strokeLinecap="round" />
            <line data-testid="j0039-run-2" data-highlighted="true" data-current={String(spot === 'j0039-run-2')} x1="150" y1="112" x2="150" y2="252" stroke="#005ea8" strokeWidth={spot === 'j0039-run-2' ? 14 : 9} strokeLinecap="round" />
            <line data-testid="j0039-run-3" data-highlighted="true" data-current={String(spot === 'j0039-run-3')} x1="490" y1="112" x2="490" y2="252" stroke="#005ea8" strokeWidth={spot === 'j0039-run-3' ? 14 : 9} strokeLinecap="round" />
            <line data-testid="j0039-flat-edge" data-welded="false" x1="150" y1="252" x2="490" y2="252" stroke="#102a43" strokeWidth="7" strokeLinecap="round" />
            <text x="320" y="95" fill="#005ea8" fontSize="14" fontWeight="800" textAnchor="middle">RUN 1</text>
            <text x="125" y="185" fill="#005ea8" fontSize="14" fontWeight="800" textAnchor="end">RUN 2</text>
            <text x="515" y="185" fill="#005ea8" fontSize="14" fontWeight="800">RUN 3</text>
            <text x="320" y="280" fill="#102a43" fontSize="15" fontWeight="800" textAnchor="middle">FLAT FOURTH EDGE · NO WELD</text>
            <text x="320" y="306" fill="#102a43" fontSize="12" fontWeight="700" textAnchor="middle">Sheet 19: J / J0029E · JSI: K / J0029F</text>
            <text x="320" y="325" fill="#102a43" fontSize="12" fontWeight="800" textAnchor="middle">REFERENCE CONFLICT · UNRESOLVED · STOP AND ASK</text>
            <text x="320" y="346" fill="#334e68" fontSize="12" fontWeight="700" textAnchor="middle">SCHEMATIC · NOT TO SCALE · no real dimensions</text>
          </>
        );
      } else {
        label = 'Sample practice drawing, not an EB drawing: notes area, front view with part P-1, title block. SAMPLE EPL and JSI tables and chain are in the Blueprint drawer.';
        body = (
          <>
            <rect x="20" y="20" width="600" height="320" fill="#f7fafc" stroke="#102a43" strokeWidth="3" />
            <text x="320" y="190" fill="#d9e2ec" fontSize="40" fontWeight="800" textAnchor="middle">SAMPLE</text>
            <g className={hi('notes')}>
              <rect x="36" y="36" width="200" height="80" fill="none" stroke="#486581" strokeWidth="2" />
              <text x="46" y="62" fill="#102a43" fontSize="15" fontWeight="700">NOTE 1</text>
              <text x="46" y="86" fill="#334e68" fontSize="13">sample note text</text>
            </g>
            <g className={hi('find-mark')}>
              <rect x="270" y="130" width="180" height="70" fill="#bcccdc" stroke="#102a43" strokeWidth="2" />
              <text x="360" y="172" fill="#102a43" fontSize="20" fontWeight="800" textAnchor="middle">P-1</text>
            </g>
            <text x="360" y="225" fill="#334e68" fontSize="14" textAnchor="middle">FRONT VIEW (sample)</text>
            <g className={hi('find-title')}>
              <rect x="420" y="256" width="186" height="70" fill="none" stroke="#102a43" strokeWidth="3" />
              <text x="432" y="282" fill="#102a43" fontSize="14" fontWeight="700">SAMPLE TRAINER PART</text>
              <text x="432" y="306" fill="#102a43" fontSize="14">SHEET 2 · not to scale</text>
            </g>
          </>
        );
      }
      break;
    case 'manufacturing':
      label = 'Sample bench: a piece marked P-1 next to a sample list with lines A to C. Six sample markings; EB procedure, BAJ/datum, tolerances and arrow place are UNVERIFIED.';
      body = (
        <>
          <rect x="20" y="220" width="600" height="24" fill="#334e68" />
          <g className={hi('match-piece')}>
            <rect x="80" y="170" width="200" height="50" fill="#9fb3c8" stroke="#f2f7ff" strokeWidth="2" />
            <text x="180" y="202" fill="#102a43" fontSize="20" fontWeight="800" textAnchor="middle">P-1</text>
          </g>
          <g className={hi('size-fraction')}>
            <rect x="340" y="30" width="270" height="150" fill="#f7fafc" stroke="#102a43" strokeWidth="2" />
            <text x="352" y="56" fill="#102a43" fontSize="15" fontWeight="800">SAMPLE LIST</text>
            <text x="352" y="86" fill="#102a43" fontSize="15">A · P-1 · 0.375 in</text>
            <text x="352" y="114" fill="#102a43" fontSize="15">B · P-2 · 0.5 in</text>
            <text x="352" y="142" fill="#102a43" fontSize="15">C · P-3 · 0.75 in</text>
          </g>
          <g className={hi('mark-piece')}>
            <text x="180" y="150" fill="#ffb020" fontSize="16" fontWeight="700" textAnchor="middle">mark here (detail UNVERIFIED)</text>
          </g>
          <text x="320" y="300" fill="#a9c2dd" fontSize="15" textAnchor="middle">Six sample markings · BAJ/datum, RFR 77/65, J0039 J/E vs K/F UNVERIFIED</text>
        </>
      );
      break;
    case 'installation':
      label = 'Sample installation space: frame lines with low numbers forward, a piece, two sample offsets. Fit and weld sample steps; tolerances UNVERIFIED.';
      body = (
        <>
          <rect x="40" y="60" width="560" height="220" fill="#0b1d33" stroke="#38d6f5" strokeWidth="2" />
          {[140, 320, 500].map((x, i) => (
            <g key={x}>
              <line x1={x} y1="60" x2={x} y2="280" stroke="#2f7fe0" strokeWidth="2" strokeDasharray="7 6" />
              <text x={x} y="300" fill="#a9c2dd" fontSize="15" textAnchor="middle">FR {i + 1} (sample)</text>
            </g>
          ))}
          <g className={hi('orient')}>
            <text x="40" y="40" fill="#35d99a" fontSize="18" fontWeight="800">← FORWARD (low numbers)</text>
            <text x="600" y="40" fill="#ffb020" fontSize="18" fontWeight="800" textAnchor="end">AFT (high) →</text>
          </g>
          <rect x="230" y="150" width="70" height="44" fill="#ffb020" />
          <g className={hi('offset-total')}>
            <line x1="140" y1="210" x2="230" y2="210" stroke="#f2f7ff" strokeWidth="2" />
            <text x="185" y="232" fill="#f2f7ff" fontSize="15" textAnchor="middle">3/8 (sample)</text>
            <line x1="300" y1="210" x2="320" y2="210" stroke="#f2f7ff" strokeWidth="2" />
            <text x="345" y="232" fill="#f2f7ff" fontSize="15">1/8 (sample)</text>
          </g>
          <text x="320" y="345" fill="#a9c2dd" fontSize="15" textAnchor="middle">Schematic, not to scale. Fit / weld tolerances UNVERIFIED.</text>
        </>
      );
      break;
    case 'ship-reference':
    case 'spots-dots':
      label = "FAB reference key: Frame = fore/aft, Axis / Main Axis = AMA/BMA height, Buttock = off-centerline; the book's full location may also require an existing-structure reference. Abstract coordinate diagram only, not to scale, no spot/dot assignments.";
      body = (
        <>
          <rect x="35" y="35" width="570" height="300" rx="12" fill="#0b1d33" stroke="#38d6f5" strokeWidth="2" />
          <circle cx="320" cy="180" r="7" fill="#ffb020" className={hi('reference-point')} />
          <text x="334" y="169" fill="#ffb020" fontSize="14" fontWeight="700">reference origin</text>
          <g className={hi('reference-frame')}>
            <line x1="105" y1="180" x2="535" y2="180" stroke="#35d99a" strokeWidth="4" />
            <path d="M105 180 l14 -8 v16 z M535 180 l-14 -8 v16 z" fill="#35d99a" />
            <text x="105" y="155" fill="#35d99a" fontSize="17" fontWeight="800">FWD</text>
            <text x="535" y="155" fill="#35d99a" fontSize="17" fontWeight="800" textAnchor="end">AFT</text>
            <text x="320" y="211" fill="#35d99a" fontSize="16" fontWeight="800" textAnchor="middle">FRAME · fore / aft</text>
          </g>
          <g className={hi('reference-axis')}>
            <line x1="320" y1="75" x2="320" y2="285" stroke="#ffb020" strokeWidth="4" />
            <path d="M320 75 l-8 14 h16 z M320 285 l-8 -14 h16 z" fill="#ffb020" />
            <text x="338" y="87" fill="#ffb020" fontSize="15" fontWeight="800">AMA</text>
            <text x="338" y="285" fill="#ffb020" fontSize="15" fontWeight="800">BMA</text>
            <text x="350" y="110" fill="#ffb020" fontSize="14">AXIS / MAIN AXIS</text>
          </g>
          <g className={hi('reference-buttock')}>
            <line x1="320" y1="180" x2="470" y2="285" stroke="#6fb7ff" strokeWidth="4" />
            <path d="M470 285 l-17 -2 l9 -13 z" fill="#6fb7ff" />
            <text x="482" y="279" fill="#6fb7ff" fontSize="15" fontWeight="800">PORT / STBD</text>
            <text x="482" y="300" fill="#6fb7ff" fontSize="14">BUTTOCK</text>
          </g>
          <g className={hi('reference-view')}>
            <text x="55" y="60" fill="#f2f7ff" fontSize="14" fontWeight="800">READ VIEW LABEL FIRST · FWD / AFT / PORT / STBD</text>
          </g>
          <g data-testid="fab-classroom-sequence" className={hi('reference-order')}>
            <text x="55" y="82" fill="#f2f7ff" fontSize="14" fontWeight="800">FAB MEMORY AID = Frame · Axis · Buttock</text>
          </g>
          <g className={hi('reference-existing')}>
            <text x="480" y="320" fill="#6fb7ff" fontSize="12" textAnchor="end">Existing structure</text>
            <text x="480" y="336" fill="#6fb7ff" fontSize="11" textAnchor="end">when called out</text>
          </g>
          <g className={hi('reference-point')}>
            <text x="320" y="326" fill="#f2f7ff" fontSize="12" textAnchor="middle">Full address: Frame · Main Axis · Buttock / CL · existing structure</text>
          </g>
          <g className={hi('reference-point')}>
            <text x="320" y="346" fill="#a9c2dd" fontSize="12" textAnchor="middle">Check view · units · direction · instructor · never scale</text>
          </g>
          <text x="320" y="359" fill="#a9c2dd" fontSize="10" textAnchor="middle">ABSTRACT REFERENCE KEY · NOT TO SCALE · no spot/dot values</text>
        </>
      );
      break;
    default:
      label = 'Placeholder: this door waits on the book.';
      body = (
        <>
          <rect x="60" y="80" width="520" height="200" fill="#2a1f05" stroke="#ffb020" strokeWidth="3" rx="12" className={hi('unv-box')} />
          <text x="320" y="170" fill="#ffb020" fontSize="28" fontWeight="800" textAnchor="middle">UNVERIFIED</text>
          <text x="320" y="210" fill="#f2f7ff" fontSize="18" textAnchor="middle">waits on the book / instructor</text>
        </>
      );
  }
  return (
    <div className="sc-wrap" data-scene={mode}>
      <svg viewBox="0 0 640 360" role="img" aria-label={label}>
        {body}
      </svg>
    </div>
  );
}


type BoatPart = { id: string; label: string };
const BOAT_PARTS: BoatPart[] = [
  { id: 'find-bulkhead', label: 'Local bulkhead' },
  { id: 'forward', label: 'Forward direction · low frame numbers' },
  { id: 'next', label: 'Frame lines · next reference' },
  { id: 'work-piece', label: 'Local workpiece' },
];

const REFERENCE_PARTS: BoatPart[] = [
  { id: 'reference-view', label: 'Orientation arrows · FWD / PORT / STARBOARD' },
  { id: 'reference-frame', label: 'Frame plane · fore / aft' },
  { id: 'reference-axis', label: 'Main Axis / height plane' },
  { id: 'reference-centerline', label: 'Vertical centerline' },
  { id: 'reference-buttock', label: 'Buttock plane · port / starboard' },
  { id: 'reference-point', label: 'Reference intersection point' },
  { id: 'reference-existing', label: 'Named existing structure' },
  { id: 'reference-order', label: 'Frame → Axis → Buttock order' },
];

type BoatCanvasProps = {
  mode: 'boat' | 'ship-reference';
  selectedSpot: string;
  rotation: number;
  zoom: number;
  ready: boolean;
  onReady: () => void;
  onFallback: (reason: string) => void;
};

function BoatSceneCanvas({ mode, selectedSpot, rotation, zoom, ready, onReady, onFallback }: BoatCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<any>(null);

  useEffect(() => {
    let disposed = false;
    let renderer: any = null;
    let resizeObserver: ResizeObserver | null = null;
    let resizeHandler: (() => void) | null = null;
    let contextLostHandler: ((event: Event) => void) | null = null;
    const host = hostRef.current;
    if (!host) return undefined;

    const browserWindow = window as Window & { __SF_DISABLE_WEBGL__?: boolean };
    if (browserWindow.__SF_DISABLE_WEBGL__) {
      onFallback('webgl-disabled');
      return undefined;
    }

    let probeCanvas: HTMLCanvasElement | null = null;
    let probe: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    try {
      probeCanvas = document.createElement('canvas');
      probe = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    } catch {
      probe = null;
    }
    if (!probe) {
      onFallback('webgl-unavailable');
      return undefined;
    }

    const start = async () => {
      try {
        const THREE = await import('three');
        if (disposed) return;

        const width = Math.max(host.clientWidth, 320);
        const height = Math.max(host.clientHeight, 280);
        renderer = new THREE.WebGLRenderer({ canvas: probeCanvas ?? undefined, context: probe ?? undefined, antialias: true, alpha: false, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        renderer.domElement.style.display = 'block';
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.setAttribute('aria-hidden', 'true');

        contextLostHandler = (event: Event) => {
          event.preventDefault();
          if (!disposed) onFallback('webgl-context-lost');
        };
        renderer.domElement.addEventListener('webglcontextlost', contextLostHandler, { once: true });
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#F7FAFC');
        const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
        camera.position.set(7, 5, 8);
        camera.lookAt(0, 0, 0);

        const group = new THREE.Group();
        scene.add(group);
        const partObjects = new Map<string, any[]>();
        const baseColors: Record<string, number> = {
          'find-bulkhead': 0x005ea8,
          forward: 0x15803d,
          next: 0x4c86ad,
          'work-piece': 0x102a43,
          'reference-view': 0x15803d,
          'reference-frame': 0x005ea8,
          'reference-axis': 0x15803d,
          'reference-centerline': 0x64748b,
          'reference-buttock': 0x7c3aed,
          'reference-point': 0xffb020,
          'reference-existing': 0x334e68,
          'reference-order': 0xffb020,
        };

        const addPart = (id: string, geometry: any, position: [number, number, number], rotation3d: [number, number, number] = [0, 0, 0]) => {
          const material = new THREE.MeshBasicMaterial({ color: baseColors[id] ?? 0x4c86ad });
          const mesh = new THREE.Mesh(geometry, material);
          mesh.position.set(...position);
          mesh.rotation.set(...rotation3d);
          group.add(mesh);
          const existing = partObjects.get(id) ?? [];
          existing.push(mesh);
          partObjects.set(id, existing);
        };

        const addPlane = (id: string, geometry: any, position: [number, number, number], rotation3d: [number, number, number] = [0, 0, 0], opacity = 0.24) => {
          const material = new THREE.MeshBasicMaterial({ color: baseColors[id] ?? 0x4c86ad, transparent: true, opacity, side: THREE.DoubleSide });
          const mesh = new THREE.Mesh(geometry, material);
          mesh.position.set(...position);
          mesh.rotation.set(...rotation3d);
          group.add(mesh);
          const existing = partObjects.get(id) ?? [];
          existing.push(mesh);
          partObjects.set(id, existing);
        };

        // Generic curved compartment shell; geometry units are schematic only.
        const shell = new THREE.Mesh(
          new THREE.CylinderGeometry(2.8, 2.8, 7.2, 24, 1, true, 0, Math.PI),
          new THREE.MeshBasicMaterial({ color: 0x9fb3c8, wireframe: true, transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
        );
        shell.rotation.z = Math.PI / 2;
        group.add(shell);

        addPart('find-bulkhead', new THREE.BoxGeometry(0.14, 3.0, 5.0), [0.25, 0, 0]);
        addPart('next', new THREE.TorusGeometry(2.55, 0.045, 8, 24), [-2.35, 0, 0], [0, Math.PI / 2, 0]);
        addPart('next', new THREE.TorusGeometry(2.55, 0.045, 8, 24), [2.35, 0, 0], [0, Math.PI / 2, 0]);
        addPart('work-piece', new THREE.BoxGeometry(0.8, 0.36, 0.72), [0.3, -1.48, 0.12]);

        const floor = new THREE.Mesh(
          new THREE.BoxGeometry(7.0, 0.08, 5.0),
          new THREE.MeshBasicMaterial({ color: 0xcbd5e1 }),
        );
        floor.position.set(0, -1.72, 0);
        group.add(floor);

        const arrow = new THREE.ArrowHelper(
          new THREE.Vector3(-1, 0, 0),
          new THREE.Vector3(-2.5, 2.0, 0),
          1.4,
          baseColors.forward,
          0.35,
          0.18,
        );
        arrow.userData.baseColor = baseColors.forward;
        group.add(arrow);
        partObjects.set('forward', [arrow]);

        if (mode === 'ship-reference') {
          const portArrow = new THREE.ArrowHelper(
            new THREE.Vector3(0, 0, 1),
            new THREE.Vector3(0, 0, 0),
            1.35,
            0x005ea8,
            0.32,
            0.16,
          );
          const starboardArrow = new THREE.ArrowHelper(
            new THREE.Vector3(0, 0, -1),
            new THREE.Vector3(0, 0, 0),
            1.35,
            0xb45309,
            0.32,
            0.16,
          );
          portArrow.userData.baseColor = 0x005ea8;
          starboardArrow.userData.baseColor = 0xb45309;
          group.add(portArrow);
          group.add(starboardArrow);
          // Three reference planes meet at a schematic point: frame (fore/aft), height from Main Axis, and Buttock from centerline.
          // A separate named-structure block shows the book's fourth exact-location reference.
          addPlane('reference-frame', new THREE.PlaneGeometry(5.2, 5.2), [0.35, 0, 0], [0, Math.PI / 2, 0], 0.30);
          addPlane('reference-axis', new THREE.PlaneGeometry(6.5, 5.0), [0, 0.55, 0], [Math.PI / 2, 0, 0], 0.28);
          addPlane('reference-axis', new THREE.PlaneGeometry(6.5, 5.0), [0, 0, 0], [Math.PI / 2, 0, 0], 0.12);
          addPlane('reference-centerline', new THREE.PlaneGeometry(6.5, 5.2), [0, 0, 0], [0, 0, 0], 0.12);
          addPlane('reference-buttock', new THREE.PlaneGeometry(6.5, 5.2), [0, 0, 0.85], [0, 0, 0], 0.34);
          addPart('reference-point', new THREE.SphereGeometry(0.16, 18, 14), [0.35, 0.55, 0.85]);
          addPart('reference-existing', new THREE.BoxGeometry(0.18, 0.9, 1.2), [1.25, 0.55, 0.85]);
          partObjects.set('reference-order', partObjects.get('reference-point') ?? []);
          partObjects.set('reference-view', [arrow, portArrow, starboardArrow]);
        }

        const render = () => {
          if (!renderer || disposed) return;
          renderer.render(scene, camera);
        };
        runtimeRef.current = { THREE, renderer, scene, camera, group, partObjects, baseColors, render };

        resizeHandler = () => {
          if (!renderer || disposed) return;
          const nextWidth = Math.max(host.clientWidth, 320);
          const nextHeight = Math.max(host.clientHeight, 280);
          camera.aspect = nextWidth / nextHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(nextWidth, nextHeight, false);
          render();
        };
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(resizeHandler);
          resizeObserver.observe(host);
        } else {
          window.addEventListener('resize', resizeHandler);
        }
        onReady();
        render();
      } catch {
        if (renderer) {
          renderer.dispose();
          if (renderer.domElement?.parentNode === host) host.removeChild(renderer.domElement);
          renderer = null;
        }
        if (!disposed) onFallback('three-load-or-render-failed');
      }
    };

    void start();
    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
      if (renderer?.domElement && contextLostHandler) renderer.domElement.removeEventListener('webglcontextlost', contextLostHandler);
      const runtime = runtimeRef.current;
      if (runtime?.scene) {
        runtime.scene.traverse((object: any) => {
          object.geometry?.dispose?.();
          if (Array.isArray(object.material)) object.material.forEach((material: any) => material.dispose?.());
          else object.material?.dispose?.();
        });
      }
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
      }
      runtimeRef.current = null;
    };
  }, [mode, onReady, onFallback]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    runtime.group.rotation.y = rotation;
    runtime.camera.position.set(7 / zoom, 5 / zoom, 8 / zoom);
    runtime.camera.lookAt(0, 0, 0);
    for (const [id, objects] of runtime.partObjects.entries()) {
      const selected = id === selectedSpot;
      for (const object of objects) {
        if (object.isArrowHelper) {
          object.setColor(new runtime.THREE.Color(selected ? 0x16a34a : (object.userData?.baseColor ?? runtime.baseColors.forward)));
        } else if (object.material && object.material.color) {
          object.material.color.setHex(selected ? 0x16a34a : (runtime.baseColors[id] ?? 0x4c86ad));
        }
      }
    }
    runtime.render();
  }, [selectedSpot, rotation, zoom, ready]);

  return <div ref={hostRef} className="sc3d-canvas-host" data-testid={mode === 'ship-reference' ? 'ship-reference-3d-canvas' : 'boat-3d-canvas'} aria-hidden="true" />;
}

export function SceneViewer({ mode, spot }: { mode: SceneMode; spot: string }) {
  const [rendererMode, setRendererMode] = useState<'svg' | 'three'>('svg');
  const [use3D, setUse3D] = useState(true);
  const [selectedSpot, setSelectedSpot] = useState(spot);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const partRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => setSelectedSpot(spot), [spot]);
  const handleReady = useCallback(() => setRendererMode('three'), []);
  const handleFallback = useCallback(() => { setRendererMode('svg'); setUse3D(false); }, []);

  if (mode !== 'boat' && mode !== 'ship-reference') return <Scene mode={mode} spot={spot} />;
  const parts = mode === 'ship-reference' ? REFERENCE_PARTS : BOAT_PARTS;

  const handlePartKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % parts.length;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index - 1 + parts.length) % parts.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = parts.length - 1;
    else return;
    event.preventDefault();
    partRefs.current[next]?.focus();
  };

  const fallbackTransform = 'scale(' + zoom + ') rotate(' + rotation + 'rad)';
  return (
    <section
      className="sc3d-viewer"
      data-testid="scene-viewer"
      data-scene={mode}
      data-renderer={rendererMode}
      data-step-id={spot}
      data-selected-part={selectedSpot}
      data-rotation={rotation}
      data-zoom={zoom}
    >
      <div className="sc3d-stage">
        <div className={'sc3d-svg-fallback' + (rendererMode === 'three' ? ' is-hidden' : '')} data-testid="scene-svg-fallback" style={{ transform: fallbackTransform }}>
          <Scene mode={mode} spot={selectedSpot} />
        </div>
        {use3D && (
          <div className={'sc3d-canvas-layer' + (rendererMode === 'three' ? ' is-visible' : '')} aria-hidden="true">
            <BoatSceneCanvas mode={mode} selectedSpot={selectedSpot} rotation={rotation} zoom={zoom} ready={rendererMode === 'three'} onReady={handleReady} onFallback={handleFallback} />
          </div>
        )}
      </div>

      <div className="sc3d-toolbar" role="group" aria-label="Schematic view controls">
        <button type="button" data-testid="scene-rotate-left" aria-label="Rotate left" onClick={() => setRotation((value) => value - 0.2)}>Rotate left</button>
        <button type="button" data-testid="scene-rotate-right" aria-label="Rotate right" onClick={() => setRotation((value) => value + 0.2)}>Rotate right</button>
        <button type="button" data-testid="scene-zoom-in" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(1.6, Number((value + 0.1).toFixed(2))))}>Zoom in</button>
        <button type="button" data-testid="scene-zoom-out" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(0.7, Number((value - 0.1).toFixed(2))))}>Zoom out</button>
        <button type="button" data-testid="scene-reset-view" onClick={() => { setRotation(0); setZoom(1); }}>Reset view</button>
        {rendererMode === 'three' && <button type="button" data-testid="scene-use-2d" onClick={() => { setRendererMode('svg'); setUse3D(false); }}>Use 2D view</button>}
        <span className="sc3d-renderer-label">{rendererMode === 'three' ? 'Local 3D' : '2D fallback'}</span>
      </div>

      <div className="sc3d-part-list" role="group" aria-label={mode === 'ship-reference' ? 'Reference plane list' : 'Schematic part list'} data-testid="scene-part-list">
        <p>{mode === 'ship-reference' ? 'Choose a reference plane or point to highlight it.' : 'Choose a part to highlight it.'} Keyboard: arrow keys, Home, End.</p>
        <div>
          {parts.map((part, index) => (
            <button
              key={part.id}
              ref={(node) => { partRefs.current[index] = node; }}
              type="button"
              data-testid={'scene-part-' + part.id}
              aria-pressed={selectedSpot === part.id}
              onClick={() => setSelectedSpot(part.id)}
              onKeyDown={(event) => handlePartKeyDown(event, index)}
            >
              {part.label}
            </button>
          ))}
        </div>
      </div>
      <p className="sc3d-notice">Schematic only · not to scale · no real dimensions or fit values. {mode === 'ship-reference' ? 'Frame / Main Axis / Buttock planes are shown as a reference aid, not a drawing.' : ''}</p>
    </section>
  );
}
