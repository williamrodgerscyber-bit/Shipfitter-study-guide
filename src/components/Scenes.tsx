import type { ReactElement } from 'react';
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
          <rect x="288" y="238" width="64" height="44" fill="#ffb020" rx="4" />
          <text x="320" y="310" fill="#f2f7ff" fontSize="17" fontWeight="700" textAnchor="middle">your piece (small, local work)</text>
          <text x="320" y="28" fill="#ffb020" fontSize="19" fontWeight="800" textAnchor="middle">local bulkhead</text>
          <g className={hi('forward')}>
            <text x="24" y="66" fill="#35d99a" fontSize="19" fontWeight="800">← FORWARD · low frames</text>
            <text x="616" y="66" fill="#ffb020" fontSize="19" fontWeight="800" textAnchor="end">AFT · high frames →</text>
          </g>
          <text x="320" y="352" fill="#a9c2dd" fontSize="16" textAnchor="middle">Huge curved compartment — the rest runs beyond the screen</text>
        </>
      );
      break;
    case 'blueprint':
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
    case 'safety': {
      label = 'Book-traced Safety and PPE checklist: JHA, clothing, boots, eye and face, hearing, grinding, hot work, PPE Matrix. Reference only, never work authorization.';
      const items: [string, string][] = [
        ['jha', 'JHA each shift'],
        ['clothing', 'Natural fibers + jacket'],
        ['boots', 'Boots min 5 in'],
        ['eyes', 'Helmet shade 10+'],
        ['hearing', 'Earplugs — no ear buds'],
        ['grinding', 'Goggles + face shield'],
        ['hotwork', 'Nonflammable blankets'],
        ['ppe-matrix', 'PPE Matrix X all 4'],
      ];
      body = (
        <>
          <rect x="24" y="28" width="592" height="300" rx="12" fill="#0b1d33" stroke="#38d6f5" strokeWidth="2" />
          <text x="44" y="62" fill="#ffb020" fontSize="20" fontWeight="800">SAFETY / PPE — BOOK CHECKLIST (UNSCORED)</text>
          {items.map(([id, text], i) => (
            <g key={id} className={hi(id)}>
              <rect x="44" y={78 + i * 29} width="552" height="24" rx="4" fill="#102a43" stroke={spot === id ? '#ffb020' : '#1e3a5c'} strokeWidth={spot === id ? 2.5 : 1} />
              <text x="56" y={95 + i * 29} fill="#f2f7ff" fontSize="14" fontWeight="700">✓ {text}</text>
            </g>
          ))}
          <text x="320" y="348" fill="#ffb020" fontSize="14" fontWeight="700" textAnchor="middle">Reference only — never work authorization</text>
        </>
      );
      break;
    }
    case 'tools': {
      label = 'Book Ch. 4 torch recognition: oxygen and fuel cylinders, regulators, hoses, torch with neutral flame. Simulation only, never live torch work.';
      body = (
        <>
          <rect x="24" y="28" width="592" height="300" rx="12" fill="#0b1d33" stroke="#38d6f5" strokeWidth="2" />
          <g className={hi('setup')}>
            <rect x="48" y="78" width="54" height="170" rx="22" fill="#1e6f5c" stroke="#35d99a" strokeWidth="2" />
            <text x="75" y="168" fill="#f2f7ff" fontSize="13" fontWeight="800" textAnchor="middle">OXY</text>
            <rect x="118" y="98" width="48" height="150" rx="20" fill="#8a4b12" stroke="#ffb020" strokeWidth="2" />
            <text x="142" y="178" fill="#f2f7ff" fontSize="12" fontWeight="800" textAnchor="middle">FUEL</text>
          </g>
          <g className={hi('adjust')}>
            <circle cx="75" cy="104" r="13" fill="#0b1d33" stroke="#35d99a" strokeWidth="2" />
            <circle cx="142" cy="122" r="12" fill="#0b1d33" stroke="#ffb020" strokeWidth="2" />
            <text x="175" y="110" fill="#a9c2dd" fontSize="13" fontWeight="700">35 PSI OXY / 5 PSI FUEL (training)</text>
            <text x="175" y="128" fill="#ffb020" fontSize="13" fontWeight="700">Drop test every set-up</text>
          </g>
          <path d="M90 104 C 190 70, 260 70, 330 142 M156 122 C 220 108, 280 112, 330 150" fill="none" stroke="#38d6f5" strokeWidth="3" />
          <g className={hi('light')}>
            <rect x="330" y="140" width="66" height="22" rx="5" fill="#486581" stroke="#f2f7ff" strokeWidth="2" />
            <path d="M396 151 L 430 140 L 430 162 Z" fill="#ffb020" />
            <path d="M430 151 L 468 133 L 460 151 L 468 169 Z" fill="#56c7ff" />
            <text x="452" y="196" fill="#a9c2dd" fontSize="13" fontWeight="700" textAnchor="middle">neutral flame</text>
          </g>
          <g className={hi('backfire')}>
            <text x="404" y="82" fill="#ff8a5c" fontSize="13" fontWeight="800">BACKFIRE: fuel first</text>
          </g>
          <g className={hi('flashback')}>
            <text x="404" y="104" fill="#ff5c7a" fontSize="13" fontWeight="800">FLASHBACK: oxygen first</text>
          </g>
          <g className={hi('oxygen')}>
            <text x="404" y="126" fill="#35d99a" fontSize="13" fontWeight="700">No O₂ for cleaning/venting</text>
          </g>
          <text x="320" y="316" fill="#ffb020" fontSize="14" fontWeight="700" textAnchor="middle">Book Ch. 4 recognition · simulation only · never live torch work</text>
        </>
      );
      break;
    }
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
