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
    case 'spots-dots':
      label = 'Sample plate with a line labelled CL, the plate edge, and a frame line.';
      body = (
        <>
          <rect x="60" y="60" width="520" height="220" fill="#9fb3c8" stroke="#f2f7ff" strokeWidth="2" className={hi('edge')} />
          <g className={hi('find-centerline')}>
            <line x1="320" y1="50" x2="320" y2="290" stroke="#102a43" strokeWidth="3" strokeDasharray="16 6 4 6" />
            <text x="332" y="80" fill="#102a43" fontSize="20" fontWeight="800">CL</text>
          </g>
          <line x1="160" y1="60" x2="160" y2="280" stroke="#2f7fe0" strokeWidth="2" strokeDasharray="7 6" />
          <text x="166" y="270" fill="#102a43" fontSize="14">frame line</text>
          {[220, 420].map((x) => (
            <circle key={x} cx={x} cy="170" r="6" fill="#102a43" />
          ))}
          <text x="320" y="320" fill="#a9c2dd" fontSize="15" textAnchor="middle">Sample marks only. Spot / dot / tolerance rules UNVERIFIED.</text>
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

type BoatCanvasProps = {
  selectedSpot: string;
  rotation: number;
  zoom: number;
  ready: boolean;
  onReady: () => void;
  onFallback: (reason: string) => void;
};

function BoatSceneCanvas({ selectedSpot, rotation, zoom, ready, onReady, onFallback }: BoatCanvasProps) {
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
        group.add(arrow);
        partObjects.set('forward', [arrow]);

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
  }, [onReady, onFallback]);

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
          object.setColor(new runtime.THREE.Color(selected ? 0x16a34a : runtime.baseColors.forward));
        } else if (object.material && object.material.color) {
          object.material.color.setHex(selected ? 0x16a34a : (runtime.baseColors[id] ?? 0x4c86ad));
        }
      }
    }
    runtime.render();
  }, [selectedSpot, rotation, zoom, ready]);

  return <div ref={hostRef} className="sc3d-canvas-host" data-testid="boat-3d-canvas" aria-hidden="true" />;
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

  if (mode !== 'boat') return <Scene mode={mode} spot={spot} />;

  const handlePartKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % BOAT_PARTS.length;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index - 1 + BOAT_PARTS.length) % BOAT_PARTS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = BOAT_PARTS.length - 1;
    else return;
    event.preventDefault();
    partRefs.current[next]?.focus();
  };

  const fallbackTransform = 'scale(' + zoom + ') rotate(' + rotation + 'rad)';
  return (
    <section
      className="sc3d-viewer"
      data-testid="scene-viewer"
      data-scene="boat"
      data-renderer={rendererMode}
      data-step-id={spot}
      data-selected-part={selectedSpot}
      data-rotation={rotation}
      data-zoom={zoom}
    >
      <div className="sc3d-stage">
        <div className={'sc3d-svg-fallback' + (rendererMode === 'three' ? ' is-hidden' : '')} data-testid="scene-svg-fallback" style={{ transform: fallbackTransform }}>
          <Scene mode="boat" spot={selectedSpot} />
        </div>
        {use3D && (
          <div className={'sc3d-canvas-layer' + (rendererMode === 'three' ? ' is-visible' : '')} aria-hidden="true">
            <BoatSceneCanvas selectedSpot={selectedSpot} rotation={rotation} zoom={zoom} ready={rendererMode === 'three'} onReady={handleReady} onFallback={handleFallback} />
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

      <div className="sc3d-part-list" role="group" aria-label="Schematic part list" data-testid="scene-part-list">
        <p>Choose a part to highlight it. Keyboard: arrow keys, Home, End.</p>
        <div>
          {BOAT_PARTS.map((part, index) => (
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
      <p className="sc3d-notice">Schematic only · not to scale · no real dimensions or fit values.</p>
    </section>
  );
}
