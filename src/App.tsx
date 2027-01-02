import {portableImport,portableExport,restorePaperImport} from './engine/paperRecord';
import {frameTopics,isFrame} from './engine/frameDistance';
import {isInput} from './engine/heatInput';
import {AppliedMath} from './components/Preheat';
import {heatTopics,heatTrack} from './engine/preheat';
import { useCallback, useEffect, useRef, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { ProgressScreen, SearchScreen, SettingsScreen, ShellHome, TodayScreen, TrackScreen, TracksScreen, MistakesScreen, type ShellTarget } from './components/AppShellScreens';
import { getTrack } from './engine/shell';
import { TopicList } from './components/TopicList';
import { TopicPlaceholder } from './components/TopicPlaceholder';
import { getTopic, isTopicBuilt } from './data/topics';
import { JobCockpit, type GateInfo } from './components/JobCockpit';
import { MathCockpit } from './components/MathCockpit';
import { nextHelpAmount } from './engine/hints';
import { MixedRunner, PrintScreen, TestScreen } from './components/TestScreen';
import { buildJobProblem } from './engine/jobDoors';
import { jobPracticeParams, jobPracticeMatches } from './engine/mathDoors';
import { getDoor } from './engine/registry';
import { hasBackup, loadSave, resetSave, restoreBackup, writeSave, type DoorSave, type Draft, type SaveData, type Stage } from './engine/storage';
import { APP_VERSION } from './version';

type View =
  | { kind: 'home' }
  | { kind: 'today' }
  | { kind: 'search' }
  | { kind: 'tracks' }
  | { kind: 'track'; id: string }
  | { kind: 'mistakes' }
  | { kind: 'progress' }
  | { kind: 'settings' }
  | { kind: 'lessons' }
  | { kind: 'door'; id: string; jump: boolean }
  | { kind: 'test' }
  | { kind: 'mixed' }
  | { kind: 'print' }
  | { kind: 'topics' }
  | { kind: 'topic'; topicId: string };
export interface CockpitRoute {
  stage?: Stage;
  step?: number;
}

function parseLocation(save: SaveData): { view: View; route: CockpitRoute | null; doorId: string | null } {
  const sp = new URLSearchParams(window.location.search);
  const viewParam = sp.get('view');
  if (viewParam === 'today') return { view: { kind: 'today' }, route: null, doorId: null };
  if (viewParam === 'search') return { view: { kind: 'search' }, route: null, doorId: null };
  if (viewParam === 'tracks') return { view: { kind: 'tracks' }, route: null, doorId: null };
  if (viewParam === 'track') {
    const track = getTrack(sp.get('track'));
    if (track) return { view: { kind: 'track', id: track.id }, route: null, doorId: null };
    return { view: { kind: 'tracks' }, route: null, doorId: null };
  }
  if (viewParam === 'mistakes') return { view: { kind: 'mistakes' }, route: null, doorId: null };
  if (viewParam === 'progress') return { view: { kind: 'progress' }, route: null, doorId: null };
  if (viewParam === 'settings') return { view: { kind: 'settings' }, route: null, doorId: null };
  if (viewParam === 'lessons') return { view: { kind: 'lessons' }, route: null, doorId: null };
  if (sp.get('view') === 'print') return { view: { kind: 'print' }, route: null, doorId: null };
  if (sp.get('view') === 'topics') {
    const topicId = sp.get('topic');
    const topic = topicId ? getTopic(topicId) : null;
    if (topic && !isTopicBuilt(topic)) return { view: { kind: 'topic', topicId: topic.id }, route: null, doorId: null };
    return { view: { kind: 'topics' }, route: null, doorId: null };
  }
  const raw = sp.get('door') ?? window.location.hash.replace(/^#\/?/, '');
  const door = raw ? getDoor(raw) : null;
  if (!door) return { view: { kind: 'home' }, route: null, doorId: null };
  if (door.engine === 'test') {
    return { view: sp.get('mixed') === '1' ? { kind: 'mixed' } : { kind: 'test' }, route: null, doorId: door.id };
  }
  const stageRaw = sp.get('stage');
  const stage: Stage | undefined = stageRaw === 'twin' || stageRaw === 'guided' || stageRaw === 'solo' ? stageRaw : undefined;
  const stepNum = Number(sp.get('step'));
  const step = Number.isInteger(stepNum) && stepNum > 0 ? stepNum : undefined;
  const jumpFromUrl = sp.get('jump') === '1' && !!save.jump && save.jump.mathDoor === door.id;
  const jump = jumpFromUrl || (save.last === door.id && save.lastJump && !!save.jump);
  return {
    view: { kind: 'door', id: door.id, jump },
    route: stage || step ? { stage, step } : null,
    doorId: door.id,
  };
}

type UrlMode = 'jump' | 'mixed' | 'print' | 'topics' | 'today' | 'search' | 'tracks' | 'mistakes' | 'progress' | 'settings' | 'lessons';

function urlFor(doorId: string | null, route?: CockpitRoute | null, mode?: UrlMode): string {
  const sp = new URLSearchParams();
  if (
    mode === 'print' ||
    mode === 'topics' ||
    mode === 'today' ||
    mode === 'search' ||
    mode === 'tracks' ||
    mode === 'mistakes' ||
    mode === 'progress' ||
    mode === 'settings' ||
    mode === 'lessons'
  )
    sp.set('view', mode);
  else if (mode === 'mixed') {
    sp.set('door', 'test');
    sp.set('mixed', '1');
  } else if (doorId) {
    sp.set('door', doorId);
    if (route?.stage) sp.set('stage', route.stage);
    if (route?.step) sp.set('step', String(route.step));
    if (mode === 'jump') sp.set('jump', '1');
  }
  const q = sp.toString();
  return `${window.location.pathname}${q ? `?${q}` : ''}`;
}

function topicUrl(id: string): string {
  const sp = new URLSearchParams();
  sp.set('view', 'topics');
  sp.set('topic', id);
  return `${window.location.pathname}?${sp.toString()}`;
}

function trackUrl(id: string): string {
  const sp = new URLSearchParams();
  sp.set('view', 'track');
  sp.set('track', id);
  return `${window.location.pathname}?${sp.toString()}`;
}

function currentUrl(): string {
  return `${window.location.pathname}${window.location.search}`;
}

function pushUrl(url: string): void {
  if (currentUrl() !== url) window.history.pushState({}, '', url);
}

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
    if (!j) return 'Checklist · Step 1';
    const stage = j.stage ?? 'guided';
    if (stage === 'twin') return `Watch Twin · Step ${(j.twinStep ?? 0) + 1} of ${j.done.length}`;
    if (stage === 'solo') return `Solo Blank · Step ${j.step + 1} of ${j.done.length}`;
    return `Checklist · Step ${j.step + 1} of ${j.done.length}`;
  }
  if (door.engine === 'test') return 'Open-book test mode';
  return 'Open';
}

