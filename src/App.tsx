import { useCallback, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { JobCockpit, type GateInfo } from './components/JobCockpit';
import { MathCockpit } from './components/MathCockpit';
import { MixedRunner, PrintScreen, TestScreen } from './components/TestScreen';
import { buildJobProblem } from './engine/jobDoors';
import { buildProblem } from './engine/mathDoors';
import { getDoor } from './engine/registry';
import { exportSave, importSave, loadSave, resetSave, writeSave, type DoorSave, type Draft, type SaveData } from './engine/storage';

type View = { kind: 'home' } | { kind: 'door'; id: string; jump: boolean } | { kind: 'test' } | { kind: 'mixed' } | { kind: 'print' };

function resumeText(save: SaveData): string {
  const door = getDoor(save.last) ?? getDoor('dec-add')!;
  if (save.lastJump && save.jump) {
    const job = getDoor(save.jump.jobId);
    return `Math for ${job?.title ?? 'a job'} · Step ${save.jump.step + 1}`;
  }
  if (door.engine === 'math') {
    const ds = save.doors[door.id];
    if (!ds) return 'Watch Twin · Step 1';
    if (ds.stage === 'twin') return `Watch Twin · Step ${ds.twinStep + 1}`;
    const d = ds.stage === 'guided' ? ds.guided : ds.solo;
    if (!d) return ds.stage === 'guided' ? 'Guided · Step 1' : 'Solo blank';
    if (ds.stage === 'guided') return `Guided · Step ${d.step + 1} of ${d.done.length}${d.solved ? ' · done' : ''}`;
    const left = d.done.filter((x) => !x).length;
    return `Solo blank · ${d.solved ? 'rep done — new numbers next' : `${d.done.length - left} of ${d.done.length} steps checked`}`;
  }
  if (door.engine === 'job' || door.engine === 'placeholder') {
    const j = save.jobs[door.id];
    return j ? `Step ${j.step + 1} of ${j.done.length}` : 'Step 1';
  }
  return 'Open';
}

/** Proof/deep link: ?door=dec-add or #dec-add opens that door first. */
function startView(): View {
  const raw = new URLSearchParams(window.location.search).get('door') ?? window.location.hash.replace(/^#\/?/, '');
  const door = raw ? getDoor(raw) : undefined;
  return door && door.engine !== 'test' ? { kind: 'door', id: door.id, jump: false } : { kind: 'home' };
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSave();
    const start = startView();
    return start.kind === 'door' && loaded.last !== start.id ? { ...loaded, last: start.id, lastJump: false } : loaded;
  });
  const [view, setView] = useState<View>(() => startView());
  const [nonce, setNonce] = useState(0);
  const [dataMsg, setDataMsg] = useState<string | null>(null);

  const update = useCallback((fn: (s: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = fn(prev);
      writeSave(next);
      return next;
    });
  }, []);

  const open = (id: string, jump = false) => {
    const door = getDoor(id);
    if (!door) return;
    if (door.engine === 'test') {
      setView({ kind: 'test' });
      return;
    }
    update((s) => ({ ...s, last: door.id, lastJump: jump }));
    setNonce((n) => n + 1);
    setView({ kind: 'door', id: door.id, jump });
    window.scrollTo(0, 0);
  };

  const onIssue = useCallback((key: string) => update((s) => ({ ...s, ledger: { ...s.ledger, [key]: (s.ledger[key] ?? 0) + 1 } })), [update]);

  const onRep = (doorId: string, clean: boolean) =>
    update((s) => {
      const m = s.mastery[doorId] ?? { reps: 0, cleanReps: 0, streak: 0 };
      const help = s.help[doorId] ?? 3;
      return {
        ...s,
        mastery: { ...s.mastery, [doorId]: { reps: m.reps + 1, cleanReps: m.cleanReps + (clean ? 1 : 0), streak: clean ? m.streak + 1 : 0 } },
        help: { ...s.help, [doorId]: clean ? Math.max(0, help - 1) : Math.min(3, help + 1) },
      };
    });

  const home = () => {
    setView({ kind: 'home' });
    window.scrollTo(0, 0);
  };

  let main;
  if (view.kind === 'door') {
    const door = getDoor(view.id)!;
    if (door.engine === 'math') {
      const jump = view.jump && save.jump && save.jump.mathDoor === door.id ? save.jump : null;
      main = (
        <MathCockpit
          key={`${door.id}:${jump ? 'jump' : 'study'}:${nonce}`}
          door={door}
          mode={jump ? 'jump' : 'study'}
          save={save.doors[door.id] ?? null}
          fixedParams={jump?.params}
          jumpDraft={jump?.draft ?? null}
          jumpLabel={jump ? `Math for ${getDoor(jump.jobId)?.title} · Step ${jump.step + 1}. Your job step is saved.` : undefined}
          help={save.help[door.id] ?? 3}
          ledger={save.ledger}
          mastery={save.mastery[door.id]}
          onSave={(ds: DoorSave) => update((s) => ({ ...s, doors: { ...s.doors, [door.id]: ds } }))}
          onJumpDraft={(d: Draft) => update((s) => (s.jump ? { ...s, jump: { ...s.jump, draft: d } } : s))}
          onReturn={() => jump && open(jump.jobId)}
          onIssue={onIssue}
          onRep={(clean) => onRep(door.id, clean)}
          onHome={home}
        />
      );
    } else {
      let gate: GateInfo | null = null;
      if (door.install_gate && door.prerequisite) {
        const pre = getDoor(door.prerequisite)!;
        const pd = save.jobs[pre.id];
        const done = pre.steps.map((_, i) => !!pd?.done[i]);
        gate = { open: done.every(Boolean), prereq: pre, done };
      }
      const j = save.jump;
      let mathResult: { step: number; answer: string } | null = null;
      if (j && j.jobId === door.id && j.draft?.solved) mathResult = { step: j.step, answer: buildProblem(j.mathDoor, j.params).answer };
      main = (
        <JobCockpit
          key={`${door.id}:${nonce}`}
          door={door}
          draft={save.jobs[door.id] ?? null}
          gate={gate}
          mathResult={mathResult}
          onSave={(d) => update((s) => ({ ...s, jobs: { ...s.jobs, [door.id]: d } }))}
          onDoMath={(step) => {
            const need = buildJobProblem(door.id).steps[step].needsMath;
            if (!need) return;
            update((s) => {
              const same = s.jump && s.jump.jobId === door.id && s.jump.step === step && s.jump.mathDoor === need.door;
              return { ...s, jump: same ? s.jump : { jobId: door.id, step, mathDoor: need.door, params: need.params, draft: null } };
            });
            open(need.door, true);
          }}
          onOpenDoor={(id) => open(id)}
          onIssue={onIssue}
          onHome={home}
        />
      );
    }
  } else if (view.kind === 'test') {
    main = <TestScreen onHome={home} onMixed={() => setView({ kind: 'mixed' })} onOpen={(id) => open(id)} />;
  } else if (view.kind === 'mixed') {
    main = <MixedRunner onHome={home} onIssue={onIssue} />;
  } else if (view.kind === 'print') {
    main = <PrintScreen onHome={home} />;
  } else {
    main = (
      <HomeScreen
        save={save}
        resumeText={resumeText(save)}
        onResume={() => open(save.last ?? 'dec-add', save.lastJump)}
        onOpen={(id) => open(id)}
        dataMsg={dataMsg}
        onExport={() => {
          const blob = new Blob([exportSave(save)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `shipfitter-trainer-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          setDataMsg('Exported. Keep the file to bring your progress back.');
        }}
        onImport={(file) => {
          file.text().then((text) => {
            const r = importSave(text);
            if (r.ok) {
              setSave(r.data);
              setDataMsg('Imported. Your old data was backed up first.');
            } else setDataMsg(`Import refused: ${r.reason}`);
          });
        }}
        onReset={() => {
          if (window.confirm('Reset all progress on this phone? A backup copy is kept.')) {
            setSave(resetSave());
            setDataMsg('Progress reset.');
          }
        }}
      />
    );
  }

  const decAddCockpit = view.kind === 'door' || view.kind === 'test' || view.kind === 'mixed';
  const homeShell = view.kind === 'home';

  return (
    <div className={`sf-shell${decAddCockpit ? ' sf-dec-cockpit-shell' : ''}${homeShell ? ' sf-home-shell' : ''}`}>
      <div className="sf-wrap">
        <header className="sf-header">
          <div className="sf-brand">
            <span className="sf-brand-mark" aria-hidden="true">
              SF
            </span>
            <span className="sf-brand-text">
              Shipfitter <span className="sf-brand-accent">Trainer</span>
            </span>
          </div>
          <nav className="sf-nav-links" aria-label="Main">
            <button type="button" className="sf-nav-btn" aria-current={view.kind === 'home' ? 'page' : undefined} onClick={home}>
              Home
            </button>
            <button type="button" className="sf-nav-btn" aria-current={view.kind === 'test' || view.kind === 'mixed' ? 'page' : undefined} onClick={() => setView({ kind: 'test' })}>
              Test
            </button>
            <button type="button" className="sf-nav-btn" aria-current={view.kind === 'print' ? 'page' : undefined} onClick={() => setView({ kind: 'print' })}>
              One-page sheet
            </button>
          </nav>
        </header>
        <main>{main}</main>
      </div>
    </div>
  );
}
