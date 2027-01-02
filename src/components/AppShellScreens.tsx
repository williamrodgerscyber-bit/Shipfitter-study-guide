import {hasPaperRecovery,readPaper} from '../engine/paperRecord';
import {titles} from '../engine/paperCourse';
import {PaperCourse} from './PaperCourse';
import {isFrame} from '../engine/frameDistance';
import {isInput} from '../engine/heatInput';
import {isHeat} from '../engine/preheat';
import { Notebook } from './Notebook';
import { useMemo, useRef, useState } from 'react';
import type { SaveData } from '../engine/storage';
import {
  TRACKS,
  TRACK_GROUPS,
  TRACK_META,
  doorLanguage,
  isFreshSave,
  listMistakes,
  listPractice,
  shellCounts,
  trackPracticeDoors,
  trackRange,
  trackSections,
  trackSourceLine,
  trackStatus,
  tracksInGroup,
  type Track,
} from '../engine/shell';
import { getDoor } from '../engine/registry';
import { ERROR_KIND_LABELS } from '../engine/errorKinds';
import { ERROR_KINDS } from '../engine/types';
import { APP_VERSION } from '../version';
import { searchReference, type SearchStatus } from '../engine/search';

export type ShellTarget =
  | 'home'
  | 'today'
  | 'search'
  | 'tracks'
  | 'mistakes'
  | 'progress'
  | 'settings'
  | 'lessons'
  | 'topics'
  | 'print'
  | 'test';

export interface ShellNavProps {
  onGo: (target: ShellTarget) => void;
  onOpenDoor: (id: string) => void;
  onOpenTrack: (id: string) => void;
}

interface TrackCardProps {
  track: Track;
  onOpenTrack: (id: string) => void;
}

function TrackCard({ track, onOpenTrack }: TrackCardProps) {
  const status = trackStatus();
  return (
    <button
      type="button"
      className="p05-track"
      data-testid={`track-${track.id}`}
      onClick={() => onOpenTrack(track.id)}
    >
      <span className="p05-track-main">
        <span className="p05-track-title">{track.title}</span>
        <span className="p05-track-meta">
          {trackRange(track)}
          {trackSections(track) ? ` · ${trackSections(track)}` : ''}
        </span>
      </span>
      <span className={`p05-pill p05-pill-${status.tone}`}>{isFrame(track.id)||isHeat(track.id)||isInput(track.id)?'Math practice':status.text}</span>
    </button>
  );
}

function TrackGrid({ tracks, onOpenTrack }: { tracks: Track[]; onOpenTrack: (id: string) => void }) {
  return (
    <div className="p05-track-grid">
      {tracks.map((track) => (
        <TrackCard key={track.id} track={track} onOpenTrack={onOpenTrack} />
      ))}
    </div>
  );
}

function ContinueCard({
  save,
  fresh,
  resumeText,
  onContinue,
  onOpenDoor,
  onGo,
}: {
  save: SaveData;
  fresh: boolean;
  resumeText: string;
  onContinue: () => void;
  onOpenDoor: (id: string) => void;
  onGo: (target: ShellTarget) => void;
}) {
  const resumeDoor = getDoor(save.last);
  return (
    <section className="p05-card p05-continue" aria-labelledby="p05-continue-title">
      <h2 id="p05-continue-title">Classic practice</h2>
      {fresh ? (
        <p>
          Choose a classic track or open
          <strong> Adding Decimals</strong>.
        </p>
      ) : (
        <p>
          {resumeDoor ? `${resumeDoor.title} · ` : ''}
          {resumeText}
        </p>
      )}
      <div className="p05-btn-row">
        {fresh ? (
          <button type="button" className="p05-btn" onClick={() => onOpenDoor('dec-add')}>
            Classic · Adding Decimals
          </button>
        ) : (
          <button type="button" className="p05-btn" onClick={onContinue}>
            Continue classic lesson
          </button>
        )}
        <button type="button" className="p05-btn" onClick={() => onGo('tracks')}>
          Choose a track
        </button>
      </div>
    </section>
  );
}

/* ---------------- Home ---------------- */

