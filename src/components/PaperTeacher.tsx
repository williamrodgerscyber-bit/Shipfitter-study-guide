import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import {
  checkAction,
  parsePair,
  randomPair,
  tenthsSteps,
  type Operation,
  type Pair,
} from '../engine/teachingSteps';
import './PaperTeacher.css';

const names = ['Add decimal inches', 'Subtract decimal inches'];
const stages = ['Watch', 'Together', 'Blank'] as const;
type Stage = (typeof stages)[number];
type Session = {
  pair: Pair;
  stage: Stage;
  step: number;
  procedure: boolean;
  boxes: Record<string, string>;
};
const start = (pair: Pair, stage: Stage): Session => ({
  pair,
  stage,
  step: 0,
  procedure: false,
  boxes: {},
});
const key = (op: Operation) => 'sf-teacher:' + location.pathname + ':1:' + op;
function restore(op: Operation) {
  try {
    const raw = sessionStorage.getItem(key(op));
    if (raw) {
      const s: Session = JSON.parse(raw);
      if (
        Array.isArray(s.pair) &&
        s.pair.length === 2 &&
        s.pair.every((v) => typeof v === 'string') &&
        parsePair(op, s.pair)?.join() === s.pair.join() &&
        stages.includes(s.stage) &&
        Number.isInteger(s.step) &&
        s.step >= 0 &&
        s.step < 5 &&
        typeof s.procedure === 'boolean' &&
        s.boxes &&
        Object.values(s.boxes).every(
          (v) => typeof v === 'string' && v.length <= 6,
        )
      )
        return s;
    }
  } catch {}
  return start(randomPair(op), 'Watch');
}

export function TeacherDoors() {
  const [op, open] = useState<Operation | null>(null);
  return (
    <div className="math-doors">
      {names.map((name, i) => (
        <button key={name} onClick={() => open(i as Operation)}>
          <b>0{i + 1}</b>
          <span>
            {name}
            <small>Tenths · Watch, write and check</small>
          </span>
          <span aria-hidden="true">›</span>
        </button>
      ))}
      {op !== null && <PaperTeacher key={op} op={op} open={open} />}
    </div>
  );
}

