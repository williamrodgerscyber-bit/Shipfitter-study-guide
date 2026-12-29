import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { calcInit, calcPress, type CalcState } from '../engine/basicCalc';
import { freshParams, MATH_IMPLS, buildProblem } from '../engine/mathDoors';
import { createPrintSheet } from '../engine/print';
import { DOORS, getDoor, isScored, searchDoors } from '../engine/registry';
import type { Params } from '../engine/types';
import { Calculator } from './Calculator';
import { BlueprintDrawer, CheatPanel, Coach, type SheetTab } from './CockpitParts';
import { MathCockpit } from './MathCockpit';
import { MathCockpitShell } from './MathCockpitShell';

const MIXED = Object.keys(MATH_IMPLS);

export function TestScreen({ onHome, onMixed, onOpen }: { onHome: () => void; onMixed: () => void; onOpen: (id: string) => void }) {
  const test = getDoor('test')!;
  const scored = DOORS.filter((d) => isScored(d));
  const practice = DOORS.filter((d) => d.engine === 'math' && !isScored(d));
  const waiting = DOORS.filter((d) => d.engine === 'placeholder');
  const [tab, setTab] = useState<SheetTab>('teach');
  const prevTabRef = useRef<SheetTab>('teach');
  const [query, setQuery] = useState('');
  const [calc, setCalc] = useState<CalcState>(calcInit);
  const q = query.trim();
  const hits = q ? searchDoors(q).slice(0, 4) : [];
  const tabs: SheetTab[] = ['teach', 'cheat', 'calc', 'blueprint'];
  const activeTab: SheetTab = tabs.includes(tab) ? tab : 'teach';
  const openTab = (t: SheetTab) => {
    if (t === 'blueprint' && activeTab !== 'blueprint') prevTabRef.current = activeTab;
    setTab(t);
  };
  const openBlueprint = () => openTab('blueprint');
  const closeBlueprint = () => {
    const prev = prevTabRef.current;
    prevTabRef.current = 'teach';
    setTab(prev === 'blueprint' ? 'teach' : prev);
  };

  const panel = (
    <div className="tr-panel">
      <label className="tr-search-label" htmlFor="tr-search">
        SEARCH THE REFERENCE
      </label>
      <div className="tr-search-row">
        <input
          id="tr-search"
          type="search"
          autoComplete="off"
          spellCheck={false}
          placeholder="Search the reference..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {q && (
          <button type="button" onClick={() => setQuery('')}>
            Clear
          </button>
        )}
      </div>
      {q && (
        <div className="tr-hits" data-testid="search-results">
          {hits.length === 0 ? (
            <p className="tr-empty">Nothing matched. Try one word, like “fractions”, “decimals”, or “blueprint”.</p>
          ) : (
            hits.map((d) => (
              <button key={d.id} type="button" className="tr-hit" onClick={() => onOpen(d.id)}>
                {d.title}
              </button>
            ))
          )}
        </div>
      )}
      <button type="button" className="ad-start-btn" onClick={onMixed} data-testid="start-mixed">
        START MIXED DRILL →
      </button>
      <p className="tr-hint">Mixed random problems. Numbers change every time. Open book, notes and a regular calculator are allowed.</p>
      <div className="tr-gap" data-testid="gap-unknown">
        <b>REAL GAP TEST — UNKNOWN</b>
        <span>Format, syllabus / coverage and date are not confirmed. Ask the instructor. No pass score is set or invented here.</span>
      </div>
    </div>
  );

  let sheetContent: ReactNode;
  if (activeTab === 'blueprint') {
    sheetContent = <BlueprintDrawer initial="epl" onClose={closeBlueprint} />;
  } else if (activeTab === 'calc') {
    sheetContent = <Calculator state={calc} onPress={(k) => setCalc(calcPress(calc, k))} collapsible />;
  } else if (activeTab === 'cheat') {
    sheetContent = (
      <div className="ad-teach-panel">
        <div className="ad-teach-kicker">CHEAT SHEET — VERIFIED DOORS</div>
        {scored.map((d) => (
          <CheatPanel key={d.id} door={d} />
        ))}
      </div>
    );
  } else {
    sheetContent = (
      <div className="ad-teach-panel tr-breakdown">
        <div className="ad-teach-kicker">CLEAN-REP BREAKDOWN</div>
        <div className="ad-checklist-card">
          <div className="ad-checklist-head">
            <span aria-hidden="true">✓</span> VERIFIED TOPICS · SCORED
          </div>
          <ul className="tr-list">
            {scored.map((d) => (
              <li key={d.id}>
                <button type="button" className="tr-link" onClick={() => onOpen(d.id)}>
                  {d.title}
                </button>
                <span className="tr-tag is-ver">VERIFIED · scored</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="ad-checklist-card tr-unv">
          <div className="ad-checklist-head">
            <span aria-hidden="true">○</span> UNVERIFIED TOPICS · UNSCORED
          </div>
          <ul className="tr-list">
            {practice.map((d) => (
              <li key={d.id}>
                <button type="button" className="tr-link" onClick={() => onOpen(d.id)}>
                  {d.title}
                </button>
                <span className="tr-tag is-unv">UNVERIFIED · unscored</span>
              </li>
            ))}
          </ul>
          <p className="tr-wait">Playable generic practice only: Adding Fractions — book method UNVERIFIED, unscored.</p>
          <p className="tr-wait">Waits on the book (not in Test): {waiting.map((d) => d.title).join(' · ')}</p>
        </div>
      </div>
    );
  }

  return (
    <MathCockpitShell
      mode="test"
      pillLabel="OPEN-BOOK TEST MODE"
      doorId="test"
      testId="test-screen"
      stage="solo"
      onStage={() => {}}
      onClose={onHome}
      onBlueprint={openBlueprint}
      progress={100}
      status="UNVERIFIED"
      statusTone="amber"
      eyebrow="SHIPFITTER TRAINER"
      title="Test Readiness"
      subtitle="Open-book test mode. Real GAP format, syllabus and date UNKNOWN."
      chips={[
        { label: 'VERIFIED', value: 'Clean reps only' },
        { label: 'UNSCORED', value: 'Practice doors' },
        { label: 'GAP FORMAT', value: 'UNKNOWN · no pass score' },
      ]}
      leadText="Open-book test mode. Numbers change every time. Real GAP test format, syllabus and date are unknown; no pass score is set here. Find the right door first, then the procedure, then the check."
      panel={panel}
      panelHead="MIXED DRILL — OPEN BOOK"
      spotlight="MIXED DRILL"
      note="Practice tool only. No score is recorded against your name."
      tabs={tabs}
      activeTab={activeTab}
      onTab={openTab}
      sheetContent={sheetContent}
      drawer={activeTab === 'blueprint'}
      onBack={onHome}
      onSkip={() => {}}
      skipDisabled
      checkLabel="Check"
      onCheck={() => {}}
      checkDisabled
      forwardLabel="Start"
      onForward={onMixed}
    />
  );
}

interface Rep {
  door: string;
  params: Params;
  phase: 'recognize' | 'work' | 'done';
  wrongPick: string | null;
  clean: boolean;
}

function newRep(seed: number, last?: string): Rep {
  let door = MIXED[seed % MIXED.length];
  if (door === last) door = MIXED[(seed + 1) % MIXED.length];
  return { door, params: freshParams(door, (seed * 2654435761) >>> 0, []), phase: 'recognize', wrongPick: null, clean: true };
}

export function MixedRunner({ onHome, onIssue }: { onHome: () => void; onIssue: (k: string) => void }) {
  const [seed, setSeed] = useState(() => (Date.now() & 0xffff) + 1);
  const [rep, setRep] = useState<Rep>(() => newRep(seed));
  const [tally, setTally] = useState({ scored: 0, scoredClean: 0, practice: 0 });
  const door = getDoor(rep.door)!;
  const prompt = buildProblem(rep.door, rep.params).prompt;

  if (rep.phase === 'work') {
    return (
      <MathCockpit
        key={`${rep.door}:${JSON.stringify(rep.params)}`}
        door={door}
        mode="test"
        fixedParams={rep.params}
        help={0}
        ledger={{}}
        onIssue={onIssue}
        onTestDone={(clean) => {
          setTally((t) =>
            isScored(door) ? { ...t, scored: t.scored + 1, scoredClean: t.scoredClean + (clean && rep.clean ? 1 : 0) } : { ...t, practice: t.practice + 1 },
          );
          setRep((r) => ({ ...r, phase: 'done', clean: r.clean && clean }));
        }}
        onHome={onHome}
      />
    );
  }

  return (
    <div className="sf-page ck-page" data-testid="mixed">
      <button type="button" className="sf-back" onClick={onHome}>
        ← Home
      </button>
      <h1>Mixed reps</h1>
      <p className="sf-sub">
        Scored (VERIFIED): {tally.scoredClean} clean of {tally.scored} · Practice (unscored): {tally.practice}
      </p>
      <div className="ck-reading">
        <span className="ck-sub">Problem</span>
        <span className="ck-prompt">{prompt}</span>
      </div>
      {rep.phase === 'recognize' && (
        <>
          <p className="ck-do">First: which door is this?</p>
          <div className="ck-choices">
            {MIXED.map((id) => (
              <button
                key={id}
                type="button"
                className={`ck-choice${rep.wrongPick === id ? ' is-frozen' : ''}`}
                onClick={() => {
                  if (id === rep.door) setRep((r) => ({ ...r, phase: 'work' }));
                  else {
                    onIssue('test.recognize');
                    setRep((r) => ({ ...r, wrongPick: id, clean: false }));
                  }
                }}
              >
                {getDoor(id)!.title}
              </button>
            ))}
          </div>
          {rep.wrongPick && (
            <Coach kind="bad" title="Time-Freeze">
              {`Recognition: this is not ${getDoor(rep.wrongPick)!.title}. Look at the problem: is it a decimal becoming a fraction, two fractions added, or two decimals added? Pick again.`}
            </Coach>
          )}
        </>
      )}
      {rep.phase === 'done' && (
        <>
          <Coach kind="good" title={rep.clean ? 'Clean' : 'Done'}>
            {`${door.title}: ${isScored(door) ? 'scored rep' : 'practice rep, unscored'}.`}
          </Coach>
          <button
            type="button"
            className="sf-btn sf-btn-go ck-wide"
            onClick={() => {
              const ns = seed + 7;
              setSeed(ns);
              setRep(newRep(ns, rep.door));
            }}
          >
            Next mixed rep →
          </button>
        </>
      )}
    </div>
  );
}

export function PrintScreen({ onHome }: { onHome: () => void }) {
  const [seed, setSeed] = useState(() => Date.now() >>> 0);
  const [printTarget, setPrintTarget] = useState<'worksheet' | 'key' | null>(null);
  const sheet = useMemo(() => createPrintSheet(seed, 6), [seed]);

  useEffect(() => {
    if (!printTarget) return;
    const timer = window.setTimeout(() => {
      window.print();
      setPrintTarget(null);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [printTarget]);

  return (
    <div className="sf-page sf-print-page p09-print-page" data-testid="print">
      <div className="p09-print-controls sf-no-print">
        <button type="button" className="sf-back" onClick={onHome}>← Home</button>
        <p className="sf-kicker">PRINT PRACTICE</p>
        <h1>Practice worksheet</h1>
        <p>Generated from verified practice doors only. Questions and answer key are separate print jobs. The answer key is not secret; keep it separate if you want to try the worksheet first.</p>
        <p className="p09-print-meta">Seed: <strong data-testid="print-seed">{sheet.seed}</strong> · App version: <strong data-testid="print-version">{sheet.version}</strong></p>
        <div className="p05-btn-row">
          <button type="button" className="p05-btn" data-testid="new-print-sheet" onClick={() => setSeed((current) => (current + 0x9e3779b9) >>> 0)}>
            New sheet
          </button>
          <button type="button" className="p05-btn p05-btn-primary" data-testid="print-worksheet" onClick={() => setPrintTarget('worksheet')}>
            Print worksheet
          </button>
          <button type="button" className="p05-btn" data-testid="print-answer-key" onClick={() => setPrintTarget('key')}>
            Print answer key
          </button>
        </div>
      </div>

      <section className="p09-print-doc" data-print-doc="worksheet" data-active={printTarget === 'worksheet' ? 'true' : 'false'}>
        <header className="p09-print-doc-head">
          <h1>Shipfitter Trainer — Practice Worksheet</h1>
          <p>Seed: {sheet.seed} · App version: {sheet.version}</p>
          <p>Open-book practice. Work each problem in the book order and check the result with your calculator.</p>
        </header>
        <ol className="p09-print-questions">
          {sheet.questions.map((question) => (
            <li className="p09-print-question" key={question.number} data-door-id={question.doorId}>
              <h2>{question.number}. {question.title}</h2>
              <p className="p09-print-prompt">{question.prompt}</p>
              <div className="p09-print-answer-line" aria-label="Space for your answer" />
              <p className="p09-print-source">VERIFIED source: {question.source}</p>
            </li>
          ))}
        </ol>
        <footer className="p09-print-footer">Worksheet only — the answer key is a separate print job.</footer>
      </section>

      <section className="p09-print-doc p09-print-key" data-print-doc="key" data-active={printTarget === 'key' ? 'true' : 'false'}>
        <header className="p09-print-doc-head">
          <h1>Shipfitter Trainer — Answer Key</h1>
          <p>Separate print job · Not secret · Seed: {sheet.seed} · App version: {sheet.version}</p>
        </header>
        <ol className="p09-print-questions">
          {sheet.questions.map((question) => (
            <li className="p09-print-question" key={question.number}>
              <h2>{question.number}. {question.title}</h2>
              <p className="p09-print-prompt">{question.prompt}</p>
              <p className="p09-print-key-answer"><strong>Answer:</strong> {question.answer}</p>
              <p className="p09-print-source">VERIFIED source: {question.source}</p>
            </li>
          ))}
        </ol>
        <footer className="p09-print-footer">Answer key for the matching worksheet seed {sheet.seed}.</footer>
      </section>
    </div>
  );
}