export interface HomeProps {
  save: SaveData;
  resumeText: string;
  onContinue: () => void;
  onGo: (target: ShellTarget) => void;
  onOpenDoor: (id: string) => void;
  onOpenTrack: (id: string) => void;
}

export function ShellHome({ save, resumeText, onContinue, onGo, onOpenDoor, onOpenTrack }: HomeProps) {
  const fresh = isFreshSave(save);
  const counts = shellCounts(save);
  return (
    <div className="p05-screen" data-testid="p05-home">
      <section className="p05-hero" aria-labelledby="p05-home-title">
        <span className="p05-kicker">Shipfitter Trainer · Open book</span>
        <h1 id="p05-home-title">Learn the math. Drill the procedure.</h1>
        <PaperCourse />
        <p className="p05-lede">
          Start with math: recognize the problem, learn the procedure, follow along, then repeat with new numbers. Blueprint practice applies these skills.
        </p>
        <div className="p05-hero-row">
          <span className="p05-pill p05-pill-open">{fresh ? 'Classic · Fresh start' : 'Classic · in progress'}</span>
          <span className="p05-pill">{counts.openTracks} tracks open</span>
          <span className="p05-pill">{counts.builtLessons} built lessons</span>
        </div>
      </section>

      <section className="p05-card" aria-label="Applied math">
        <div className="p05-btn-row">
          <button type="button" className="p05-btn p05-btn-primary" onClick={()=>onOpenDoor('frames')}>Frames &amp; axis distances</button>
          <button type="button" className="p05-btn p05-btn-primary" onClick={()=>onOpenDoor('heat-input')}>Heat input math</button>
          <button type="button" className="p05-btn p05-btn-primary" onClick={()=>onOpenDoor('preheat')}>Preheating math</button>
          <button type="button" className="p05-btn" onClick={()=>onGo('topics')}>All math topics</button>
        </div>
        <p>Practice spacing, offsets, axis distances, heat input and preheating. Work on paper, then verify with calculator keys.</p>
      </section>
      <Notebook />
      <section className="p05-card" aria-labelledby="math-first-title" data-testid="math-first">
        <h2 id="math-first-title">More math lessons</h2>
        <p>Recognition → procedure and why → worked example → calculator keys → guided drill → independent drill.</p>
        <p>Use your book, notes and calculator throughout. Repeat with new numbers; no mandatory quiz.</p>
        <div className="p05-btn-row">
          {['dec-add', 'dec-to-frac', 'frac-to-dec', 'add-ft-in', 'sub-ft-in', 'fab-location'].map(id => (
            <button key={id} type="button" className="p05-btn p05-btn-primary" onClick={() => onOpenDoor(id)}>{getDoor(id)?.title}</button>
          ))}
          <button type="button" className="p05-btn" onClick={() => onGo('topics')}>All math topics and source status</button>
        </div>
        <details className="mf-operations">
          <summary>When to add, subtract, multiply or divide</summary>
          <dl>
            <dt>Add (+)</dt><dd>Combine quantities or adjacent distances into a total.</dd>
            <dt>Subtract (−)</dt><dd>Find a difference, remaining amount or missing distance.</dd>
            <dt>Multiply (×)</dt><dd>Scale a quantity or combine repeated equal amounts.</dd>
            <dt>Divide (÷)</dt><dd>Split into equal amounts or find a unit value.</dd>
          </dl>
          <p>For distance: first establish the requested axis, common reference, directions and units. Same-side unsigned offsets from the same origin: subtract for separation. Opposite sides: add for separation. Different origins or axes: establish a common reference before calculating.</p>
          <p>Expression order and procedural order are different. The built-in basic calculator evaluates successive operations left to right. Finish each intended intermediate calculation with equals before starting the next; do not assume precedence on an unfamiliar calculator.</p>
          <p>Generic arithmetic guidance, not a verified shipyard layout procedure.</p>
        </details>
      </section>

      <ContinueCard
        save={save}
        fresh={fresh}
        resumeText={resumeText}
        onContinue={onContinue}
        onOpenDoor={onOpenDoor}
        onGo={onGo}
      />

      <nav className="p05-quick" aria-label="Quick links">
        <button type="button" className="p05-quick-card" data-testid="quick-today" onClick={() => onGo('today')}>
          <span className="p05-quick-title">Today</span>
          <span className="p05-quick-note">Continue, warm-up practice and what needs another look.</span>
        </button>
        <button type="button" className="p05-quick-card" data-testid="quick-mistakes" onClick={() => onGo('mistakes')}>
          <span className="p05-quick-title">Mistakes</span>
          <span className="p05-quick-note">
            {counts.mistakes === 0
              ? 'Nothing on record yet.'
              : `${counts.mistakes} ${counts.mistakes === 1 ? 'miss' : 'misses'} on record.`}
          </span>
        </button>
        <button type="button" className="p05-quick-card" data-testid="quick-progress" onClick={() => onGo('progress')}>
          <span className="p05-quick-title">Progress</span>
          <span className="p05-quick-note">
            {counts.practiceRows === 0 ? 'Fresh start on this device.' : `${counts.practiceRows} lessons opened so far.`}
          </span>
        </button>
        <button type="button" className="p05-quick-card" data-testid="quick-settings" onClick={() => onGo('settings')}>
          <span className="p05-quick-title">Settings</span>
          <span className="p05-quick-note">Export or import your data, and see the app version.</span>
        </button>
      </nav>

      <section aria-labelledby="p05-home-tracks">
        <div className="p05-sec-head">
          <h2 id="p05-home-tracks">All tracks open</h2>
          <span className="p05-sec-note">{TRACKS.length} tracks</span>
        </div>
        <TrackGrid tracks={TRACKS} onOpenTrack={onOpenTrack} />
      </section>

      <section className="p05-card" aria-labelledby="p05-more-title">
        <h2 id="p05-more-title">More ways to study</h2>
        <div className="p05-btn-row">
          <button type="button" className="p05-btn" onClick={() => onGo('lessons')}>
            Lesson console
          </button>
          <button type="button" className="p05-btn" onClick={() => onGo('topics')}>
            Topic map
          </button>
          <button type="button" className="p05-btn" onClick={() => onGo('test')}>
            Open-book practice
          </button>
          <button type="button" className="p05-btn" onClick={() => onGo('print')}>
            One-page sheet
          </button>
        </div>
      </section>

      <p className="p05-foot">
        All tracks open from the first launch. A track with no checked source stays title only and is never drilled as
        fact.
      </p>
    </div>
  );
}

