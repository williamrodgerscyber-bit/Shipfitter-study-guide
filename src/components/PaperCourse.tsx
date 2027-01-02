import { useEffect, useRef, useState } from 'react';
import { groups, titles, lesson, feedback } from '../engine/paperCourse';
import { checkPracticeNumber } from '../engine/topicDrills';
import './PaperCourse.css';

import {
  paperKey,
  fresh,
  readPaper,
  type Page,
  type Book,
} from '../engine/paperRecord';
const empty: Book = { id: 0, mode: '', pages: {} };
function read() {
  try {
    return { book: readPaper() ?? empty, blocked: false };
  } catch {
    return { book: empty, blocked: true };
  }
}

export function PaperCourse() {
  const [initialRecord] = useState(read);
  const [book, set] = useState(initialRecord.book);
  const [failed, fail] = useState(false);
  const [detail, expand] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const { id, pages, mode } = book;
  const [initial] = useState(fresh);
  const page = pages[id] ?? initial;
  const p = lesson(id, page.seed, page.contrast === true);
  let offset = 1;
  let example = lesson(id, page.seed + offset, page.contrast === true);
  while (example.ask === p.ask)
    example = lesson(id, page.seed + 104729 * ++offset, page.contrast === true);
  const teach = mode === 'Teach Me',
    help = mode === 'Help Me';
  const card = teach ? example : p;
  const steps = [
    example.hints[0],
    ...example.actions,
    ...example.keys.map((k) => 'Keys · ' + k),
    'Answer · ' + example.answer + (example.unit === 'in' ? ' in' : ''),
    'Reverse check · ' + example.check,
  ];
  const index = Math.min(page.step, steps.length - 1);
  const result = page.attempt ? feedback(p, page.attempt, id) : '';
  const right = result === 'Correct';
  const update = (patch: Partial<Page>, next = mode) =>
    set({
      ...book,
      mode: next,
      pages: { ...pages, [id]: { ...page, ...patch } },
    });
  const go = (next: string) =>
    update(
      { helped: page.helped || next === 'Help Me' || next === 'Teach Me' },
      next,
    );
  function redo(next = id, independent = page.independent) {
    const old = pages[next];
    const q = { ...fresh(), independent, done: !!old?.done };
    while (
      lesson(next, q.seed, true).ask === p.ask ||
      lesson(next, q.seed, true).ask === example.ask
    )
      q.seed += 104729;
    set({ mode: 'Practice', id: next, pages: { ...pages, [next]: q } });
  }
  useEffect(() => {
    try {
      if (initialRecord.blocked || book === initialRecord.book) return;
      localStorage.setItem(paperKey, JSON.stringify(book));
      fail(false);
    } catch {
      fail(true);
    }
  }, [book]);
  useEffect(() => {
    if (mode) {
      ref.current?.showModal();
      ref.current?.scrollTo(0, 0);
    } else ref.current?.close();
  }, [mode, id, page.step, page.seed]);
  const cp = p.checkpoint;
  const match = cp && checkPracticeNumber(page.mid, cp.expected) === 'match';
  let n = 0;
  const leave = (next: string) =>
    set({
      ...book,
      mode: next,
      resume: mode && mode !== 'Choose' ? mode : book.resume,
    });
  const resume = () =>
    go(
      book.resume ??
        (page.answer || page.scratch || page.independent
          ? 'Practice'
          : 'Teach Me'),
    );
  if (initialRecord.blocked)
    return (
      <p>
        Paper Math storage is unavailable or damaged. Your record has not been
        replaced.
      </p>
    );
  return (
    <>
      {failed && (
        <p role="alert">
          Changes could not be saved. Copy your notes before leaving.
        </p>
      )}
      <button className="p05-btn p05-btn-primary" onClick={resume}>
        {pages[id]
          ? 'Continue Paper Math · ' + titles[id]
          : 'Paper notebook · Adding decimals'}
      </button>
      <button className="p05-btn" onClick={() => leave('Choose')}>
        Open paper math · {titles.length} skills
      </button>
      <dialog
        className="pcourse"
        ref={ref}
        onCancel={() => leave('')}
        aria-label="Paper math"
      >
        <div className="pcwrap">
          {failed && (
            <p role="alert">
              Changes are unsaved. Copy your notes before leaving.
            </p>
          )}
          <header>
            <button onClick={() => leave('Choose')}>All skills</button>
            <small>Paper math</small>
            <button onClick={() => leave('')}>Home</button>
          </header>
          {mode === 'Choose' ? (
            <>
              <h2>What do you want to work on?</h2>
              <p>
                Use paper and a calculator. Choose any skill. A ✓ means you
                marked it ready after independent work.
              </p>
              <button className="primary" onClick={resume}>
                Continue · {titles[id]}
              </button>
              {groups.map(([group, ...items]) => (
                <section key={group}>
                  <h3>{group}</h3>
                  <div className="pcgrid">
                    {items.map((title) => {
                      const i = n++;
                      return (
                        <button
                          key={i}
                          onClick={() =>
                            set({
                              ...book,
                              id: i,
                              mode: pages[i] ? 'Practice' : 'Teach Me',
                              pages: {
                                ...pages,
                                [i]: pages[i] ?? { ...fresh(), helped: true },
                              },
                            })
                          }
                        >
                          {pages[i]?.done ? '✓ ' : ''}
                          {title}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
              <button
                onClick={() => {
                  const next = Math.floor(Math.random() * titles.length);
                  set({
                    ...book,
                    id: next,
                    mode: 'Practice',
                    pages: {
                      ...pages,
                      [next]: pages[next] ?? { ...fresh(), independent: true },
                    },
                  });
                }}
              >
                Mixed · pick a skill for me
              </button>
            </>
          ) : (
            <>
              <nav>
                {['Teach Me', 'Help Me', 'Practice'].map((m) => (
                  <button
                    key={m}
                    aria-pressed={mode === m}
                    onClick={() => go(m)}
                  >
                    {m}
                  </button>
                ))}
              </nav>
              <div className="pcask">
                <small>
                  {teach
                    ? 'Example'
                    : page.independent
                      ? 'Independent'
                      : 'Guided'}{' '}
                  · {titles[id]}
                </small>
                <h2>{card.ask}</h2>
                {card.diagram && <pre>{card.diagram}</pre>}
                {teach && index >= 2 && id === 10 && (
                  <pre>
                    {index === 2 ? '−1 ft  →  +12 in' : '−1 in  →  +8/8 in'}
                  </pre>
                )}
                {teach && index >= 2 && id < 2 && (
                  <pre>
                    {example.trade === false
                      ? 'No trade needed'
                      : id === 0
                        ? '+1 whole ← 10 tenths'
                        : '−1 whole → +10 tenths'}
                  </pre>
                )}
                {id >= 13 && <small>Practice sketch · not to scale</small>}
              </div>
              {teach ? (
                <section>
                  <small>
                    Step {index + 1} of {steps.length} ·{' '}
                    {index <= example.actions.length
                      ? 'On paper'
                      : index < steps.length - 2
                        ? 'Calculator'
                        : 'Check'}
                  </small>
                  <h3 aria-live="polite">{steps[index]}</h3>
                  {detail && <p>{example.why}</p>}
                  <nav>
                    <button
                      disabled={!index}
                      onClick={() => update({ step: index - 1 })}
                    >
                      Back
                    </button>
                    <button onClick={() => expand(!detail)}>
                      {detail ? 'Simple' : 'Explain why'}
                    </button>
                    <button
                      className="primary"
                      onClick={() =>
                        index === steps.length - 1
                          ? go('Practice')
                          : update({ step: index + 1 })
                      }
                    >
                      {index === steps.length - 1 ? 'Try it' : 'Next'}
                    </button>
                  </nav>
                  <details>
                    <summary>Detailed method</summary>
                    <ol>
                      {example.hints.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ol>
                  </details>
                </section>
              ) : help ? (
                <section>
                  <h3>On paper</h3>
                  <ol>
                    {p.hints.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ol>
                  <h3>Why it works</h3>
                  <p>{p.why}</p>
                  <h3>Calculator order</h3>
                  <p>
                    {id >= 2 && id < 6
                      ? 'Divide each top by its bottom. Add its whole part. Write both values, then combine in the original order.'
                      : id === 10
                        ? 'Feet × 12 + inches, then × 8 + numerator. Repeat. Subtract totals. Divide by 8 for inches.'
                        : id === 7
                          ? 'Decimal × place denominator = numerator. Divide both by their common factor.'
                          : id === 8 || id === 9
                            ? 'Feet × 12 + inches =. Clear. Repeat. Combine totals and divide by 12.'
                            : id === 12
                              ? 'Total ÷ 12 =. Whole feet × 12 =. Subtract that from total.'
                              : p.keys
                                  .map((k) => k.split(' =')[0])
                                  .join(' → clear → ')}
                  </p>
                  <p>
                    {id >= 13
                      ? 'Check the zero first. Trace back from B to A or from D to the starting face.'
                      : id >= 8
                        ? 'Check by counting total inches. Watch for a missing group of 12.'
                        : id >= 6
                          ? 'Convert back. Keep every decimal place.'
                          : 'Undo addition with subtraction or subtraction with addition. Keep columns aligned.'}
                  </p>
                  <button onClick={() => go('Practice')}>
                    Return to my work
                  </button>
                </section>
              ) : (
                <>
                  {!page.independent && (
                    <section>
                      <b>{p.hints[0]}</b>
                      {p.hints.slice(1, page.hints + 1).map((h) => (
                        <p key={h}>{h}</p>
                      ))}
                      {page.hints < p.hints.length - 1 && (
                        <button
                          onClick={() => update({ hints: page.hints + 1 })}
                        >
                          Next hint
                        </button>
                      )}
                      {cp && (
                        <details>
                          <summary>Check one step</summary>
                          <label>
                            {cp.prompt}
                            <input
                              value={page.mid}
                              maxLength={30}
                              onChange={(e) =>
                                update({ mid: e.target.value, checked: false })
                              }
                            />
                          </label>
                          <button
                            disabled={!page.mid.trim()}
                            onClick={() => update({ checked: true })}
                          >
                            Check step
                          </button>
                          {page.checked && (
                            <p role="status">
                              {match ? 'Step matches.' : cp.correction}
                            </p>
                          )}
                        </details>
                      )}
                    </section>
                  )}
                  <label>
                    Paper notes (optional)
                    <textarea
                      rows={2}
                      value={page.scratch}
                      maxLength={1500}
                      onChange={(e) => update({ scratch: e.target.value })}
                    />
                  </label>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      update({ attempt: page.answer });
                    }}
                  >
                    <label>
                      Answer · {p.unit}
                      <input
                        value={page.answer}
                        placeholder={
                          p.unit === 'in' ? 'Inches only' : 'e.g. 2 ft 3 1/2 in'
                        }
                        maxLength={40}
                        onChange={(e) =>
                          update({ answer: e.target.value, attempt: '' })
                        }
                      />
                    </label>
                    <button disabled={!page.answer.trim()} className="primary">
                      Check answer
                    </button>
                  </form>
                  {result && (
                    <section role="status">
                      <b>{result}</b>
                      {right ? (
                        <>
                          <p>Check · {p.check}</p>
                          {page.independent && !page.helped && (
                            <button
                              onClick={() => update({ done: !page.done })}
                            >
                              {page.done
                                ? '✓ Ready · undo'
                                : 'I can do this on my own'}
                            </button>
                          )}
                        </>
                      ) : (
                        <button onClick={() => go('Teach Me')}>
                          Walk through another example
                        </button>
                      )}
                      <details
                        onToggle={(e) => {
                          if (e.currentTarget.open && !page.helped)
                            update({ helped: true });
                        }}
                      >
                        <summary>Review this solution</summary>
                        {[...p.actions, ...p.keys, p.answer, p.check].map(
                          (line, i) => (
                            <p key={i}>{line}</p>
                          ),
                        )}
                      </details>
                    </section>
                  )}
                  <nav>
                    <button onClick={() => redo(id, false)}>New guided</button>
                    <button onClick={() => redo(id, true)}>
                      New independent
                    </button>
                  </nav>
                </>
              )}
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
