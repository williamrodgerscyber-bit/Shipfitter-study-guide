import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildFeetInches, FEET_INCHES_ADD_TWIN, FEET_INCHES_SUB_TWIN } from '../engine/mathDoors';
import { Paper } from './Paper';

describe('Guided length worksheet', () => {
  for (const params of [FEET_INCHES_ADD_TWIN, FEET_INCHES_SUB_TWIN]) {
    const inst = buildFeetInches(params);
    it(inst.doorId + ' gives every written step its controls', () => {
      inst.steps.forEach((step, i) => {
        if (step.calc) return;
        const html = renderToStaticMarkup(<Paper inst={inst} entries={{}} upToStep={i}
          blankView={id => step.blanks.some(b => b.id === id) ? 'active' : 'hidden'}
          onChange={() => {}} />);
        for (const blank of step.blanks) {
          const tag = blank.kind === 'mark' ? 'button' : 'input';
          expect(html).toMatch(new RegExp('<' + tag + '[^>]*data-blank="' + blank.id + '"'));
        }
      });
    });
  }
  it('explains trading through zero whole inches', () => {
    const inst = buildFeetInches({ ...FEET_INCHES_SUB_TWIN, topInches: 0 });
    expect(inst.steps[2].show({})).toContain('11 whole inches');
    expect(inst.answer).toBe('3 ft 4.5 in');
  });
});