/* ---------------- Today ---------------- */

export interface TodayProps extends HomeProps {
  onMixed: () => void;
}

export function TodayScreen({ save, resumeText, onContinue, onGo, onOpenDoor, onOpenTrack, onMixed }: TodayProps) {
  const fresh = isFreshSave(save);
  const mistakes = listMistakes(save);
  const counts = shellCounts(save);
  return (
    <div className="p05-screen" data-testid="p05-today">
      <header className="p05-page-head">
        <span className="p05-kicker">Today</span>
        <h1>One place to start.</h1>
        <p className="p05-lede">
          Open a track, pick up where you left off, or try the built lessons again. Every track is open.
        </p>
      </header>

      <ContinueCard
        save={save}
        fresh={fresh}
        resumeText={resumeText}
        onContinue={onContinue}
        onOpenDoor={onOpenDoor}
        onGo={onGo}
      />

      <section className="p05-card" aria-labelledby="p05-today-mistakes">
        <div className="p05-sec-head">
          <h2 id="p05-today-mistakes">Needs another look</h2>
          <button type="button" className="p05-link-btn" onClick={() => onGo('mistakes')}>
            Open Mistakes
          </button>
        </div>
        {mistakes.length === 0 ? (
          <p>Nothing on record yet. A missed step shows here so you can open it again.</p>
        ) : (
          <ul className="p05-plain-list">
            {mistakes.slice(0, 4).map((item) => (
              <li key={item.key}>
                <span>
                  <strong>{item.doorTitle}</strong>
                  {item.stepTitle ? ` · ${item.stepTitle}` : ''}
                </span>
                <span className="p05-count">{item.count === 1 ? '1 miss' : `${item.count} misses`}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="p05-card" aria-labelledby="p05-today-practice">
        <h2 id="p05-today-practice">Built lessons you can open now</h2>
        <div className="p05-btn-row">
          <button type="button" className="p05-btn" onClick={() => onOpenDoor('dec-add')}>
            Adding Decimals
          </button>
          <button type="button" className="p05-btn p05-btn-primary" onClick={() => onOpenDoor('dec-to-frac')}>
            Decimals to Fractions
          </button>
          <button type="button" className="p05-btn" onClick={() => onGo('test')}>
            Open-book practice
          </button>
          <button type="button" className="p05-btn" onClick={() => onMixed()}>
            Mixed practice
          </button>
        </div>
        <p className="p05-note">
          {counts.builtLessons} registered lessons are ready. Chapters 5, 7 and 10 also include unscored math practice. Look for the practice label.
        </p>
      </section>

      <section aria-labelledby="p05-today-tracks">
        <div className="p05-sec-head">
          <h2 id="p05-today-tracks">Open a track</h2>
          <button type="button" className="p05-link-btn" onClick={() => onGo('tracks')}>
            See all tracks
          </button>
        </div>
        <TrackGrid tracks={TRACKS} onOpenTrack={onOpenTrack} />
      </section>
    </div>
  );
}

/* ---------------- Tracks ---------------- */

export interface TracksProps {
  onGo: (target: ShellTarget) => void;
  onOpenTrack: (id: string) => void;
}

export function TracksScreen({ onGo, onOpenTrack }: TracksProps) {
  return (
    <div className="p05-screen" data-testid="p05-tracks">
      <header className="p05-page-head">
        <span className="p05-kicker">Tracks</span>
        <h1>{TRACKS.length} tracks, all open.</h1>
        <p className="p05-lede">{TRACK_META.rule}</p>
      </header>

      {TRACK_GROUPS.map((group) => {
        const tracks = tracksInGroup(group.group);
        const headingId = `p05-group-${group.group}`;
        return (
          <section className="p05-card" key={group.group} aria-labelledby={headingId}>
            <div className="p05-sec-head">
              <h2 id={headingId}>{group.title}</h2>
              <span className="p05-sec-note">
                {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
              </span>
            </div>
            <p className="p05-note">{group.note}</p>
            <TrackGrid tracks={tracks} onOpenTrack={onOpenTrack} />
          </section>
        );
      })}

      <section className="p05-card" aria-labelledby="p05-gap-title">
        <h2 id="p05-gap-title">Gap pages</h2>
        <p>
          Book pages {TRACK_META.gapPages[0]} to {TRACK_META.gapPages[TRACK_META.gapPages.length - 1]} do not exist in
          the book. They are recorded as a gap and are not part of any track.
        </p>
      </section>

      <div className="p05-btn-row">
        <button type="button" className="p05-btn" onClick={() => onGo('home')}>
          Back to Home
        </button>
        <button type="button" className="p05-btn" onClick={() => onGo('today')}>
          Open Today
        </button>
      </div>
    </div>
  );
}

/* ---------------- One track ---------------- */

export interface SearchScreenProps {
  onGo: (target: ShellTarget) => void;
  onOpenDoor: (id: string) => void;
  onOpenTrack: (id: string) => void;
}

export function SearchScreen({ onGo, onOpenDoor, onOpenTrack }: SearchScreenProps) {
  const [query, setQuery] = useState('');
  const [trackId, setTrackId] = useState('');
  const [chapter, setChapter] = useState('');
  const [status, setStatus] = useState<SearchStatus | 'all'>('all');
  const chapters = useMemo(() => Array.from(new Set(TRACKS.map((track) => track.chapter).filter((value): value is string => Boolean(value))).values()).sort(), []);
  const results = useMemo(
    () => searchReference(query, { trackId: trackId || undefined, chapter: chapter || undefined, status }),
    [query, trackId, chapter, status],
  );

  return (
    <div className="sf-page p09-search-page" data-testid="search-screen">
      <div className="p09-search-head">
        <div>
          <p className="sf-kicker">REFERENCE FINDER</p>
          <h1>Search</h1>
          <p>Search titles, synonyms, clues, and lesson steps. Prefix matching is supported; results rank title first, then synonym, clue, and step.</p>
        </div>
        <button type="button" className="p05-btn p05-btn-primary" data-testid="search-print" onClick={() => onGo('print')}>
          Print practice sheet
        </button>
      </div>

      <label className="p09-search-label" htmlFor="p09-search-query">Search the study reference</label>
      <input
        id="p09-search-query"
        data-testid="search-query"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Try: decimal, frame, title block…"
        autoComplete="off"
      />

      <div className="p09-search-filters">
        <label>
          <span>Track</span>
          <select data-testid="search-track-filter" value={trackId} onChange={(event) => setTrackId(event.target.value)}>
            <option value="">All tracks</option>
            {TRACKS.map((track) => <option key={track.id} value={track.id}>{track.title}</option>)}
          </select>
        </label>
        <label>
          <span>Chapter</span>
          <select data-testid="search-chapter-filter" value={chapter} onChange={(event) => setChapter(event.target.value)}>
            <option value="">All chapters</option>
            {chapters.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label>
          <span>Source status</span>
          <select data-testid="search-status-filter" value={status} onChange={(event) => setStatus(event.target.value as SearchStatus | 'all')}>
            <option value="all">All statuses</option>
            <option value="verified">Verified</option>
            <option value="unverified">Unverified</option>
            <option value="gap">Gap</option>
          </select>
        </label>
      </div>

      <section className="p09-search-results" data-testid="search-results" aria-live="polite">
        {!query.trim() ? (
          <p className="p09-search-empty">Enter a word or phrase to find a track or lesson reference.</p>
        ) : results.length === 0 ? (
          <p className="p09-search-empty">No matching references. Try a shorter prefix or clear a filter.</p>
        ) : (
          <>
            <p className="p09-search-count">{results.length} matching reference{results.length === 1 ? '' : 's'}</p>
            {results.map(({ entry }) => (
              <article className="p09-search-result" key={entry.id} data-testid={`search-result-${entry.kind}-${entry.targetId}`}>
                <div className="p09-search-result-head">
                  <div>
                    <h2>{entry.title}</h2>
                    <p>{entry.kind === 'track' ? 'Track' : 'Lesson'} · {entry.chapter ?? entry.group ?? 'Reference'}</p>
                  </div>
                  <span className={`p09-status p09-status-${entry.status}`}>{isFrame(entry.targetId)||isHeat(entry.targetId)||isInput(entry.targetId)?'MATH PRACTICE':entry.status.toUpperCase()}</span>
                </div>
                <p className="p09-search-source">{isFrame(entry.targetId)?'Frame spacing and axis distances · Chapters 2 and 10 · practice dimensions':isInput(entry.targetId)?'Chapter 7 · Heat input in J/in · pp. 235, 240, 267–268':isHeat(entry.targetId)?'Preheating math · pp. 206–207, 213 · fictional charts. Heat input is separate.':entry.trace ? `Source: ${entry.trace.kind} · ${entry.trace.ref} · ${entry.trace.status}` : `Source: ${entry.sourceText}`}</p>
                {!isFrame(entry.targetId) && !isInput(entry.targetId) && !isHeat(entry.targetId) && entry.status !== 'verified' && <p className="p09-search-warning">Placeholder only. Source or method is not verified; this result is not used to generate practice.</p>}
                <div className="p09-search-actions">
                  <button type="button" className="p05-btn" onClick={() => entry.kind === 'track' ? onOpenTrack(entry.targetId) : onOpenDoor(entry.targetId)}>
                    Open {entry.kind === 'track' ? 'track' : 'lesson'}
                  </button>
                </div>
              </article>
            ))}
          </>
        )}
      </section>
    </div>
  );
}

export interface TrackProps {
  track: Track;
  onGo: (target: ShellTarget) => void;
  onOpenDoor: (id: string) => void;
}

export function TrackScreen({ track, onGo, onOpenDoor }: TrackProps) {
  const status = trackStatus();
  const sections = trackSections(track);
  const doors = trackPracticeDoors(track);
  const group = TRACK_GROUPS.find((g) => g.group === track.group);
  return (
    <div className="p05-screen" data-testid="p05-track">
      <button type="button" className="p05-back" onClick={() => onGo('tracks')}>
        ← All tracks
      </button>

      <section className="p05-hero" aria-labelledby="p05-track-title">
        <span className="p05-kicker">{group?.title ?? 'Track'}</span>
        <h1 id="p05-track-title">{track.title}</h1>
        <p className="p05-lede">{track.summary}</p>
        <div className="p05-hero-row">
          <span className={`p05-pill p05-pill-${status.tone}`}>{status.text}</span>
          <span className="p05-pill">{trackRange(track)}</span>
          {sections && <span className="p05-pill">{sections}</span>}
        </div>
      </section>

      <section className="p05-card" aria-labelledby="p05-track-now">
        <h2 id="p05-track-now">What is here now</h2>
        <p>
          This track is open from the start, but its lesson is not built yet. It stays title only: no method, value or
          answer is shown here, and nothing is checked or drilled as fact.
        </p>
        <p className="p05-source">{trackSourceLine(track)}</p>
        <p className="p05-note">
          The book, the blueprint or the instructor is the source of truth. Open questions stay listed for the
          instructor until a page confirms the answer.
        </p>
      </section>

      {doors.length > 0 && (
        <section className="p05-card" aria-labelledby="p05-track-doors">
          <h2 id="p05-track-doors">Lessons linked to this track</h2>
          <ul className="p05-door-list">
            {doors.map((door) => (
              <li key={door.id}>
                <span className="p05-door-main">
                  <span className="p05-door-title">{door.title}</span>
                  <span className="p05-door-meta">{doorLanguage(door)}</span>
                </span>
                <button
                  type="button"
                  className="p05-btn p05-btn-small"
                  data-testid={`open-door-${door.id}`}
                  onClick={() => onOpenDoor(door.id)}
                >
                  Open
                </button>
              </li>
            ))}
          </ul>
          <p className="p05-note">These lessons come from the earlier build. Their own status label says how far each one is checked.</p>
        </section>
      )}

      <div className="p05-btn-row">
        <button type="button" className="p05-btn" onClick={() => onGo('tracks')}>
          Back to all tracks
        </button>
        <button type="button" className="p05-btn" onClick={() => onGo('home')}>
          Home
        </button>
      </div>
    </div>
  );
}

/* ---------------- Mistakes ---------------- */

export interface MistakesProps {
  save: SaveData;
  onGo: (target: ShellTarget) => void;
  onOpenDoor: (id: string) => void;
}

export function MistakesScreen({ save, onGo, onOpenDoor }: MistakesProps) {
  const mistakes = listMistakes(save);
  const errorPatterns = ERROR_KINDS.map((kind) => ({ kind, label: ERROR_KIND_LABELS[kind], count: save.ledger[`error-kind.${kind}`] ?? 0 })).filter((item) => item.count > 0);
  return (
    <div className="p05-screen" data-testid="p05-mistakes">
      <header className="p05-page-head">
        <span className="p05-kicker">Mistakes</span>
        <h1>Practice what was missed.</h1>
        <p className="p05-lede">
          When a step is missed, it shows here so you can open the lesson again. This is your practice list.
        </p>
      </header>

      {mistakes.length === 0 ? (
        <section className="p05-card p05-empty" aria-labelledby="p05-mistakes-empty">
          <h2 id="p05-mistakes-empty">Nothing on record yet</h2>
          <p>A missed step shows here. Open any track or built lesson to start practising.</p>
          <div className="p05-btn-row">
            <button type="button" className="p05-btn p05-btn-primary" onClick={() => onGo('tracks')}>
              Open Tracks
            </button>
            <button type="button" className="p05-btn" onClick={() => onGo('today')}>
              Open Today
            </button>
          </div>
        </section>
      ) : (
        <section className="p05-card" aria-labelledby="p05-mistakes-list">
          <h2 id="p05-mistakes-list">{mistakes.length === 1 ? '1 step on record' : `${mistakes.length} steps on record`}</h2>
          <ul className="p05-door-list">
            {mistakes.map((item) => (
              <li key={item.key} data-testid={`mistake-${item.key}`}>
                <span className="p05-door-main">
                  <span className="p05-door-title">{item.doorTitle}</span>
                  <span className="p05-door-meta">
                    {item.stepTitle ?? 'Whole lesson'} · {item.count === 1 ? '1 miss' : `${item.count} misses`} on record
                  </span>
                </span>
                <button type="button" className="p05-btn p05-btn-small" onClick={() => onOpenDoor(item.doorId)}>
                  Open lesson
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {errorPatterns.length > 0 && (
        <section className="p05-card" aria-labelledby="p05-error-patterns" data-testid="error-patterns">
          <h2 id="p05-error-patterns">Error patterns</h2>
          <p className="p05-lede">These categories show what kind of check needs more practice.</p>
          <ul className="p05-door-list">
            {errorPatterns.map((item) => (
              <li key={item.kind} data-testid={`error-pattern-${item.kind}`}>
                <span className="p05-door-main">
                  <span className="p05-door-title">{item.label}</span>
                  <span className="p05-door-meta">{item.count === 1 ? '1 check' : `${item.count} checks`} on record</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="p05-btn-row">
        <button type="button" className="p05-btn" onClick={() => onGo('today')}>
          Back to Today
        </button>
        <button type="button" className="p05-btn" onClick={() => onGo('home')}>
          Home
        </button>
      </div>
    </div>
  );
}

/* ---------------- Progress ---------------- */

export interface ProgressProps {
  save: SaveData;
  onGo: (target: ShellTarget) => void;
  onOpenDoor: (id: string) => void;
}

function PaperProgress(){
 try{
  const book=readPaper();
  return <section className="p05-card"><h2>Paper Math</h2><p>Ready is your own reminder. It does not certify mastery.</p>
   {book?.pages[book.id]?<><p>Last skill · {titles[book.id]} · teaching step {book.pages[book.id].step+1}</p>
   {Object.entries(book.pages).map(([i,p])=><p key={i}>{titles[Number(i)]} · {p.done?'Ready (self-marked)':'Opened'}{p.scratch?' · notes saved':''}</p>)}</>:<p>No paper skills opened yet.</p>}</section>
 }catch{return <p>Paper Math record unavailable. Saved data has been left intact.</p>}
}
export function ProgressScreen({ save, onGo, onOpenDoor }: ProgressProps) {
  const rows = listPractice(save);
  const counts = shellCounts(save);
  const fresh = isFreshSave(save);
  return (
    <div className="p05-screen" data-testid="p05-progress">
      <header className="p05-page-head">
        <span className="p05-kicker">Progress</span>
        <h1>Your practice record.</h1>
        <p className="p05-lede">
          This is your own record on this device. It shows what you opened and tried. Settings lets you export a copy.
        </p>
      </header>

      <PaperProgress />
      <section className="p05-card" aria-labelledby="p05-progress-practice">
        <h2 id="p05-progress-practice">Classic practice so far</h2>
        {fresh || rows.length === 0 ? (
          <p>No classic lessons opened yet.</p>
        ) : (
          <ul className="p05-door-list">
            {rows.map((row) => (
              <li key={row.doorId} data-testid={`practice-${row.doorId}`}>
                <span className="p05-door-main">
                  <span className="p05-door-title">{row.title}</span>
                  <span className="p05-door-meta">
                    {row.attempts === 0
                      ? `Opened · ${row.stage}`
                      : `Tries: ${row.attempts} · Clean tries: ${row.cleanTries} · Last opened: ${row.stage}`}
                  </span>
                </span>
                <button type="button" className="p05-btn p05-btn-small" onClick={() => onOpenDoor(row.doorId)}>
                  Open
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="p05-card" aria-labelledby="p05-progress-tracks">
        <h2 id="p05-progress-tracks">Tracks</h2>
        <p className="p05-stat">
          <strong>{counts.openTracks} of {counts.tracks}</strong> tracks are open.
        </p>
        <p>
          {counts.unverifiedRows} source rows are still placeholders: {counts.bookPages} book pages, {counts.gapPages}{' '}
          missing pages (pp.{TRACK_META.gapPages[0]}-{TRACK_META.gapPages[TRACK_META.gapPages.length - 1]}) and{' '}
          {counts.blueprintFaces} blueprint faces. A placeholder stays title only and is never drilled as fact.
        </p>
        <div className="p05-btn-row">
          <button type="button" className="p05-btn" onClick={() => onGo('tracks')}>
            Open Tracks
          </button>
          <button type="button" className="p05-btn" onClick={() => onGo('settings')}>
            Open Settings
          </button>
        </div>
      </section>

      <div className="p05-btn-row">
        <button type="button" className="p05-btn" onClick={() => onGo('mistakes')}>
          Open Mistakes
        </button>
        <button type="button" className="p05-btn" onClick={() => onGo('home')}>
          Home
        </button>
      </div>
    </div>
  );
}

/* ---------------- Settings ---------------- */

export interface SettingsProps {
  onRecover: () => void;
  dataMsg: string | null;
  hasBackup: boolean;
  onExport: () => void;
  onImport: (file: File) => void;
  onRestore: () => void;
  onReset: () => void;
  onGo: (target: ShellTarget) => void;
}

export function SettingsScreen({ onRecover,dataMsg, hasBackup, onExport, onImport, onRestore, onReset, onGo }: SettingsProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="p05-screen" data-testid="p05-settings">
      <header className="p05-page-head">
        <span className="p05-kicker">Settings</span>
        <h1>Data and version.</h1>
        <p className="p05-lede">Your practice record stays in this browser. Nothing is sent anywhere.</p>
      </header>

      <section className="p05-card" aria-labelledby="p05-settings-data">
        <h2 id="p05-settings-data">Saved on this device</h2>
        <p>Export saves Paper Math (including personal notes and Ready marks) and classic practice when present. Keep the file private. Import checks the file and replaces only included records. Older files restore classic practice only. Cancel in the file picker to keep your current work.</p>
        <div className="p05-btn-row">
          <button type="button" className="p05-btn p05-btn-primary" onClick={onExport}>
            Export
          </button>
          <button type="button" className="p05-btn" onClick={() => fileRef.current?.click()}>
            Import
          </button>
          {hasPaperRecovery()&&<button className="p05-btn" onClick={onRecover}>Undo portable import</button>}
          </div><p>Classic practice only · Restore backup and Reset leave Paper Math unchanged.</p><div className="p05-btn-row">
          <button type="button" className="p05-btn" data-testid="restore-backup" onClick={onRestore} disabled={!hasBackup}>
            Restore backup
          </button>
          <button type="button" className="p05-btn" onClick={onReset}>
            Reset
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImport(file);
              e.target.value = '';
            }}
          />
        </div>
        {dataMsg && (
          <p className="p05-status" role="status">
            {dataMsg}
          </p>
        )}
      </section>

      <section className="p05-card" aria-labelledby="p05-settings-version">
        <h2 id="p05-settings-version">App version</h2>
        <p className="p05-source" data-testid="app-version">
          Version {APP_VERSION}
        </p>
        <p className="p05-note">
          {TRACKS.length} tracks are open from the first launch. This app keeps a plain practice record only.
        </p>
      </section>

      <section className="p05-card" aria-labelledby="p05-settings-rules">
        <h2 id="p05-settings-rules">How this app works</h2>
        <ul className="p05-plain-list p05-rules">
          <li>All tracks are open from the first launch.</li>
          <li>Hints stay closed until you ask for them.</li>
          <li>Every lesson shows its source trace.</li>
          <li>Unverified content is title only. It is never drilled as fact.</li>
          <li>Tests allow the open book, open notes and a regular calculator.</li>
        </ul>
      </section>

      <div className="p05-btn-row">
        <button type="button" className="p05-btn" onClick={() => onGo('home')}>
          Back to Home
        </button>
        <button type="button" className="p05-btn" onClick={() => onGo('tracks')}>
          Open Tracks
        </button>
      </div>
    </div>
  );
}
