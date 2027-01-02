import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { DOORS, isScored } from '../engine/registry';
import { MATH_IMPLS } from '../engine/mathDoors';
import { TestScreen, MixedRunner } from './TestScreen';
import { MathCockpit } from './MathCockpit';

const noop = () => {};
const words = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const grading = /\b(?:un)?score[ds]?\b|clean reps?|\d+ of \d+ steps checked/i;
it('keeps the practice launcher and recognition prompt free of grading language', () => {
  for (const ui of [
    <TestScreen onHome={noop} onMixed={noop} onOpen={noop} />,
    <MixedRunner onHome={noop} onIssue={noop} />,
  ]) expect(words(renderToStaticMarkup(ui))).not.toMatch(grading);
});

it('starts every verified mixed skill on paper with no method selected', () => {
  const doors = DOORS.filter(d => d.engine === 'math' && isScored(d));
  expect(doors.length).toBeGreaterThan(0);
  for (const door of doors) {
    const html = renderToStaticMarkup(<MathCockpit door={door} mode="test"
      fixedParams={MATH_IMPLS[door.id].twin} help={0} ledger={{}} onIssue={noop} onHome={noop} />);
    expect(html).toContain('data-tab="paper"');
    expect(html).toContain('data-ad-tab="cheat"');
    expect(html).not.toContain('aria-selected="true"');
    expect(html).not.toContain('class="ad-sheet-body"');
    expect(words(html)).not.toMatch(grading);
  }
});
