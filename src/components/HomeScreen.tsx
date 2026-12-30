import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Download,
  FileText,
  GraduationCap,
  ListChecks,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Target,
  Upload,
  Wrench,
} from 'lucide-react';
import topicsData from '../data/topics.json';
import { DOORS, getDoor, isScored, searchDoors } from '../engine/registry';

type TopicCountGroup = { topics: { scored: boolean; registry_id?: string }[] };
const TOPIC_GROUPS = (topicsData as unknown as { groups: TopicCountGroup[] }).groups;
const TOPIC_TOTAL = TOPIC_GROUPS.reduce((n, g) => n + g.topics.length, 0);
const TOPIC_BUILT = TOPIC_GROUPS.reduce((n, g) => n + g.topics.filter((t) => t.scored && t.registry_id).length, 0);
import type { SaveData } from '../engine/storage';
import type { DoorEntry } from '../engine/types';

export interface HomeProps {
  save: SaveData;
  resumeText: string;
  onResume: () => void;
  onOpen: (id: string) => void;
  onTopics: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
  dataMsg: string | null;
}

function isPlaceholderDoor(door: DoorEntry): boolean {
  return door.engine === 'placeholder' || door.steps.every((s) => s.id === 'placeholder');
}

function doorTag(door: DoorEntry): { text: string; tone: 'ver' | 'unv' } {
  if (door.id==='frames') return {text:'Distance · practice',tone:'unv'};
  if (door.id==='heat-input') return {text:'Heat input · practice',tone:'unv'};
  if (door.id==='preheat') return {text:'Preheating · practice',tone:'unv'};
  if (isScored(door)) return { text: 'VERIFIED · scored', tone: 'ver' };
  if (door.engine === 'math') return { text: 'Playable · UNVERIFIED', tone: 'unv' };
  if (isPlaceholderDoor(door)) return { text: 'WAITS ON THE BOOK · not built', tone: 'unv' };
  if (door.engine === 'job') {
    if (door.status_note.startsWith('book-traced')) return { text: 'Book-traced · UNVERIFIED', tone: 'unv' };
    return { text: 'Shell · UNVERIFIED', tone: 'unv' };
  }
  return { text: 'UNVERIFIED · unscored', tone: 'unv' };
}

function doorNote(door: DoorEntry): string | null {
  if (door.id==='frames') return 'Chapters 2 and 10 · Frame spacing and axis distances.';
  if (door.id==='heat-input') return 'Chapter 7 · Calculate joules per inch and check your work.';
  if (door.id==='preheat') return 'Chapter 5 practice available. Heat input is separate.';
  if (isScored(door)) return null;
  if (isPlaceholderDoor(door)) return 'Not built. Not scored.';
  if (door.engine === 'math') return door.status_note;
  if (door.engine === 'job') {
    if (door.id === 'classroom') return 'Picture 08 missing — no dimensions or spacing invented.';
    if (door.status_note.startsWith('book-traced')) return 'EB procedure, tolerances and page ranges UNVERIFIED where flagged.';
    return 'Sample shell only. Not EB procedure.';
  }
  if (door.engine === 'test') return 'Real GAP format, syllabus and date UNKNOWN. No pass score invented.';
  return null;
}

function DoorRow({ door, onOpen }: { door: DoorEntry; onOpen: (id: string) => void }) {
  const scored = isScored(door);
  const tag = doorTag(door);
  const note = doorNote(door);
  return (
    <button
      type="button"
      className={`hc-door${scored ? ' is-ver' : ''}`}
      data-door-id={door.id}
      data-scored={String(scored)}
      onClick={() => onOpen(door.id)}
    >
      <span className="hc-door-text">
        <span className="hc-door-name">
          {door.title}
          <span className={`hc-tag is-${tag.tone}`}>{tag.text}</span>
        </span>
        <span className="hc-door-desc">{door.desc}</span>
        {note && <span className="hc-door-note">{note}</span>}
      </span>
      <span className="hc-open" aria-hidden="true">
        OPEN <i>▸</i>
      </span>
    </button>
  );
}