function initApp(): { save: SaveData; view: View; route: CockpitRoute | null } {
  const save = loadSave();
  const parsed = parseLocation(save);
  let nextSave = save;
  if (parsed.view.kind === 'door' && save.last !== parsed.view.id) {
    nextSave = { ...save, last: parsed.view.id, lastJump: parsed.view.jump };
    writeSave(nextSave);
  }
  return { save: nextSave, view: parsed.view, route: parsed.route };
}

export default function App() {
  const [boot] = useState(initApp);
  const [save, setSave] = useState<SaveData>(boot.save);
  const [view, setView] = useState<View>(boot.view);
  const [route, setRoute] = useState<CockpitRoute | null>(boot.route);
  const [nonce, setNonce] = useState(0);
  const [dataMsg, setDataMsg] = useState<string | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const saveRef = useRef(save);
  saveRef.current = save;

  const update = useCallback((fn: (s: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = fn(prev);
      writeSave(next);
      return next;
    });
  }, []);

  const open = (id: string) => {
    const door = getDoor(id);
    if (!door) return;
    if (door.engine === 'test') {
      setView({ kind: 'test' });
      setRoute(null);
      pushUrl(urlFor('test'));
      window.scrollTo(0, 0);
      return;
    }
    update((s) => ({ ...s, last: door.id, lastJump: false }));
    setNonce((n) => n + 1);
    setRoute(null);
    setView({ kind: 'door', id: door.id, jump: false });
    pushUrl(urlFor(door.id));
    window.scrollTo(0, 0);
  };

  /** Math jump from a job step: enter the math door in jump mode (URL keeps jump=1) so it returns to the exact job step. */
  const openJump = (id: string) => {
    const door = getDoor(id);
    if (!door || door.engine !== 'math') return;
    update((s) => ({ ...s, last: door.id, lastJump: true }));
    setNonce((n) => n + 1);
    setRoute(null);
    setView({ kind: 'door', id: door.id, jump: true });
    pushUrl(urlFor(door.id, null, 'jump'));
    window.scrollTo(0, 0);
  };

  const home = () => {
    setView({ kind: 'home' });
    setRoute(null);
    pushUrl(urlFor(null));
    window.scrollTo(0, 0);
  };

  const showTest = () => {
    setView({ kind: 'test' });
    setRoute(null);
    pushUrl(urlFor('test'));
    window.scrollTo(0, 0);
  };

  const showPrint = () => {
    setView({ kind: 'print' });
    setRoute(null);
    pushUrl(urlFor(null, null, 'print'));
    window.scrollTo(0, 0);
  };

  const showTopics = () => {
    setView({ kind: 'topics' });
    setRoute(null);
    pushUrl(urlFor(null, null, 'topics'));
    window.scrollTo(0, 0);
  };

  const showTopic = (topicId: string) => {
    const topic = getTopic(topicId);
    if (!topic) return;
    if (isTopicBuilt(topic)) {
      open(topic.registry_id!);
      return;
    }
    setView({ kind: 'topic', topicId: topic.id });
    setRoute(null);
    pushUrl(topicUrl(topic.id));
    window.scrollTo(0, 0);
  };

  const startMixed = () => {
    setView({ kind: 'mixed' });
    setRoute(null);
    pushUrl(urlFor(null, null, 'mixed'));
    window.scrollTo(0, 0);
  };

  const showTrack = (trackId: string) => {
    const track = getTrack(trackId);
    if (!track) return;
    setView({ kind: 'track', id: track.id });
    setRoute(null);
    pushUrl(trackUrl(track.id));
    window.scrollTo(0, 0);
  };

  const go = (target: ShellTarget) => {
    if (target === 'home') home();
    else if (target === 'test') showTest();
    else if (target === 'topics') showTopics();
    else if (target === 'print') showPrint();
    else if (target === 'lessons') {
      setView({ kind: 'lessons' });
      setRoute(null);
      pushUrl(urlFor(null, null, 'lessons'));
      window.scrollTo(0, 0);
    } else {
      setView({ kind: target });
      setRoute(null);
      pushUrl(urlFor(null, null, target));
      window.scrollTo(0, 0);
    }
  };

  const continueLast = () => {
    const id = save.last ?? 'dec-add';
    if (save.lastJump && save.jump && save.jump.mathDoor === id) openJump(id);
    else open(id);
  };

  const doExport = async () => {
    try {
      const text = await portableExport();
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shipfitter-trainer-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDataMsg('Exported with SHA-256 integrity check. Keep the file to bring your progress back.');
    } catch (error) {
      setDataMsg(`Export failed: ${error instanceof Error ? error.message : 'Could not create the export file.'}`);
    }
  };

  const doImport = async (file: File) => {
    try {
      const text = await file.text();
      const result = await portableImport(text);
      if(!result){setDataMsg('Cancelled. Nothing changed.');return;}
      if (result.ok) {
        setSave(result.data);
        setDataMsg('portable' in result ? 'Imported after SHA-256 verification. Use Undo portable import to recover the previous records.' : result.legacy
          ? 'Imported an older schema-v2 file. Its structure was validated, but it did not include a SHA-256 checksum. Your previous record was backed up first.'
          : 'Imported after SHA-256 verification. Your previous record was backed up first.');
      } else setDataMsg(`Import refused: ${result.reason}`);
    } catch (error) {
      setDataMsg(`Import refused: ${error instanceof Error ? error.message : 'The file could not be read.'}`);
    }
  };

  const doRestore = () => {
    const result = restoreBackup();
    if (result.ok) {
      setSave(result.data);
      setDataMsg('Restored the last on-device backup. The record you replaced is now the backup.');
    } else setDataMsg(`Restore refused: ${result.reason}`);
  };

  const doReset = () => {
    if (window.confirm('Reset classic practice only? Paper Math stays unchanged. A classic backup is kept.')) {
      setSave(resetSave());
      setDataMsg('Progress reset. Only classic practice changed. Paper Math is unchanged.');
    }
  };

  /** A cockpit reports its exact stage and step so the URL is shareable and survives refresh. */
  const onRoute = useCallback((r: CockpitRoute) => {
    const v = viewRef.current;
    if (v.kind !== 'door') return;
    const url = urlFor(v.id, r, v.jump ? 'jump' : undefined);
    if (currentUrl() !== url) window.history.replaceState({}, '', url);
  }, []);

  // Browser Back/Forward follows the URL: same door, stage and step.
  useEffect(() => {
    const onPop = () => {
      const parsed = parseLocation(saveRef.current);
      const pv = parsed.view;
      if (pv.kind === 'door' && saveRef.current.last !== pv.id) {
        update((s) => ({ ...s, last: pv.id, lastJump: pv.jump }));
      }
      setView(parsed.view);
      setRoute(parsed.route);
      setNonce((n) => n + 1);
      window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [update]);

  const onIssue = useCallback((key: string) => update((s) => ({ ...s, ledger: { ...s.ledger, [key]: (s.ledger[key] ?? 0) + 1 } })), [update]);

  const onRep = (doorId: string, clean: boolean) =>
    update((s) => {
      const m = s.mastery[doorId] ?? { reps: 0, cleanReps: 0, streak: 0 };
      const help = s.help[doorId] ?? 3;
      return {
        ...s,
        mastery: { ...s.mastery, [doorId]: { reps: m.reps + 1, cleanReps: m.cleanReps + (clean ? 1 : 0), streak: clean ? m.streak + 1 : 0 } },
        help: { ...s.help, [doorId]: nextHelpAmount(help, clean) },
      };
    });

  const inputLesson=view.kind==='topic'?view.topicId==='heat-input-formula':
    (view.kind==='door'||view.kind==='track')&&isInput(view.id);
  const frameSkill=view.kind==='topic'?frameTopics[view.topicId]:
    (view.kind==='door'||view.kind==='track')&&isFrame(view.id)?0:undefined;
  const heatSkill = frameSkill!==undefined?frameSkill:inputLesson?0:view.kind === 'topic' ? heatTopics[view.topicId]
    : (view.kind === 'door' && view.id === 'preheat') || (view.kind === 'track' && view.id === heatTrack) ? 0 : undefined;
  let main;
  if (heatSkill !== undefined) {
    main = <AppliedMath frames={frameSkill!==undefined} input={inputLesson} key={frameSkill!==undefined?'frames-'+frameSkill:inputLesson?'heat-input':heatSkill} initial={heatSkill} back={view.kind === 'topic' ? showTopics : view.kind === 'track' ? () => go('tracks') : home} />;
  } else if (view.kind === 'door') {
    const door = getDoor(view.id)!;
    if (door.engine === 'math') {
      const jump = view.jump && save.jump && save.jump.mathDoor === door.id ? save.jump : null;
      const original = jump ? buildJobProblem(jump.jobId).steps[jump.step]?.needsMath : undefined;
      main = (
        <MathCockpit
          key={`${door.id}:${jump ? 'jump' : 'study'}:${nonce}`}
          door={door}
          mode={jump ? 'jump' : 'study'}
          save={save.doors[door.id] ?? null}
          initialRoute={route}
          onRoute={onRoute}
          fixedParams={jump?.params}
          originalJobParams={original?.door === door.id ? original.params : undefined}
          jumpDraft={jump?.draft ?? null}
          jumpLabel={jump ? `Math for ${getDoor(jump.jobId)?.title} · Step ${jump.step + 1}. Your job step is saved.` : undefined}
          help={save.help[door.id] ?? 3}
          ledger={save.ledger}
          mastery={save.mastery[door.id]}
          onSave={(ds: DoorSave) => update((s) => ({ ...s, doors: { ...s.doors, [door.id]: ds } }))}
          onJumpDraft={(d: Draft) => update((s) => (s.jump ? { ...s, jump: { ...s.jump, params: d.params, draft: d } } : s))}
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
      main = (
        <JobCockpit
          key={`${door.id}:${nonce}`}
          door={door}
          draft={save.jobs[door.id] ?? null}
          initialRoute={route}
          onRoute={onRoute}
          gate={gate}
          onSave={(d) => update((s) => ({ ...s, jobs: { ...s.jobs, [door.id]: d } }))}
          onDoMath={(step) => {
            const need = buildJobProblem(door.id).steps[step].needsMath;
            if (!need) return;
            update((s) => {
              const same = s.jump && s.jump.jobId === door.id && s.jump.step === step && s.jump.mathDoor === need.door && !jobPracticeMatches(need.door, need.params, s.jump.params) && (!s.jump.draft || !jobPracticeMatches(need.door, need.params, s.jump.draft.params));
              return { ...s, jump: same ? s.jump : { jobId: door.id, step, mathDoor: need.door, params: jobPracticeParams(need.door, need.params, Date.now() >>> 0), draft: null } };
            });
            openJump(need.door);
          }}
          onOpenDoor={(id) => open(id)}
          onIssue={onIssue}
          onHome={home}
        />
      );
    }
  } else if (view.kind === 'test') {
    main = <TestScreen onHome={home} onMixed={startMixed} onOpen={(id) => open(id)} />;
  } else if (view.kind === 'mixed') {
    main = <MixedRunner onHome={home} onIssue={onIssue} />;
  } else if (view.kind === 'print') {
    main = <PrintScreen onHome={home} />;
  } else if (view.kind === 'topics') {
    main = <TopicList onHome={home} onOpen={(id) => open(id)} onOpenTopic={showTopic} />;
  } else if (view.kind === 'topic') {
    main = <TopicPlaceholder topicId={view.topicId} onTopics={showTopics} onHome={home} onOpenDoor={(id) => open(id)} />;
  } else if (view.kind === 'today') {
    main = (
      <TodayScreen
        save={save}
        resumeText={resumeText(save)}
        onContinue={continueLast}
        onGo={go}
        onOpenDoor={(id) => open(id)}
        onOpenTrack={showTrack}
        onMixed={startMixed}
      />
    );
  } else if (view.kind === 'tracks') {
    main = <TracksScreen onGo={go} onOpenTrack={showTrack} />;
  } else if (view.kind === 'search') {
    main = <SearchScreen onGo={go} onOpenDoor={(id) => open(id)} onOpenTrack={showTrack} />;
  } else if (view.kind === 'track') {
    const track = getTrack(view.id);
    main = track ? (
      <TrackScreen track={track} onGo={go} onOpenDoor={(id) => open(id)} />
    ) : (
      <TracksScreen onGo={go} onOpenTrack={showTrack} />
    );
  } else if (view.kind === 'mistakes') {
    main = <MistakesScreen save={save} onGo={go} onOpenDoor={(id) => open(id)} />;
  } else if (view.kind === 'progress') {
    main = <ProgressScreen save={save} onGo={go} onOpenDoor={(id) => open(id)} />;
  } else if (view.kind === 'settings') {
    main = <SettingsScreen onRecover={()=>{
      try{const prior=restorePaperImport();if(prior){setSave(prior);setDataMsg('Restored portable records. Undo again to switch back.')}else setDataMsg('Cancelled. Nothing changed.')}
      catch{setDataMsg('Recovery failed. Check storage and the recovery record.')}
    }} dataMsg={dataMsg} hasBackup={hasBackup()} onExport={doExport} onImport={doImport} onRestore={doRestore} onReset={doReset} onGo={go} />;
  } else if (view.kind === 'lessons') {
    main = (
      <HomeScreen
        save={save}
        resumeText={resumeText(save)}
        onResume={continueLast}
        onOpen={(id) => open(id)}
        onTopics={showTopics}
        dataMsg={dataMsg}
        onExport={doExport}
        onImport={doImport}
        onReset={doReset}
      />
    );
  } else {
    main = (
      <ShellHome
        save={save}
        resumeText={resumeText(save)}
        onContinue={continueLast}
        onGo={go}
        onOpenDoor={(id) => open(id)}
        onOpenTrack={showTrack}
      />
    );
  }

  const decAddCockpit = (view.kind === 'door' && heatSkill === undefined) || view.kind === 'test' || view.kind === 'mixed';
  const homeShell = view.kind === 'lessons' || view.kind === 'topics' || (view.kind === 'topic' && heatSkill === undefined);
  const appShell = heatSkill !== undefined ||
    view.kind === 'home' ||
    view.kind === 'today' ||
    view.kind === 'search' ||
    view.kind === 'print' ||
    view.kind === 'tracks' ||
    view.kind === 'track' ||
    view.kind === 'mistakes' ||
    view.kind === 'progress' ||
    view.kind === 'settings';

  return (
    <div
      className={`sf-shell${decAddCockpit ? ' sf-dec-cockpit-shell' : ''}${homeShell ? ' sf-home-shell' : ''}${appShell ? ' sf-p05-shell' : ''}`}
      data-build={APP_VERSION}
    >
      <div className="sf-wrap">
        <header className="sf-header sf-no-print">
          <div className="sf-brand">
            <span className="sf-brand-mark" aria-hidden="true">
              SF
            </span>
            <span className="sf-brand-text">
              Shipfitter <span className="sf-brand-accent">Trainer</span>
            </span>
          </div>
          <nav className="sf-nav-links" aria-label="Main">
            <button
              type="button"
              className="sf-nav-btn"
              data-testid="nav-home"
              aria-current={view.kind === 'home' ? 'page' : undefined}
              onClick={() => go('home')}
            >
              Home
            </button>
            <button
              type="button"
              className="sf-nav-btn"
              data-testid="nav-today"
              aria-current={view.kind === 'today' ? 'page' : undefined}
              onClick={() => go('today')}
            >
              Today
            </button>
            <button
              type="button"
              className="sf-nav-btn"
              data-testid="nav-search"
              aria-current={view.kind === 'search' ? 'page' : undefined}
              onClick={() => go('search')}
            >
              Search
            </button>
            <button
              type="button"
              className="sf-nav-btn"
              data-testid="nav-tracks"
              aria-current={view.kind === 'tracks' || view.kind === 'track' ? 'page' : undefined}
              onClick={() => go('tracks')}
            >
              Tracks
            </button>
            <button
              type="button"
              className="sf-nav-btn"
              data-testid="nav-mistakes"
              aria-current={view.kind === 'mistakes' ? 'page' : undefined}
              onClick={() => go('mistakes')}
            >
              Mistakes
            </button>
            <button
              type="button"
              className="sf-nav-btn"
              data-testid="nav-progress"
              aria-current={view.kind === 'progress' ? 'page' : undefined}
              onClick={() => go('progress')}
            >
              Progress
            </button>
            <button
              type="button"
              className="sf-nav-btn"
              data-testid="nav-print"
              aria-current={view.kind === 'print' ? 'page' : undefined}
              onClick={() => go('print')}
            >
              Print
            </button>
            <button
              type="button"
              className="sf-nav-btn"
              data-testid="nav-settings"
              aria-current={view.kind === 'settings' ? 'page' : undefined}
              onClick={() => go('settings')}
            >
              Settings
            </button>
          </nav>
        </header>
        <main>{main}</main>
      </div>
    </div>
  );
}