function PaperTeacher({
  op,
  open,
}: {
  op: Operation;
  open: (op: Operation | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [session, set] = useState(() => restore(op));
  const [own, setOwn] = useState(false);
  const [menu, toggle] = useState(false),
    [custom, showCustom] = useState(false);
  const [values, enter] = useState<Pair>(['', '']);
  const [msg, say] = useState(''),
    [hint, help] = useState(false);
  const [auto, voice] = useState(false);
  const [slow, rate] = useState(false),
    [play, run] = useState(false);
  const [tick, replay] = useState(0),
    [voiceNote, note] = useState('');
  const [storageError, warn] = useState(false);
  const token = useRef(0);
  const { pair, stage, step, boxes, procedure } = session;
  const actions = tenthsSteps(op, pair),
    a = actions[step],
    last = step === actions.length - 1;
  const watching = stage === 'Watch',
    sign = op ? '−' : '+';
  const narration = procedure
    ? (stage === 'Blank' && !hint ? 'Try it on paper.' : a.how) +
      (watching ? ' ' + a.example : '')
    : a.name + '. ' + a.what + ' ' + a.where;
  const problem = pair.join(op ? ' minus ' : ' plus ') + ' inches';
  const synth =
    typeof window === 'undefined' ? undefined : window.speechSynthesis;
  function stop() {
    token.current++;
    if (synth?.speaking || synth?.pending) synth.cancel();
  }
  function speak(text: string, end?: () => void) {
    stop();
    const id = token.current;
    const voice = synth
      ?.getVoices()
      .find((v) => v.localService && /^en/i.test(v.lang));
    if (!synth || !voice || !window.SpeechSynthesisUtterance) {
      note('No local English voice available. Follow the highlighted step.');
      run(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(
      text
        .replaceAll('−', ' minus ')
        .replaceAll('+', ' plus ')
        .replaceAll('=', ' equals '),
    );
    u.voice = voice;
    u.rate = slow ? 0.7 : 0.95;
    u.onend = () => {
      if (id === token.current) {
        note('');
        end?.();
      }
    };
    u.onerror = () => {
      if (id === token.current) {
        note('Voice stopped. Read the highlighted step.');
        run(false);
      }
    };
    note('Reading aloud');
    synth.speak(u);
  }
  function pause() {
    stop();
    run(false);
    note('');
  }
  function move(next: Session) {
    pause();
    set(next);
    say('');
    help(false);
    dialog.current?.scrollTo(0, 0);
  }
  function forward() {
    if (!procedure) return { ...session, procedure: true };
    if (!last) return { ...session, step: step + 1, procedure: false };
    return session;
  }
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => {
      stop();
      d.close();
    };
  }, []);
  useEffect(() => {
    if (own) return;
    try {
      sessionStorage.setItem(key(op), JSON.stringify(session));
    } catch {
      warn(true);
    }
  }, [session, own, op]);
  useEffect(() => {
    if (!play && !auto) return;
    dialog.current?.scrollTo(0, 0);
    speak(narration, () => {
      if (!play) return;
      if (last && procedure) {
        voice(false);
        run(false);
      } else set(forward());
    });
    return stop;
  }, [play, step, procedure, slow, auto, stage, pair]);
  function change(next: Session) {
    if (
      (own || Object.values(boxes).some(Boolean)) &&
      !confirm('Replace this worksheet? Copy your entries first.')
    )
      return;
    setOwn(false);
    enter(['', '']);
    showCustom(false);
    move(next);
  }
  function check() {
    const input =
      a.field === 'setup'
        ? [0, 1]
            .map((i) => (boxes['w' + i] ?? '') + '.' + (boxes['d' + i] ?? ''))
            .join('|')
        : (boxes[a.field] ?? '');
    say(checkAction(a, input));
  }
  function box(
    k: string,
    label: string,
    size: number,
    at: number,
    value: string,
  ) {
    const visible = watching && (step > at || (step === at && procedure));
    return (
      <input
        key={k}
        aria-label={label}
        autoComplete="off"
        inputMode={k === 'reverse' ? 'decimal' : 'numeric'}
        maxLength={size}
        readOnly={watching}
        value={watching ? (visible ? value : '') : (boxes[k] ?? '')}
        onChange={(e) => {
          const value = e.target.value;
          if (!(k === 'reverse' ? /^\d{0,4}(\.\d?)?$/ : /^\d*$/).test(value))
            return;
          set({ ...session, boxes: { ...boxes, [k]: value } });
          say('');
        }}
      />
    );
  }
  const close = () => {
    if (
      !own ||
      confirm('Leave your private worksheet? Your numbers are not saved.')
    )
      open(null);
  };
  return (
    <dialog
      className="paper-teacher"
      aria-label={names[op]}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="teach-wrap">
        <header>
          <div className="teach-row">
            <button
              aria-expanded={menu}
              onClick={() => {
                pause();
                toggle(!menu);
              }}
            >
              ☰ Skills
            </button>
            <button onClick={close}>Home</button>
            <strong>
              {step + 1} · {a.name}
            </strong>
          </div>
          <div className="teach-row">
            <div>
              <small>{own ? 'My numbers' : stage} · inches</small>
              <div
                className="teach-problem"
                key={step + '-' + tick + '-' + procedure}
                aria-label={problem}
              >
                {pair.map((v, i) => (
                  <span key={i}>
                    {i ? ' ' + sign + ' ' : ''}
                    {v.split(/(\.)/).map((part, j) => (
                      <span
                        key={j}
                        className={
                          a.focus === ['whole', 'point', 'tenths'][j] ||
                          a.focus === 'result'
                            ? 'used'
                            : ''
                        }
                      >
                        {part}
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            </div>
            <button
              onClick={() => {
                pause();
                speak(problem);
              }}
            >
              Read Problem
            </button>
          </div>
          {voiceNote && <div role="status">{voiceNote}</div>}
        </header>
        {menu && (
          <aside>
            <h2>Math skills</h2>
            {names.map((name, i) => (
              <button
                key={name}
                onClick={() => {
                  if (own && !confirm('Discard these private entries?')) return;
                  toggle(false);
                  if (i !== op) open(i as Operation);
                }}
              >
                {name}
              </button>
            ))}
            <button onClick={() => toggle(false)}>Close menu</button>
          </aside>
        )}
        <div className="teach-row tools">
          <button
            onClick={() => {
              pause();
              showCustom(!custom);
              say('');
            }}
            aria-expanded={custom}
          >
            Use My Numbers
          </button>
          <button onClick={() => change(start(randomPair(op, pair), stage))}>
            New Random
          </button>
        </div>
        {custom && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const valid = parsePair(op, values);
              if (!valid) {
                say(
                  'Enter 0 to 999.9 with at most one decimal place.' +
                    (op ? ' Put the larger value first.' : ''),
                );
                return;
              }
              setOwn(true);
              move(start(valid, 'Together'));
              showCustom(false);
              enter(['', '']);
            }}
          >
            <p>
              Whole inches or tenths. You supply the work. These numbers stay on
              this screen only.
            </p>
            {values.map((v, i) => (
              <label key={i}>
                {i ? 'Second' : 'First'} number
                <input
                  required
                  autoComplete="off"
                  inputMode="decimal"
                  maxLength={5}
                  value={v}
                  onChange={(e) =>
                    enter(
                      i
                        ? [values[0], e.target.value]
                        : [e.target.value, values[1]],
                    )
                  }
                />
              </label>
            ))}
            <button>Set problem</button>
            {msg && <p role="status">{msg}</p>}
          </form>
        )}
        {storageError && <p>This tab cannot save the worksheet.</p>}
        <nav className="teach-row">
          {stages.map((s) => (
            <button
              key={s}
              disabled={own && s === 'Watch'}
              aria-pressed={stage === s}
              onClick={() => {
                if (stage === s) return;
                if (own) move({ ...session, stage: s });
                else change(start(randomPair(op, pair), s));
              }}
            >
              {s}
            </button>
          ))}
        </nav>
        <div className="teach-stack" key={tick + '-' + procedure + '-' + step}>
          <section className={!procedure ? 'lit' : ''}>
            <b>Order of Operations</b>
            <p>{a.what}</p>
          </section>
          <section className={procedure ? 'lit' : ''}>
            <b>Procedure</b>
            <p>
              {stage === 'Blank' && !hint
                ? 'Try it on paper. Ask for a hint if needed.'
                : a.how}
            </p>
          </section>
        </div>
        <div className="teach-row">
          <button
            disabled={!step && !procedure}
            onClick={() =>
              move({
                ...session,
                step: procedure ? step : step - 1,
                procedure: !procedure,
              })
            }
          >
            Back
          </button>
          <button
            onClick={() => {
              pause();
              replay(tick + 1);
              speak(narration);
            }}
          >
            Replay step
          </button>
          {last && procedure ? (
            <button
              className="bright"
              onClick={() =>
                own
                  ? check()
                  : change(
                      start(
                        randomPair(op, pair),
                        watching ? 'Together' : 'Blank',
                      ),
                    )
              }
            >
              {own ? 'Check again' : watching ? 'Try together' : 'Blank twin'}
            </button>
          ) : (
            <button className="bright" onClick={() => move(forward())}>
              Next
            </button>
          )}
        </div>
        <section className="teach-paper">
          <h2>Notebook workspace</h2>
          <div className="teach-grid">
            <span></span>
            <span>Wholes</span>
            <span></span>
            <span>Tenths</span>
            {pair.map((v, i) => (
              <div key={i} className="teach-line">
                <b>{i ? sign : ''}</b>
                {box('w' + i, 'Whole row ' + (i + 1), 3, 0, v.split('.')[0])}
                <b>.</b>
                {box('d' + i, 'Tenths row ' + (i + 1), 1, 0, v.split('.')[1])}
              </div>
            ))}
            <b>=</b>
            {box('units', 'Whole result', 4, 3, actions[3].expected)}
            <b>.</b>
            {box('digit', 'Tenths result', 1, 2, actions[2].expected)}
          </div>
          <div className="teach-row">
            <label>
              Trade · 0 or 1 {box('trade', 'Trade', 1, 1, actions[1].expected)}
            </label>
            <label>
              Reverse {box('reverse', 'Reverse', 6, 4, actions[4].expected)}
            </label>
          </div>
          {watching ? (
            <p>
              {procedure
                ? a.example
                : 'Watch the next mark appear when you tap Next.'}
            </p>
          ) : (
            <div className="teach-row">
              <button onClick={check}>Check this step</button>
              <button onClick={() => help(true)}>I’m stuck</button>
            </div>
          )}
          {msg && !custom && <p role="status">{msg}</p>}
          {hint && (
            <p>
              {a.where} {a.watch}
            </p>
          )}
        </section>
        <details open={stage !== 'Blank' || hint}>
          <summary>Step context · {a.name}</summary>
          {(['what', 'where', 'why', 'when', 'how', 'watch'] as const).map(
            (k) => (
              <p key={k}>
                <b>
                  {k === 'watch'
                    ? 'Watch for'
                    : k[0].toUpperCase() + k.slice(1)}
                </b>{' '}
                {a[k]}
              </p>
            ),
          )}
        </details>
        <div className="teach-row tools">
          <button
            onClick={() => {
              pause();
              speak(narration);
            }}
          >
            Repeat voice
          </button>
          <button aria-pressed={slow} onClick={() => rate(!slow)}>
            Slow
          </button>
          <button
            disabled={!watching}
            onClick={() => {
              pause();
              voice(false);
              run(true);
            }}
          >
            Play All
          </button>
          <button
            onClick={() => {
              voice(false);
              pause();
            }}
          >
            Pause
          </button>
          <button
            aria-pressed={auto}
            onClick={() => {
              pause();
              voice(!auto);
            }}
          >
            Voice on Next
          </button>
          <button onClick={() => window.print()}>Print blank</button>
        </div>
        <p>
          Original practice · tenths. Random work stays in this tab. Use Paper
          Math below the Home doors for saved notes and backups.
        </p>
        {createPortal(
          <div className="teach-print">
            <h2>{names[op]}</h2>
            <p>{problem}</p>
            <pre>
              {'  ____ . _\n' +
                sign +
                ' ____ . _\n──────────\n  ____ . _\n\nTrade ___     Reverse ______'}
            </pre>
          </div>,
          document.body,
        )}
      </div>
    </dialog>
  );
}
