import { useEffect, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { PaperEngine } from './components/PaperEngine';
import { OrientScreen } from './components/OrientScreen';
import { PrintScreen, TestScreen } from './components/TestScreen';
import { getTopic } from './utils/registry';
import {
  loadPaperProgress,
  savePaperProgress,
  type PaperProgress,
  type PaperStage,
  type SoloDraft,
} from './utils/paperEngine';

type View = 'home' | 'paper' | 'orient' | 'test' | 'print';

interface PaperStart {
  stage: PaperStage;
  step: number;
  test: boolean;
  solo?: SoloDraft | null;
}

export default function App() {
  const [progress, setProgress] = useState<PaperProgress>(() => loadPaperProgress());
  const [view, setView] = useState<View>('home');
  const [activeTopicId, setActiveTopicId] = useState('dec-to-frac');
  const [paperStart, setPaperStart] = useState<PaperStart>({ stage: 'twin', step: 0, test: false });
  const [orientMode, setOrientMode] = useState<'classroom' | 'boat'>('classroom');

  const openTopic = (id: string) => {
    const topic = getTopic(id);
    if (!topic) return;
    setActiveTopicId(id);
    setPaperStart({ stage: 'twin', step: 0, test: false, solo: null });
    setView('paper');
  };

  const resume = () => {
    const topic = getTopic(progress.topicId);
    setActiveTopicId(topic ? topic.id : 'dec-to-frac');
    setPaperStart({
      stage: progress.stage,
      step: progress.step,
      test: false,
      solo: progress.stage === 'solo' ? progress.solo ?? null : null,
    });
    setView('paper');
  };

  const startTest = (id: string) => {
    setActiveTopicId(id);
    setPaperStart({ stage: 'solo', step: 0, test: true, solo: null });
    setView('paper');
  };

  const handleProgress = (stage: PaperStage, step: number, solo: SoloDraft | null = null) => {
    setProgress((prev) => {
      const nextSolo = stage === 'solo' ? solo ?? prev.solo ?? null : null;
      const same =
        prev.topicId === activeTopicId &&
        prev.stage === stage &&
        prev.step === step &&
        JSON.stringify(prev.solo ?? null) === JSON.stringify(nextSolo);
      if (same) return prev;
      const next: PaperProgress = { topicId: activeTopicId, stage, step, solo: nextSolo };
      savePaperProgress(next);
      return next;
    });
  };

  useEffect(() => {
    // Saved state stays on this device. Nothing is sent over the network.
  }, [progress]);

  const activeTopic = getTopic(activeTopicId) ?? getTopic('dec-to-frac')!;

  return (
    <div className="sf-shell">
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
            <button type="button" className="sf-nav-btn" aria-current={view === 'home' ? 'page' : undefined} onClick={() => setView('home')}>
              Home
            </button>
            <button
              type="button"
              className="sf-nav-btn"
              aria-current={view === 'orient' ? 'page' : undefined}
              onClick={() => {
                setOrientMode('classroom');
                setView('orient');
              }}
            >
              Boat / Classroom
            </button>
            <button
              type="button"
              className="sf-nav-btn"
              aria-current={view === 'test' ? 'page' : undefined}
              onClick={() => setView('test')}
            >
              Test
            </button>
            <button
              type="button"
              className="sf-nav-btn"
              aria-current={view === 'print' ? 'page' : undefined}
              onClick={() => setView('print')}
            >
              One-page sheet
            </button>
          </nav>
        </header>

        <main>
          {view === 'home' && (
            <HomeScreen
              resume={progress}
              onResume={resume}
              onOpenTopic={openTopic}
              onOpenOrient={(mode) => {
                setOrientMode(mode);
                setView('orient');
              }}
              onOpenTest={() => setView('test')}
              onOpenPrint={() => setView('print')}
            />
          )}

          {view === 'paper' && (
            <PaperEngine
              key={`${activeTopic.id}:${paperStart.stage}:${paperStart.step}:${paperStart.test ? 'test' : 'study'}`}
              topic={activeTopic}
              initialStage={paperStart.stage}
              initialStep={paperStart.step}
              initialSolo={paperStart.solo ?? null}
              testMode={paperStart.test}
              onHome={() => setView('home')}
              onProgress={handleProgress}
            />
          )}

          {view === 'orient' && <OrientScreen initialMode={orientMode} onHome={() => setView('home')} />}

          {view === 'test' && <TestScreen onHome={() => setView('home')} onOpenTopic={openTopic} onStartTest={startTest} />}

          {view === 'print' && <PrintScreen onHome={() => setView('home')} />}
        </main>
      </div>
    </div>
  );
}