interface FreezeHit {
  door: DoorEntry;
  stepTitle: string;
  count: number;
}

function findLastFreeze(save: SaveData): FreezeHit | null {
  let best: FreezeHit | null = null;
  for (const [key, count] of Object.entries(save.ledger)) {
    if (!count || count < 1) continue;
    for (const door of DOORS) {
      const step = door.steps.find((s) => s.mistake_ledger_key === key);
      const doorLevel = !step && door.mistake_ledger_key === key;
      if (step || doorLevel) {
        if (!best || count > best.count) best = { door, stepTitle: step ? step.title : door.title, count };
        break;
      }
    }
  }
  return best;
}

function SectionHead({ icon, title, note }: { icon: ReactNode; title: string; note?: string }) {
  return (
    <div className="hc-sec-head">
      <h2>
        {icon}
        <span>{title}</span>
      </h2>
      {note && <span className="hc-sec-note">{note}</span>}
    </div>
  );
}

export function HomeScreen({ save, resumeText, onResume, onOpen, onTopics, onExport, onImport, onReset, dataMsg }: HomeProps) {
  const [query, setQuery] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const q = query.trim();
  const hits = useMemo(() => (q ? searchDoors(q) : []), [q]);
  const resumeDoor = getDoor(save.last) ?? getDoor('dec-add')!;
  const target = resumeDoor;
  const targetMastery = save.mastery[target.id];
  const targetSave = save.doors[target.id];
  const freeze = useMemo(() => findLastFreeze(save), [save.ledger]);
  const sec = (s: DoorEntry['section']) => DOORS.filter((d) => d.section === s);
  const verifiedCount = DOORS.filter((d) => isScored(d)).length;
  const mathDoors = sec('math');
  const bookMath = sec('book-math');
  const jobDoors = sec('job');
  const testDoors = sec('test');
  const builtMath = mathDoors.filter((d) => d.engine === 'math').length;
  const waitMath = mathDoors.filter(isPlaceholderDoor).length;
  const placeholderList = [...mathDoors.filter(isPlaceholderDoor), ...bookMath.filter(d=>d.id!=='frames'&&d.id!=='preheat'&&d.id!=='heat-input')].map((d) => d.title);

  const targetMeta =
    target.engine === 'math'
      ? targetMastery
        ? `Clean reps ${targetMastery.cleanReps} of ${targetMastery.reps}`
        : targetSave
          ? targetSave.stage === 'twin'
            ? 'Watch Twin in progress'
            : targetSave.stage === 'guided'
              ? 'Checklist in progress'
              : 'Solo blank in progress'
          : 'Start: Watch Twin → Checklist → Solo blank'
      : target.engine === 'job'
        ? target.status_note.startsWith('book-traced')
          ? 'Book-traced checklist · UNVERIFIED'
          : 'Sample shell · UNVERIFIED'
        : target.engine === 'test'
          ? 'Open-book mixed reps · GAP format unknown'
          : 'Open-book mixed reps';

  return (
    <div className="sf-home hc-home" data-testid="home-console">
      <div className="hc-console" aria-label="Home map console">
        <div className="hc-console-top">
          <span className="hc-console-kicker">
            <span className="hc-console-dot" aria-hidden="true" /> SHIPYARD TRAINING CONSOLE
          </span>
          <span className="hc-console-chips">
            <span className="hc-console-status">
              <ShieldCheck size={12} aria-hidden="true" /> {verifiedCount} VERIFIED TOPICS
            </span>
            <span className="hc-console-chip">OPEN BOOK</span>
          </span>
        </div>

        <div className="hc-toprow">
          <div className="hc-tile hc-target" data-testid="home-target">
            <div className="hc-tile-label">
              <Target size={13} aria-hidden="true" /> CURRENT TARGET
            </div>
            <strong>{target.title}</strong>
            <span className="hc-tile-meta">{targetMeta}</span>
            <div className="hc-tile-foot">
              <span className={`hc-tag is-${isScored(target) ? 'ver' : 'unv'}`}>{doorTag(target).text}</span>
              <button type="button" className="hc-mini-btn" onClick={() => onOpen(target.id)}>
                OPEN
              </button>
            </div>
          </div>

          <div className="hc-tile hc-freeze" data-testid="home-freeze">
            <div className="hc-tile-label">
              <AlertTriangle size={13} aria-hidden="true" /> LAST FREEZE
            </div>
            {freeze ? (
              <>
                <strong>{freeze.door.title}</strong>
                <span className="hc-tile-meta">
                  {freeze.stepTitle} · {freeze.count} miss{freeze.count === 1 ? '' : 'es'} on record
                </span>
                <div className="hc-tile-foot">
                  <span className="hc-tag is-unv">TIME-FREEZE</span>
                  <button type="button" className="hc-mini-btn" data-testid="fix-freeze" onClick={() => onOpen(freeze.door.id)}>
                    FIX STEP
                  </button>
                </div>
              </>
            ) : (
              <>
                <strong>No freeze on record</strong>
                <span className="hc-tile-meta">A missed box in Guided shows here.</span>
              </>
            )}
          </div>

          <button type="button" className="hc-resume" onClick={onResume} data-testid="resume">
            <span className="hc-resume-ic" aria-hidden="true">
              <Play size={20} />
            </span>
            <span className="hc-resume-text">
              <b>RESUME CHALKBOARD</b>
              <small>
                {resumeDoor.title} · {resumeText}
              </small>
            </span>
            <span className="hc-resume-go" aria-hidden="true">
              ▶
            </span>
          </button>
        </div>
      </div>

      <section className="hc-search" aria-label="Search">
        <label htmlFor="sf-search-input">
          <Search size={14} aria-hidden="true" /> Search doors in your own words
        </label>
        <div className="hc-search-row">
          <input
            id="sf-search-input"
            type="search"
            autoComplete="off"
            spellCheck={false}
            placeholder="Try: adding decimals, fractions, blueprint"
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
          <div className="hc-hits" data-testid="search-results">
            {hits.length === 0 ? (
              <p className="hc-empty">Nothing matched. Try one word, like “fractions”, “decimals”, or “blueprint”.</p>
            ) : (
              hits.slice(0, 6).map((d) => <DoorRow key={d.id} door={d} onOpen={onOpen} />)
            )}
          </div>
        )}
      </section>

      <button type="button" className="hc-topics-link" onClick={onTopics} data-testid="open-topics">
        <span className="hc-topics-link-ic" aria-hidden="true">
          <ListChecks size={18} />
        </span>
        <span className="hc-topics-link-text">
          <b>MATH &amp; BLUEPRINT TOPICS — FULL LIST</b>
          <small>
            {TOPIC_TOTAL} topics in {TOPIC_GROUPS.length} groups · {TOPIC_BUILT} built and verified · {TOPIC_TOTAL - TOPIC_BUILT} title only
          </small>
        </span>
        <span className="hc-open" aria-hidden="true">
          VIEW <i>▸</i>
        </span>
      </button>

      {!q && (
        <>
          <div className="hc-panels">
            <section className="hc-sec hc-sec-core" aria-labelledby="h-math">
              <SectionHead
                icon={<GraduationCap size={16} aria-hidden="true" />}
                title="CORE ARITHMETIC & CONVERSIONS"
                note={`${builtMath} built · ${waitMath} wait on book`}
              />
              <div className="hc-doorlist">
                {mathDoors.map((d) => (
                  <DoorRow key={d.id} door={d} onOpen={onOpen} />
                ))}
              </div>
            </section>

            <section className="hc-sec hc-sec-book" aria-labelledby="h-book">
              <SectionHead icon={<BookOpen size={16} aria-hidden="true" />} title="APPLIED BOOK & BLUEPRINT MATH" note="Distance and heat practice" />
              <div className="hc-doorlist">
                {bookMath.map((d) => (
                  <DoorRow key={d.id} door={d} onOpen={onOpen} />
                ))}
              </div>
            </section>

            <section className="hc-sec hc-sec-job" aria-labelledby="h-job">
              <SectionHead icon={<Wrench size={16} aria-hidden="true" />} title="JOB DOORS — BOOK-TRACED + SHELLS" note="UNVERIFIED · never work authorization" />
              <div className="hc-doorlist hc-doorlist-job">
                {jobDoors.map((d) => (
                  <DoorRow key={d.id} door={d} onOpen={onOpen} />
                ))}
              </div>
            </section>

            <section className="hc-sec hc-sec-test" aria-labelledby="h-test">
              <SectionHead icon={<FileText size={16} aria-hidden="true" />} title="TEST & QUICK LABS" note="Open book · GAP format unknown" />
              <div className="hc-doorlist">
                {testDoors.map((d) => (
                  <DoorRow key={d.id} door={d} onOpen={onOpen} />
                ))}
              </div>
              <div className="hc-labs">
                <button type="button" className="hc-lab" onClick={() => onOpen('blueprint')}>
                  <FileText size={14} aria-hidden="true" /> Blueprint chain (sample)
                </button>
                <button type="button" className="hc-lab" onClick={() => onOpen('boat')}>
                  <Wrench size={14} aria-hidden="true" /> Boat Scale (shell)
                </button>
                <button type="button" className="hc-lab" onClick={() => onOpen('classroom')}>
                  <Wrench size={14} aria-hidden="true" /> Classroom Cell (shell · picture 08 missing)
                </button>
                <button type="button" className="hc-lab" onClick={() => onOpen('dec-add')}>
                  <GraduationCap size={14} aria-hidden="true" /> Adding Decimals drill
                </button>
              </div>
            </section>
          </div>

          <p className="hc-wait" data-testid="waits-list">
            <b>Waits on the book (exact list — placeholders, not built, not scored):</b> {placeholderList.join(' · ')}.{' '}
            <b>Adding Fractions</b> is playable generic practice; its book method is UNVERIFIED. Job-door EB procedure,
            tolerances and page ranges stay UNVERIFIED until the book, blueprint or instructor confirms them. Classroom Cell picture 08
            is missing.
          </p>

          <section className="hc-sec hc-data" aria-labelledby="h-data">
            <SectionHead icon={<ShieldCheck size={16} aria-hidden="true" />} title="SAVED ON THIS PHONE" note="Local only · no accounts" />
            <p className="hc-data-note">Progress, mistake ledger and reps stay in this browser only. Nothing is sent anywhere.</p>
            <div className="hc-data-row">
              <button type="button" className="hc-data-btn" onClick={onExport}>
                <Download size={14} aria-hidden="true" /> Export
              </button>
              <button type="button" className="hc-data-btn" onClick={() => fileRef.current?.click()}>
                <Upload size={14} aria-hidden="true" /> Import
              </button>
              <button type="button" className="hc-data-btn" onClick={onReset}>
                <RotateCcw size={14} aria-hidden="true" /> Reset
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImport(f);
                  e.target.value = '';
                }}
              />
            </div>
            {dataMsg && (
              <p className="hc-data-note" role="status">
                {dataMsg}
              </p>
            )}
          </section>

          <div className="hc-quicklabs" aria-label="Quick labs">
            <span className="hc-quicklabs-label">QUICK LABS:</span>
            <button type="button" className="hc-lab" onClick={() => onOpen('blueprint')}>
              Blueprint chain
            </button>
            <button type="button" className="hc-lab" onClick={() => onOpen('boat')}>
              Boat Scale
            </button>
            <button type="button" className="hc-lab" onClick={() => onOpen('classroom')}>
              Classroom Cell
            </button>
            <button type="button" className="hc-lab" onClick={() => onOpen('dec-add')}>
              Adding Decimals
            </button>
          </div>
          <p className="hc-foot">Shipfitter Trainer · Shipyard Training Console</p>
        </>
      )}
    </div>
  );
}
