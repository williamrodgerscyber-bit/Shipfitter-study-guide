import { describe, expect, it } from 'vitest';
import { getDoor } from './registry';
import { buildProblem } from './mathDoors';
import { buildJobProblem } from './jobDoors';
import { classifyErrorKind, ERROR_KIND_DESCRIPTIONS, ERROR_KIND_LABELS } from './errorKinds';

describe('distinct blank-check error kinds', () => {
  it('distinguishes arithmetic from calculator errors', () => {
    const door = getDoor('dec-to-frac')!;
    const inst = buildProblem(door.id, { decimal: '0.375' });
    expect(classifyErrorKind(door, inst, 0, 'num', { num: '999' })).toBe('arithmetic');
    expect(classifyErrorKind(door, inst, 6, 'calc', { calc: '' })).toBe('calculator');
  });

  it('recognizes out-of-order Solo entries', () => {
    const door = getDoor('dec-to-frac')!;
    const inst = buildProblem(door.id, { decimal: '0.375' });
    expect(classifyErrorKind(door, inst, 0, 'num', { rt: '3', num: '999' })).toBe('order');
  });

  it('distinguishes blueprint and recognition checks', () => {
    const blueprint = getDoor('blueprint')!;
    const blueprintInst = buildJobProblem(blueprint.id);
    expect(classifyErrorKind(blueprint, blueprintInst, 0, blueprintInst.steps[0].blanks[0].id, {})).toBe('blueprint');

    const manufacturing = getDoor('manufacturing')!;
    const manufacturingInst = buildJobProblem(manufacturing.id);
    const choiceStep = manufacturingInst.steps.find((step) => step.blanks.some((blank) => blank.kind === 'choice'));
    expect(choiceStep).toBeTruthy();
    expect(classifyErrorKind(manufacturing, manufacturingInst, manufacturingInst.steps.indexOf(choiceStep!), choiceStep!.blanks.find((blank) => blank.kind === 'choice')!.id, {})).toBe('recognition');
  });

  it('distinguishes unit errors from a measured sample size', () => {
    const door = getDoor('manufacturing')!;
    const inst = buildJobProblem(door.id);
    const index = inst.steps.findIndex((step) => step.id === 'size-fraction');
    expect(index).toBeGreaterThanOrEqual(0);
    expect(classifyErrorKind(door, inst, index, 'top', { top: '4' })).toBe('unit');
  });

  it('classifies FAB reference, unit, and sequence mistakes without guessing corrections', () => {
    const door = getDoor('fab-location')!;
    const inst = buildProblem(door.id, {});
    expect(classifyErrorKind(door, inst, 0, 'viewForward', {})).toBe('blueprint');
    expect(classifyErrorKind(door, inst, 1, 'frame', {})).toBe('blueprint');
    expect(classifyErrorKind(door, inst, 2, 'axisAma', {})).toBe('blueprint');
    expect(classifyErrorKind(door, inst, 3, 'buttockPort', {})).toBe('blueprint');
    expect(classifyErrorKind(door, inst, 4, 'existingValue', {})).toBe('blueprint');
    expect(classifyErrorKind(door, inst, 5, 'existingUnit', {})).toBe('unit');
    expect(classifyErrorKind(door, inst, 6, 'orderFrame', {})).toBe('order');
    expect(classifyErrorKind(door, inst, 7, 'refExisting', {})).toBe('blueprint');
    expect(classifyErrorKind(door, inst, 8, 'viewChecked', {})).toBe('blueprint');
  });

  it('provides a distinct plain-language label and diagnosis for every kind', () => {
    const kinds = ['recognition', 'order', 'calculator', 'arithmetic', 'blueprint', 'unit'] as const;
    expect(new Set(kinds.map((kind) => ERROR_KIND_LABELS[kind])).size).toBe(6);
    expect(kinds.every((kind) => ERROR_KIND_DESCRIPTIONS[kind].length > 12)).toBe(true);
  });
});
